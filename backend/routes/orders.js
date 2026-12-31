const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// ==========================================
// AUTHENTICATION
// ==========================================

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

async function adminOnly(req, res, next) {
  try {
    const result = await pool.query(
      "SELECT role FROM users WHERE id = $1",
      [req.user.id]
    );

    if (!result.rows.length || result.rows[0].role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin permission required.",
      });
    }

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Admin verification failed.",
    });
  }
}

// ==========================================
// GET ALL ORDERS (ADMIN)
// ==========================================

router.get("/", authenticate, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.*,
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
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `);

    const orders = result.rows.map((order) => ({
      id: order.id,
      orderNumber: order.order_number,
      status: order.status,
      total: Number(order.total),
      subtotal: Number(order.subtotal),
      couponDiscount: Number(order.coupon_discount),
      coinDiscount: Number(order.coin_discount),
      shipping: Number(order.shipping),
      coinsUsed: Number(order.coins_used),
      coinsEarned: Number(order.coins_earned),
      accountEmail: order.customer_email,
      customer: {
        fullName: order.customer_name,
        phone: order.customer_phone,
        email: order.customer_email,
        address: order.delivery_address,
      },
      items: order.items,
      date: order.created_at,
      paymentStatus: order.payment_status || "unpaid",
      paidAt: order.paid_at,
    }));

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Failed to load orders.",
    });
  }
});

// ==========================================
// CREATE ORDER
// ==========================================

router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      customer,
      accountEmail,
      items,
      couponCode,
      coinsUsed = 0,
    } = req.body;

    if (
      !customer?.fullName?.trim() ||
      !customer?.phone?.trim() ||
      !customer?.address?.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order information.",
      });
    }

    let userToken = null;

    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(" ")[1];

        userToken = jwt.verify(
          token,
          process.env.JWT_SECRET
        );
      } catch {
        return res.status(401).json({
          success: false,
          message: "Invalid login session.",
        });
      }
    }

    if (
      !Number.isInteger(Number(coinsUsed)) ||
      Number(coinsUsed) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coin amount.",
      });
    }

    if (!userToken && Number(coinsUsed) > 0) {
      return res.status(401).json({
        success: false,
        message: "Login required to use coins.",
      });
    }

    // Combine duplicate product entries
    const quantities = new Map();

    for (const item of items) {
      const id = Number(item.id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(id) ||
        id <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product quantity.",
        });
      }

      quantities.set(
        id,
        (quantities.get(id) || 0) + quantity
      );
    }

    await client.query("BEGIN");

    // Verify customer account
    let user = null;

    if (userToken) {
      const result = await client.query(
        `SELECT id, name, email, coins
         FROM users
         WHERE id = $1
         FOR UPDATE`,
        [userToken.id]
      );

      if (!result.rows.length) {
        throw new Error("Customer account not found.");
      }

      user = result.rows[0];
    }

    // Load real product prices and stock
    let subtotal = 0;
    const savedItems = [];

    for (const [id, quantity] of quantities) {
      const result = await client.query(
        `SELECT id, name, price, stock, image_url
         FROM products
         WHERE id = $1
         FOR UPDATE`,
        [id]
      );

      if (!result.rows.length) {
        throw new Error("A product no longer exists.");
      }

      const product = result.rows[0];

      if (Number(product.stock) < quantity) {
        throw new Error(
          `${product.name} does not have enough stock.`
        );
      }

      const price = Number(product.price);

      subtotal += price * quantity;

      savedItems.push({
        ...product,
        quantity,
        price,
      });
    }

    // Validate coupon directly against PostgreSQL
    let couponDiscount = 0;
    const normalizedCoupon = couponCode?.trim().toUpperCase();

    if (normalizedCoupon) {
      const couponResult = await client.query(
        `SELECT *
         FROM discounts
         WHERE code = $1
         AND enabled = TRUE
         AND (
           expires_at IS NULL
           OR expires_at >= CURRENT_DATE
         )
         FOR UPDATE`,
        [normalizedCoupon]
      );

      if (!couponResult.rows.length) {
        throw new Error("Invalid or expired coupon.");
      }

      const coupon = couponResult.rows[0];
      const value = Number(coupon.value);

      couponDiscount =
        coupon.type === "percentage"
          ? subtotal * (value / 100)
          : Math.min(subtotal, value);
    }

    couponDiscount = Math.round(couponDiscount * 100) / 100;

    // Validate and calculate coin redemption
    const requestedCoins = Number(coinsUsed);
    let coinDiscount = 0;

    if (user) {
      const availableCoins = Number(user.coins);

      const maximumCoins = Math.min(
        availableCoins,
        Math.floor(
          Math.max(0, subtotal - couponDiscount) / 0.01
        )
      );

      if (requestedCoins > maximumCoins) {
        throw new Error("Not enough GAMEZONE coins.");
      }

      coinDiscount = requestedCoins * 0.01;
    }

    // Shipping is calculated by the server
    const shipping = 3;

    const total = Math.max(
      0,
      subtotal - couponDiscount - coinDiscount + shipping
    );

    const coinsEarned = user
      ? Math.floor(
          Math.max(0, subtotal - couponDiscount) / 10
        ) * 10
      : 0;

    // Update customer coins
    let updatedCoins = null;

    if (user) {
      const coinResult = await client.query(
        `UPDATE users
         SET coins = coins - $1 + $2
         WHERE id = $3
         RETURNING coins`,
        [requestedCoins, coinsEarned, user.id]
      );

      updatedCoins = Number(coinResult.rows[0].coins);
    }

    // Generate order number on the server
    const orderNumber =
      `GZ-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    // Save order
    const orderResult = await client.query(
      `INSERT INTO orders (
        user_id,
        total,
        status,
        order_number,
        customer_name,
        customer_phone,
        customer_email,
        delivery_address,
        subtotal,
        coupon_discount,
        coin_discount,
        shipping,
      coins_used,
      coins_earned,
      payment_status,
      stripe_session_id
      )
      VALUES (
        $1, $2, 'Pending', $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12, $13,
        'unpaid', NULL
      )
      RETURNING *`,
      [
        user?.id || null,
        total,
        orderNumber,
        customer.fullName.trim(),
        customer.phone.trim(),
        user?.email || accountEmail || customer.email || null,
        customer.address.trim(),
        subtotal,
        couponDiscount,
        coinDiscount,
        shipping,
        requestedCoins,
        coinsEarned,
      ]
    );

    const savedOrder = orderResult.rows[0];

    // Save purchased products and reduce inventory
    for (const item of savedItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          price,
          quantity,
          image_url
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          savedOrder.id,
          item.id,
          item.name,
          item.price,
          item.quantity,
          item.image_url,
        ]
      );

      await client.query(
        `UPDATE products
         SET stock = stock - $1
         WHERE id = $2`,
        [item.quantity, item.id]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Order saved successfully.",
      order: {
        id: savedOrder.id,
        order_number: savedOrder.order_number,
        status: savedOrder.status,
        subtotal,
        coupon_discount: couponDiscount,
        coin_discount: coinDiscount,
        shipping,
        total,
        coins_used: requestedCoins,
        coins_earned: coinsEarned,
        payment_status: savedOrder.payment_status || "unpaid",
      },
      coinsBalance: updatedCoins,
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("ORDER ERROR:", error.message);

    res.status(400).json({
      success: false,
      message: error.message,
    });

  } finally {
    client.release();
  }
});

