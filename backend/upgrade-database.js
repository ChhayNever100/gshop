const pool = require("./db");

// Additive, idempotent migrations. Safe to run on every boot.
async function upgradeDatabase() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // PRODUCT INFORMATION
    await client.query(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS old_price DECIMAL(10,2),
      ADD COLUMN IF NOT EXISTS rating DECIMAL(2,1) DEFAULT 5,
      ADD COLUMN IF NOT EXISTS tag VARCHAR(80);
    `);

    // CUSTOMER ACCOUNTS
    await client.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS coins INTEGER NOT NULL DEFAULT 50,
      ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'customer';
    `);

    // ORDER INFORMATION
    await client.query(`
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS order_number VARCHAR(40),
      ADD COLUMN IF NOT EXISTS customer_name VARCHAR(150),
      ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(50),
      ADD COLUMN IF NOT EXISTS customer_email VARCHAR(255),
      ADD COLUMN IF NOT EXISTS delivery_address TEXT,
      ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS coupon_discount DECIMAL(10,2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS coin_discount DECIMAL(10,2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS shipping DECIMAL(10,2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS coins_used INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS coins_earned INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid',
      ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS stripe_session_id VARCHAR(120);
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS orders_order_number_unique
      ON orders(order_number)
      WHERE order_number IS NOT NULL;
    `);

    // PRODUCTS INSIDE EACH ORDER
    await client.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        product_name VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        image_url TEXT
      );
    `);

    // DISCOUNTS AND FLASH SALES
    await client.query(`
      CREATE TABLE IF NOT EXISTS discounts (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        type VARCHAR(20) NOT NULL,
        value DECIMAL(10,2) NOT NULL,
        expires_at DATE,
        enabled BOOLEAN DEFAULT TRUE,
        flash_sale BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // CUSTOMER WISHLISTS
    await client.query(`
      CREATE TABLE IF NOT EXISTS wishlists (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, product_id)
      );
    `);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = upgradeDatabase;

// Run directly: node upgrade-database.js
if (require.main === module) {
  upgradeDatabase()
    .then(() => {
      console.log("GAMEZONE DATABASE UPGRADE SUCCESSFUL!");
      return pool.end();
    })
    .catch((error) => {
      console.error("DATABASE UPGRADE ERROR:", error.message);
      return pool.end().then(() => process.exitCode = 1);
    });
}
