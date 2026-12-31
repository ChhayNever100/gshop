const pool = require("./db");

// Idempotent catalog seed so the storefront works from the database alone.
const products = [
  {
    name: "Phantom Gaming Mouse",
    category: "Gaming Mouse",
    price: 49.99,
    oldPrice: 69.99,
    rating: 4.9,
    stock: 10,
    tag: "BEST SELLER",
    description:
      "Lightweight wireless gaming mouse with a 26,000 DPI optical sensor and 90-hour battery life.",
    image: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=700",
  },
  {
    name: "RGB Mechanical Keyboard",
    category: "Gaming Keyboard",
    price: 89.99,
    oldPrice: 109.99,
    rating: 4.8,
    stock: 10,
    tag: "POPULAR",
    description:
      "Hot-swappable mechanical switches, per-key RGB lighting, and an aluminium frame.",
    image: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=700",
  },
  {
    name: "Pro Gaming Headset",
    category: "Gaming Headset",
    price: 74.99,
    oldPrice: 99.99,
    rating: 4.9,
    stock: 10,
    tag: "NEW",
    description:
      "7.1 surround sound headset with memory foam earcups and a noise-cancelling boom mic.",
    image: "https://images.unsplash.com/photo-1599669454699-248893623440?w=700",
  },
  {
    name: "Ultra Gaming Monitor",
    category: "Gaming Monitor",
    price: 299.99,
    oldPrice: 349.99,
    rating: 4.7,
    stock: 10,
    tag: "HOT DEAL",
    description:
      "27-inch 165Hz QHD IPS panel with 1ms response time and HDR400 certification.",
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=700",
  },
];

async function seedProducts() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Remove leftover test rows from earlier development.
    await client.query("DELETE FROM products WHERE name = $1::VARCHAR", [
      "Test Gaming Mouse",
    ]);

    for (const product of products) {
      await client.query(
        `INSERT INTO products (
          name, category, price, stock, description,
          image_url, old_price, rating, tag
        )
        SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9
        WHERE NOT EXISTS (
          SELECT 1 FROM products WHERE name = $1::VARCHAR
        )`,
        [
          product.name,
          product.category,
          product.price,
          product.stock,
          product.description,
          product.image,
          product.oldPrice,
          product.rating,
          product.tag,
        ],
      );

      // Backfill catalog details on rows created before images, tags and
      // ratings existed, without overwriting values an admin has edited.
      await client.query(
        `UPDATE products
         SET image_url = COALESCE(image_url, $3),
             old_price = COALESCE(old_price, $4),
             rating = COALESCE(rating, $5),
             tag = COALESCE(tag, $6),
             description = COALESCE(description, $2)
         WHERE name = $1::VARCHAR`,
        [
          product.name,
          product.description,
          product.image,
          product.oldPrice,
          product.rating,
          product.tag,
        ],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = seedProducts;

// Run directly: node seed-products.js
if (require.main === module) {
  seedProducts()
    .then(async () => {
      const result = await pool.query(
        "SELECT id, name, category, price, stock FROM products ORDER BY id",
      );

      console.table(result.rows);
      console.log("GAMEZONE products added successfully!");

      return pool.end();
    })
    .catch(async (error) => {
      console.error(error.message);
      return pool.end().then(() => (process.exitCode = 1));
    });
}
