require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const pool = require("./db");
const upgradeDatabase = require("./upgrade-database");
const seedProducts = require("./seed-products");

const app = express();
const PORT = process.env.PORT || 5000;

// API routes
const productsRoutes = require("./routes/products");
const authRoutes = require("./routes/auth");
const ordersRoutes = require("./routes/orders");
const discountsRoutes = require("./routes/discounts");
const wishlistRoutes = require("./routes/wishlist");
const customersRoutes = require("./routes/customers");
const paymentsRoutes = require("./routes/payments");

// Fail fast on missing secrets instead of signing tokens with undefined.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(
    "FATAL: JWT_SECRET is missing or too short (at least 32 characters)."
  );
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("FATAL: DATABASE_URL is missing.");
  process.exit(1);
}

// Security
const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));

// Keep the raw body so Stripe webhook signatures can be verified.
app.use(
  express.json({
    limit: "1mb",
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/register", loginLimiter);

// API endpoints
app.use("/api/products", productsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/discounts", discountsRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/customers", customersRoutes);
app.use("/api/payments", paymentsRoutes);

// Health check, including database connectivity
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      success: true,
      message: "GAMEZONE backend is running!",
      database: "connected",
      payments: process.env.STRIPE_SECRET_KEY ? "configured" : "not configured",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: "Database unavailable.",
      database: "disconnected",
    });
  }
});

// Serve the built storefront and client-side routes in a single deployment.
const storefrontDirectory = require("node:path").join(__dirname, "..", "dist");
app.use(require("express").static(storefrontDirectory));
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api") &&
      req.accepts("html") && require("node:fs").existsSync(require("node:path").join(storefrontDirectory, "index.html"))) {
    return res.sendFile(require("node:path").join(storefrontDirectory, "index.html"));
  }
  next();
});
// Not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// Error handler (four arguments are required by Express)
app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

async function startServer() {
  // Apply additive migrations and seed the catalog before serving traffic.
  await upgradeDatabase();
  await seedProducts();

  app.listen(PORT, () => {
    console.log(`🎮 GAMEZONE backend running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("FATAL: could not start GAMEZONE backend:", error.message);
  process.exit(1);
});
