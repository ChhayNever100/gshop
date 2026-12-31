const pool = require("./db");

async function checkProducts() {
  try {
    const result = await pool.query(
      "SELECT id, name, price FROM products"
    );

    console.table(result.rows);
  } catch (error) {
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

checkProducts();