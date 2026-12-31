const express = require("express");
const router = express.Router();
const pool = require("../db");

// Stripe is loaded lazily so the server still boots when the SDK or the
// secret key is absent. Payments simply report themselves as disabled.
let stripeClient = null;

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    return null;
  }

  if (!stripeClient) {
    const Stripe = require("stripe");
    stripeClient = Stripe(process.env.STRIPE_SECRET_KEY);
  }

  return stripeClient;
}

// PUBLIC: lets the storefront know whether card payments are available.
router.get("/config", (req, res) => {
  res.json({
    success: true,
    paymentsEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
  });
});

// CREATE A SECURE CHECKOUT SESSION FOR A SAVED ORDER
router.post("/checkout", async (req, res) => {
  try {
    const stripe = getStripe();

    if (!stripe) {
      return res.status(503).json({
        success: false,
        paymentsEnabled: false,
        message: "Card payments are not configured on this store.",
      });
    }

    const orderNumber = String(req.body.orderNumber || "").trim();

    if (!orderNumber) {
      return res.status(400).json({
        success: false,
        message: "Order number is required.",
      });
    }

    const result = await pool.query(
      `SELECT id, order_number, total, customer_email,
              payment_status, user_id
       FROM orders
       WHERE order_number = $1`,
      [orderNumber]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = result.rows[0];

    if (order.payment_status === "paid") {
      return res.status(409).json({
        success: false,
        message: "This order has already been paid.",
      });
    }

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).split(",")[0].trim();

    const cents = Math.round(Number(order.total) * 100);

    if (!Number.isInteger(cents) || cents <= 0) {
      return res.status(400).json({
        success: false,
        message: "This order has an invalid payment amount.",
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: cents,
            product_data: {
              name: `GAMEZONE Order ${order.order_number}`,
            },
          },
        },
      ],
      metadata: { orderNumber: order.order_number },
      ...(order.customer_email
        ? { customer_email: order.customer_email }
        : {}),
      success_url: `${frontendUrl}/?payment=success&order=${encodeURIComponent(
        order.order_number
      )}`,
      cancel_url: `${frontendUrl}/?payment=cancelled`,
    });

    await pool.query(
      `UPDATE orders
       SET stripe_session_id = $1
       WHERE id = $2`,
      [session.id, order.id]
    );

    res.json({
      success: true,
      paymentsEnabled: true,
      url: session.url,
    });
  } catch (error) {
    console.error("PAYMENT ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not start the payment session.",
    });
  }
});

// VERIFIED STRIPE WEBHOOK
// The signature is checked with STRIPE_WEBHOOK_SECRET before anything is
// trusted. Unsigned or tampered requests are rejected with 400.
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const stripe = getStripe();

    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
      return res.status(503).json({
        success: false,
        message: "Payment webhooks are not configured.",
      });
    }

    const signature = req.headers["stripe-signature"];

    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (error) {
      console.error("WEBHOOK SIGNATURE ERROR:", error.message);

      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    try {
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const sessionId = session.id;

        // Confirm payment only when Stripe reports the money as received.
        const paid =
          session.payment_status === "paid" ||
          session.status === "complete";

        if (paid) {
          await pool.query(
            `UPDATE orders
             SET payment_status = 'paid',
                 paid_at = CURRENT_TIMESTAMP
             WHERE stripe_session_id = $1
             AND payment_status <> 'paid'`,
            [sessionId]
          );
        }
      }

      if (event.type === "checkout.session.expired") {
        await pool.query(
          `UPDATE orders
           SET payment_status = 'failed'
           WHERE stripe_session_id = $1
           AND payment_status = 'unpaid'`,
          [event.data.object.id]
        );
      }

      res.json({ received: true });
    } catch (error) {
      console.error("WEBHOOK ERROR:", error.message);

      res.status(500).json({
        success: false,
        message: "Webhook processing failed.",
      });
    }
  }
);

module.exports = router;
