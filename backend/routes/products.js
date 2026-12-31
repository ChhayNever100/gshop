const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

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
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid login session.",
    });
  }
}

// ==========================================
// GET ALL PRODUCTS
// ==========================================

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        category,
        price,
        stock,
        description,
        image_url,
        old_price AS "oldPrice",
        rating,
        tag,
        created_at
      FROM products
      ORDER BY id ASC
    `);

    res.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to load products.",
    });
  }
});

// ==========================================
// ADD PRODUCT
// ==========================================

router.post("/", adminOnly, async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      oldPrice,
      rating = 5,
      stock,
      tag,
      description,
    } = req.body;

    const imageUrl = req.body.image_url || req.body.image || null;

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    const parsedRating = Number(rating);

    const parsedOldPrice =
      oldPrice === "" || oldPrice === undefined || oldPrice === null
        ? null
        : Number(oldPrice);

    if (
      !name?.trim() ||
      !category?.trim() ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0 ||
      !Number.isFinite(parsedRating) ||
      parsedRating < 0 ||
      parsedRating > 5 ||
      (parsedOldPrice !== null &&
        (!Number.isFinite(parsedOldPrice) || parsedOldPrice < 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product information.",
      });
    }

    const result = await pool.query(
      `INSERT INTO products (
        name,
        category,
        price,
        stock,
        description,
        image_url,
        old_price,
        rating,
        tag
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING
        id,
        name,
        category,
        price,
        stock,
        description,
        image_url,
        old_price AS "oldPrice",
        rating,
        tag`,
      [
        name.trim(),
        category.trim(),
        parsedPrice,
        parsedStock,
        description || "",
        imageUrl,
        parsedOldPrice,
        parsedRating,
        tag || null,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create product.",
    });
  }
});

// ==========================================
// EDIT PRODUCT
// ==========================================

router.put("/:id", adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);

    const {
      name,
      category,
      price,
      oldPrice,
      rating = 5,
      stock,
      tag,
      description,
    } = req.body;

    const imageUrl = req.body.image_url || req.body.image || null;

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    const parsedRating = Number(rating);

    const parsedOldPrice =
      oldPrice === "" || oldPrice === undefined || oldPrice === null
        ? null
        : Number(oldPrice);

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !name?.trim() ||
      !category?.trim() ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0 ||
      !Number.isFinite(parsedRating) ||
      parsedRating < 0 ||
      parsedRating > 5 ||
      (parsedOldPrice !== null &&
        (!Number.isFinite(parsedOldPrice) || parsedOldPrice < 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product information.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET
         name = $1,
         category = $2,
         price = $3,
         stock = $4,
         image_url = $5,
         old_price = $6,
         rating = $7,
         tag = $8,
         description = $9
       WHERE id = $10
       RETURNING
         id,
         name,
         category,
         price,
         stock,
         description,
         image_url,
         old_price AS "oldPrice",
         rating,
         tag`,
      [
        name.trim(),
        category.trim(),
        parsedPrice,
        parsedStock,
        imageUrl,
        parsedOldPrice,
        parsedRating,
        tag || null,
        description || "",
        id,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    res.json({
      success: true,
      message: "Product updated successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to update product.",
    });
  }
});

// ==========================================
// DELETE PRODUCT
// ==========================================

router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      "DELETE FROM products WHERE id = $1 RETURNING id",
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    res.json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to delete product.",
    });
  }
});

module.exports = router;