const express = require("express");
const router = express.Router();
const pool = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// CREATE LOGIN TOKEN
function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// AUTHENTICATION
function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in.",
      });
    }

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid login session.",
    });
  }
}

// CUSTOMER REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration information.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'customer')
       RETURNING id, name, email, coins, role`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        passwordHash,
      ]
    );

    res.status(201).json({
      success: true,
      user: result.rows[0],
      token: createToken(result.rows[0]),
    });
  } catch (error) {
    console.error(error.message);

    res.status(error.code === "23505" ? 409 : 500).json({
      success: false,
      message:
        error.code === "23505"
          ? "Email already registered."
          : "Registration failed.",
    });
  }
});

// CUSTOMER LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      `SELECT id, name, email, password_hash, coins, role
       FROM users
       WHERE email = $1`,
      [email?.trim().toLowerCase()]
    );

    if (
      !result.rows.length ||
      typeof password !== "string" ||
      !(await bcrypt.compare(password, result.rows[0].password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email or password.",
      });
    }

    const user = result.rows[0];
    delete user.password_hash;

    res.json({
      success: true,
      user,
      token: createToken(user),
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
});

// RESTORE CUSTOMER SESSION
router.get("/me", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, coins, role
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not restore account.",
    });
  }
});

// CUSTOMER ORDER HISTORY
router.get("/orders", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        o.id,
        o.order_number,
        o.status,
        o.total,
        o.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.product_id,
              'name', oi.product_name,
              'price', oi.price,
              'quantity', oi.quantity,
              'image', oi.image_url
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'
        ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.id DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Could not load order history.",
    });
  }
});

// ==========================================
// LOCAL ADMIN ACCESS - NO PASSWORD
// ==========================================

router.post("/local-admin", async (req, res) => {
  try {
    if (
      process.env.LOCAL_ADMIN_BYPASS !== "true" ||
      process.env.NODE_ENV === "production"
    ) {
      return res.status(404).json({
        success: false,
        message: "Local admin access is disabled.",
      });
    }

    const allowedAddresses = [
      "127.0.0.1",
      "::1",
      "::ffff:127.0.0.1",
    ];

    if (!allowedAddresses.includes(req.socket.remoteAddress)) {
      return res.status(403).json({
        success: false,
        message: "Local access only.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    const email = "local-admin@gamezone.local";

    let result = await pool.query(
      `SELECT id, name, email, coins, role
       FROM users
       WHERE email = $1`,
      [email]
    );

    let user;

    if (result.rows.length > 0) {
      const updated = await pool.query(
        `UPDATE users
         SET role = 'admin'
         WHERE email = $1
         RETURNING id, name, email, coins, role`,
        [email]
      );

      user = updated.rows[0];
    } else {
      const randomPassword = crypto
        .randomBytes(48)
        .toString("hex");

      const passwordHash = await bcrypt.hash(randomPassword, 12);

      const created = await pool.query(
        `INSERT INTO users
         (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'admin')
         RETURNING id, name, email, coins, role`,
        [
          "Local Administrator",
          email,
          passwordHash,
        ]
      );

      user = created.rows[0];
    }

    res.json({
      success: true,
      message: "Local admin access enabled.",
      user,
      token: createToken(user),
    });

  } catch (error) {
    console.error("LOCAL ADMIN ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not create local admin session.",
    });
  }
});

module.exports = router;