const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");

// Check customer login
function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in first.",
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

// GET: View customer's wishlist
router.get("/", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       WHERE w.user_id = $1
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      success: false,
      message: "Failed to load wishlist.",
    });
  }
});

// POST: Add product to wishlist
router.post("/", authenticate, async (req, res) => {
  try {
    const productId = Number(req.body.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `INSERT INTO wishlists (user_id, product_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, product_id) DO NOTHING
       RETURNING *`,
      [req.user.id, productId]
    );

    res.status(201).json({
      success: true,
      message: "Product added to wishlist.",
      wishlistItem: result.rows[0] || null,
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      success: false,
      message: "Could not add product to wishlist.",
    });
  }
});

// DELETE: Remove product from wishlist
router.delete("/:productId", authenticate, async (req, res) => {
  try {
    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    await pool.query(
      `DELETE FROM wishlists
       WHERE user_id = $1 AND product_id = $2`,
      [req.user.id, productId]
    );

    res.json({
      success: true,
      message: "Product removed from wishlist.",
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      success: false,
      message: "Could not remove product.",
    });
  }
});

module.exports = router;