const pool = require("./db");

async function checkTables() {
  try {
    const result = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.table(result.rows);
  } catch (error) {
    console.error("DATABASE ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

checkTables();
