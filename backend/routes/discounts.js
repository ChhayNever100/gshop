const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");

// Admin security: verify the role against the database on every request,
// never trust the role claim inside the token alone.
async function adminOnly(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in first.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      "SELECT role FROM users WHERE id = $1",
      [decoded.id]
    );

    if (!result.rows.length || result.rows[0].role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin permission required.",
      });
    }

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid login session.",
    });
  }
}

// GET: Customers can see active discounts
router.get("/", async (req, res) => {
  try {
      const result = await pool.query(`
      SELECT *
      FROM discounts
      WHERE enabled = TRUE
      AND (expires_at IS NULL OR expires_at >= CURRENT_DATE)
      ORDER BY flash_sale DESC, id DESC
    `);

    res.json({
      success: true,
      discounts: result.rows.map((discount) => ({
        ...discount,
        value: Number(discount.value),
      })),
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to load discounts.",
    });
  }
});

// POST: Admin creates a discount
router.post("/", adminOnly, async (req, res) => {
  try {
    const { code, type, value, expiresAt, flashSale } = req.body;
    const normalizedCode = code?.trim().toUpperCase();

    if (
      !normalizedCode ||
      !["percentage", "fixed"].includes(type) ||
      !Number.isFinite(Number(value)) ||
      Number(value) <= 0 ||
      (type === "percentage" && Number(value) > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount information.",
      });
    }

    const result = await pool.query(
      `INSERT INTO discounts
       (code, type, value, expires_at, flash_sale)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        normalizedCode,
        type,
        Number(value),
        expiresAt || null,
        Boolean(flashSale),
      ]
    );

    res.status(201).json({
      success: true,
      discount: {
        ...result.rows[0],
        value: Number(result.rows[0].value),
      },
    });
  } catch (error) {
    console.error(error.message);

    res.status(error.code === "23505" ? 409 : 500).json({
      success: false,
      message: error.code === "23505"
        ? "This discount code already exists."
        : "Failed to create discount.",
    });
  }
});

// PUT: Admin edits a discount
router.put("/:id", adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { value, enabled, flashSale } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount ID.",
      });
    }

    if (
      value !== undefined &&
      (!Number.isFinite(Number(value)) || Number(value) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount value.",
      });
    }

    const result = await pool.query(
      `UPDATE discounts
       SET value = COALESCE($1, value),
           enabled = COALESCE($2, enabled),
           flash_sale = COALESCE($3, flash_sale)
       WHERE id = $4
       RETURNING *`,
      [
        value === undefined ? null : Number(value),
        enabled === undefined ? null : Boolean(enabled),
        flashSale === undefined ? null : Boolean(flashSale),
        id,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Discount not found.",
      });
    }

    res.json({
      success: true,
      discount: {
        ...result.rows[0],
        value: Number(result.rows[0].value),
      },
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to update discount.",
    });
  }
});

// DELETE: Admin deletes a discount
router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount ID.",
      });
    }

    const result = await pool.query(
      "DELETE FROM discounts WHERE id = $1 RETURNING id",
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Discount not found.",
      });
    }

    res.json({
      success: true,
      message: "Discount deleted successfully.",
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to delete discount.",
    });
  }
});

module.exports = router;