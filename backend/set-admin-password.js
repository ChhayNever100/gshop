require("dotenv").config();

const pool = require("./db");
const bcrypt = require("bcryptjs");

async function setupAdmin() {
  const email = process.argv[2]?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  try {
    if (!email || !password || password.length < 12) {
      throw new Error(
        "Email and password (at least 12 characters) are required."
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (
        name,
        email,
        password_hash,
        role
      )
      VALUES ($1, $2, $3, 'admin')
      ON CONFLICT (email)
      DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        role = 'admin'
      RETURNING id, name, email, role`,
      [
        "GAMEZONE Administrator",
        email,
        passwordHash,
      ]
    );

    console.log("GAMEZONE ADMIN ACCOUNT READY!");
    console.table(result.rows);

  } catch (error) {
    console.error("ADMIN SETUP ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

setupAdmin();