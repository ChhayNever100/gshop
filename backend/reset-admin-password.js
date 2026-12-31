require("dotenv").config();
const pool = require("./db");
const bcrypt = require("bcryptjs");

async function resetAdminPassword() {
  const email = process.argv[2]?.trim().toLowerCase();
  const newPassword = process.argv[3];

  if (!email || !newPassword || newPassword.length < 12) {
    console.log("Usage: node reset-admin-password.js <email> <new_password>");
    console.log("Example: node reset-admin-password.js admin@gamzone.com MySecurePass123!");
    console.log("Note: Password must be at least 12 characters.");
    await pool.end();
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  try {
    const result = await pool.query(
      `UPDATE users
       SET password_hash = $1, role = 'admin'
       WHERE LOWER(email) = $2
       RETURNING id, name, email, role`,
      [passwordHash, email]
    );

    if (result.rows.length === 0) {
      console.log("No account found with that email.");
      console.log("You may need to register first at http://localhost:5173/register");
    } else {
      console.log("SUCCESS! Admin password reset.");
      console.table(result.rows);
    }
  } catch (error) {
    console.error("ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

resetAdminPassword();
