const pool = require("./db");

async function makeAdmin() {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    console.log("Please provide your account email.");
    console.log("Example: node make-admin.js your@email.com");
    await pool.end();
    return;
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET role = 'admin'
       WHERE LOWER(email) = $1
       RETURNING id, name, email, role`,
      [email]
    );

    if (result.rows.length === 0) {
      console.log("Account not found. Register through GAMEZONE first.");
    } else {
      console.table(result.rows);
      console.log("GAMEZONE ADMIN ACCOUNT CREATED!");
    }
  } catch (error) {
    console.error("ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

makeAdmin();