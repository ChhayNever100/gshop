const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");

// Verify administrator
async function adminOnly(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in.",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const result = await pool.query(
      "SELECT role FROM users WHERE id = $1",
      [decoded.id]
    );

    if (
      !result.rows.length ||
      result.rows[0].role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Admin permission required.",
      });
    }

    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid administrator session.",
    });
  }
}

// GET ALL CUSTOMERS
router.get("/", adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.coins,
        u.created_at,

        COUNT(o.id)::INTEGER AS total_orders,

        COALESCE(
          SUM(o.total),
          0
        ) AS total_spent

      FROM users u

      LEFT JOIN orders o
        ON o.user_id = u.id

      WHERE u.role = 'customer'

      GROUP BY u.id

      ORDER BY u.created_at DESC
    `);

    const customers = result.rows.map((customer) => ({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      coins: Number(customer.coins),
      totalOrders: Number(customer.total_orders),
      totalSpent: Number(customer.total_spent),
      createdAt: customer.created_at,
    }));

    res.json({
      success: true,
      customers,
    });

  } catch (error) {
    console.error("CUSTOMER ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to load customers.",
    });
  }
});

// GRANT OR ADJUST GAMER REWARD COINS
router.put("/:id/coins", adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const coins = Number(req.body.coins);

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(coins) ||
      coins === 0 ||
      Math.abs(coins) > 100000
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a non-zero whole number of coins to add or remove.",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET coins = GREATEST(0, coins + $1)
       WHERE id = $2 AND role = 'customer'
       RETURNING id, name, email, coins`,
      [coins, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    res.json({
      success: true,
      message: "Coin balance updated.",
      customer: {
        ...result.rows[0],
        coins: Number(result.rows[0].coins),
      },
    });
  } catch (error) {
    console.error("REWARD ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not update the coin balance.",
    });
  }
});

module.exports = router;