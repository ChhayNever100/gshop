const pool = require("./db");

async function updateStock() {
  try {
    await pool.query(`
      UPDATE products
      SET stock = 10
      WHERE name IN (
        'Phantom Gaming Mouse',
        'RGB Mechanical Keyboard',
        'Pro Gaming Headset',
        'Ultra Gaming Monitor'
      )
    `);

    const result = await pool.query(
      "SELECT name, stock FROM products ORDER BY id"
    );

    console.table(result.rows);
  } catch (error) {
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

updateStock();