// ==========================================
// CUSTOMER ORDER HISTORY (also served at /api/auth/orders)
// ==========================================

router.get("/mine", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        o.id,
        o.order_number,
        o.status,
        o.total,
        o.payment_status,
        o.paid_at,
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
// UPDATE ORDER STATUS (ADMIN)
// ==========================================

router.patch(
  "/:orderNumber/status",
  authenticate,
  adminOnly,
  async (req, res) => {
    try {
      const allowedStatuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
        "Completed",
      ];

      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status.",
        });
      }

      const result = await pool.query(
        `UPDATE orders
         SET status = $1
         WHERE order_number = $2
         RETURNING *`,
        [req.body.status, req.params.orderNumber]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }

      res.json({
        success: true,
        order: result.rows[0],
      });

    } catch (error) {
      console.error(error.message);

      res.status(500).json({
        success: false,
        message: "Failed to update order.",
      });
    }
  }
);

// ==========================================
// DELETE ORDER (ADMIN)
// ==========================================

router.delete(
  "/:orderNumber",
  authenticate,
  adminOnly,
  async (req, res) => {
    try {
      const result = await pool.query(
        `DELETE FROM orders
         WHERE order_number = $1
         RETURNING id`,
        [req.params.orderNumber]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }

      res.json({
        success: true,
        message: "Order deleted successfully.",
      });

    } catch (error) {
      console.error(error.message);

      res.status(500).json({
        success: false,
        message: "Failed to delete order.",
      });
    }
  }
);

module.exports = router;