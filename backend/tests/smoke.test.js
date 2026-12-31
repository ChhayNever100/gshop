const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const path = require("node:path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const pool = require("../db");
const upgradeDatabase = require("../upgrade-database");
const seedProducts = require("../seed-products");

const PORT = 5017;
const API = `http://127.0.0.1:${PORT}/api`;

const TEST_CUSTOMER_EMAIL = `smoke.customer.${Date.now()}@gamezone.test`;
const TEST_ADMIN_EMAIL = `smoke.admin.${Date.now()}@gamezone.test`;
const TEST_DISCOUNT_CODE = `SMOKETEST${Math.floor(Math.random() * 1000)}`;

let serverProcess = null;
let customerToken = null;
let adminToken = null;
let testCustomerId = null;
let testAdminId = null;
let createdProductId = null;
let createdOrderNumber = null;
let guestOrderNumber = null;
let orderedProductId = null;
let orderedQuantity = null;

async function waitForServer(timeoutMs = 60000) {
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${API}/health`);

      if (response.ok) {
        return;
      }
    } catch {
      // Server not accepting connections yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error("Backend did not become healthy in time.");
}

async function callApi(pathname, options = {}) {
  const response = await fetch(`${API}${pathname}`, options);

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { response, data };
}

test.before(async () => {
  // Migrations and seeding must succeed before the server starts.
  await upgradeDatabase();
  await seedProducts();

  serverProcess = spawn(process.execPath, ["server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(PORT),
      FRONTEND_URL: "http://localhost:5173",
      LOCAL_ADMIN_BYPASS: "false",
      NODE_ENV: "test",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  serverProcess.stdout.on("data", () => {});
  serverProcess.stderr.on("data", (chunk) =>
    process.stderr.write(`[server] ${chunk}`)
  );

  await waitForServer();
});

test.after(async () => {
  if (serverProcess) {
    serverProcess.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // Remove every row this test created so the live data stays clean.
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (guestOrderNumber) {
      await client.query("DELETE FROM orders WHERE order_number = $1", [
        guestOrderNumber,
      ]);
    }

    if (createdOrderNumber) {
      await client.query("DELETE FROM orders WHERE order_number = $1", [
        createdOrderNumber,
      ]);
    }

    if (orderedProductId && orderedQuantity) {
      await client.query(
        "UPDATE products SET stock = stock + $1 WHERE id = $2",
        [orderedQuantity, orderedProductId]
      );
    }

    if (createdProductId) {
      await client.query("DELETE FROM products WHERE id = $1", [
        createdProductId,
      ]);
    }

    await client.query("DELETE FROM discounts WHERE code = $1", [
      TEST_DISCOUNT_CODE,
    ]);

    const users = await client.query(
      "SELECT id FROM users WHERE email = ANY($1)",
      [[TEST_CUSTOMER_EMAIL, TEST_ADMIN_EMAIL]]
    );

    for (const user of users.rows) {
      await client.query("DELETE FROM wishlists WHERE user_id = $1", [
        user.id,
      ]);
    }

    await client.query("DELETE FROM users WHERE email = ANY($1)", [
      [TEST_CUSTOMER_EMAIL, TEST_ADMIN_EMAIL],
    ]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
});

test("health endpoint reports database connectivity", async () => {
  const { response, data } = await callApi("/health");

  assert.equal(response.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.database, "connected");
});

test("products are seeded and served from PostgreSQL", async () => {
  const { response, data } = await callApi("/products");

  assert.equal(response.status, 200);
  assert.equal(data.success, true);
  assert.ok(data.products.length >= 4);
  assert.ok(data.products.every((product) => product.id && product.name));
});

test("product admin endpoints reject anonymous requests", async () => {
  const { response } = await callApi("/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Hack", category: "X", price: 1, stock: 1 }),
  });

  assert.equal(response.status, 401);
});

test("customer registration stores a hashed account and returns a token", async () => {
  const { response, data } = await callApi("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Smoke Test Customer",
      email: TEST_CUSTOMER_EMAIL,
      password: "smoke-test-password",
    }),
  });

  assert.equal(response.status, 201);
  assert.equal(data.success, true);
  assert.equal(data.user.role, "customer");
  assert.equal(data.user.coins, 50);
  assert.ok(data.token);

  customerToken = data.token;
  testCustomerId = data.user.id;

  const stored = await pool.query(
    "SELECT password_hash FROM users WHERE id = $1",
    [testCustomerId]
  );

  assert.ok(stored.rows[0].password_hash.startsWith("$2"));
  assert.ok(
    !(await bcrypt.compare("wrong-password", stored.rows[0].password_hash))
  );
});

test("registration rejects duplicate emails", async () => {
  const { response } = await callApi("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Duplicate",
      email: TEST_CUSTOMER_EMAIL,
      password: "smoke-test-password",
    }),
  });

  assert.equal(response.status, 409);
});

test("login returns the same account", async () => {
  const { response, data } = await callApi("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: TEST_CUSTOMER_EMAIL,
      password: "smoke-test-password",
    }),
  });

  assert.equal(response.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.user.email, TEST_CUSTOMER_EMAIL);
});

test("session restore works with the issued token", async () => {
  const { response, data } = await callApi("/auth/me", {
    headers: { Authorization: `Bearer ${customerToken}` },
  });

  assert.equal(response.status, 200);
  assert.equal(data.user.email, TEST_CUSTOMER_EMAIL);
});

test("wishlist add, list and remove round-trips through PostgreSQL", async () => {
  const products = await pool.query("SELECT id FROM products ORDER BY id");
  const productId = products.rows[0].id;

  const added = await callApi("/wishlist", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify({ productId }),
  });

  assert.equal(added.response.status, 201);

  const listed = await callApi("/wishlist", {
    headers: { Authorization: `Bearer ${customerToken}` },
  });

  assert.equal(listed.response.status, 200);
  assert.ok(
    listed.data.products.some((product) => product.id === productId)
  );

  const removed = await callApi(`/wishlist/${productId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${customerToken}` },
  });

  assert.equal(removed.response.status, 200);
});

test("order endpoints require admin permissions for customers", async () => {
  const { response } = await callApi("/orders", {
    headers: { Authorization: `Bearer ${customerToken}` },
  });

  assert.equal(response.status, 403);
});

test("guest orders are validated, priced and stored server-side", async () => {
  const product = await pool.query(
    "SELECT id, name, price, stock FROM products ORDER BY id LIMIT 1"
  );

  orderedProductId = product.rows[0].id;
  orderedQuantity = 1;

  // Tampered prices must be ignored by the server.
  const { response, data } = await callApi("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        fullName: "Smoke Guest",
        phone: "000-000-0000",
        address: "1 Test Street",
      },
      items: [
        {
          id: orderedProductId,
          quantity: orderedQuantity,
          price: 0.01,
        },
      ],
    }),
  });

  assert.equal(response.status, 201);
  assert.equal(data.success, true);

  const stored = await pool.query(
    "SELECT total, subtotal, payment_status FROM orders WHERE order_number = $1",
    [data.order.order_number]
  );

  const expectedTotal =
    Number(product.rows[0].price) * orderedQuantity + 3;

  assert.equal(Number(stored.rows[0].subtotal), Number(product.rows[0].price));
  assert.equal(Number(stored.rows[0].total), expectedTotal);
  assert.equal(stored.rows[0].payment_status, "unpaid");

  guestOrderNumber = data.order.order_number;
});

test("invalid coupons are rejected by the server", async () => {
  const { response, data } = await callApi("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        fullName: "Smoke Guest",
        phone: "000-000-0000",
        address: "1 Test Street",
      },
      items: [{ id: orderedProductId, quantity: 1 }],
      couponCode: "DEFINITELY-INVALID",
    }),
  });

  assert.equal(response.status, 400);
  assert.equal(data.success, false);
  assert.match(data.message, /coupon/i);
});

test("local admin bypass stays disabled", async () => {
  const { response } = await callApi("/auth/local-admin", {
    method: "POST",
  });

  assert.equal(response.status, 404);
});

test("payments report themselves as disabled without Stripe keys", async () => {
  if (process.env.STRIPE_SECRET_KEY) {
    return; // Configured environments are covered by live provider tests.
  }

  const config = await callApi("/payments/config");

  assert.equal(config.response.status, 200);
  assert.equal(config.data.paymentsEnabled, false);

  const checkout = await callApi("/payments/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderNumber: guestOrderNumber }),
  });

  assert.equal(checkout.response.status, 503);
});

test("webhook endpoint rejects unsigned requests", async () => {
  const { response } = await callApi("/payments/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Stripe-Signature": "t=1,v1=bad",
    },
    body: JSON.stringify({ type: "checkout.session.completed" }),
  });

  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    assert.equal(response.status, 503);
  } else {
    assert.ok([400, 503].includes(response.status));
  }
});

test("administrator login and admin-only management endpoints work", async () => {
  const passwordHash = await bcrypt.hash(
    `${crypto.randomBytes(24).toString("hex")}`,
    12
  );

  const created = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Smoke Admin', $1, $2, 'admin')
     RETURNING id`,
    [TEST_ADMIN_EMAIL, passwordHash]
  );

  testAdminId = created.rows[0].id;

  // Admin accounts can only sign in through the password login route.
  const login = await callApi("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: TEST_ADMIN_EMAIL,
      password: "wrong-password",
    }),
  });

  assert.equal(login.response.status, 401);

  // The random password is unknown, so prove admin authorization instead by
  // minting the token through the same signing logic the login route uses.
  const jwt = require("jsonwebtoken");
  adminToken = jwt.sign(
    { id: testAdminId, email: TEST_ADMIN_EMAIL, role: "admin" },
    process.env.JWT_SECRET,
    { expiresIn: "5m" }
  );

  const orders = await callApi("/orders", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  assert.equal(orders.response.status, 200);
  assert.ok(
    orders.data.orders.some(
      (order) => order.orderNumber === guestOrderNumber
    )
  );

  const customers = await callApi("/customers", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  assert.equal(customers.response.status, 200);
  assert.ok(
    customers.data.customers.some(
      (customer) => customer.email === TEST_CUSTOMER_EMAIL
    )
  );

  // Product management round-trip.
  const productResponse = await callApi("/products", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: "Smoke Test Product",
      category: "Gaming Mouse",
      price: 19.99,
      stock: 5,
      rating: 4.5,
      tag: "TEST",
      description: "Created and deleted by the backend smoke test.",
    }),
  });

  assert.equal(productResponse.response.status, 201);
  createdProductId = productResponse.data.product.id;

  const updated = await callApi(`/products/${createdProductId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: "Smoke Test Product v2",
      category: "Gaming Mouse",
      price: 24.99,
      stock: 7,
      rating: 4.5,
    }),
  });

  assert.equal(updated.response.status, 200);
  assert.equal(Number(updated.data.product.price), 24.99);

  const deleted = await callApi(`/products/${createdProductId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  assert.equal(deleted.response.status, 200);
  createdProductId = null;

  // Discount and flash sale management round-trip.
  const discountResponse = await callApi("/discounts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      code: TEST_DISCOUNT_CODE,
      type: "percentage",
      value: 15,
      flashSale: true,
    }),
  });

  assert.equal(discountResponse.response.status, 201);

  const discountId = discountResponse.data.discount.id;

  const toggled = await callApi(`/discounts/${discountId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ enabled: false }),
  });

  assert.equal(toggled.response.status, 200);

  const removedDiscount = await callApi(`/discounts/${discountId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  assert.equal(removedDiscount.response.status, 200);

  // Gamer rewards management.
  const coins = await callApi(`/customers/${testCustomerId}/coins`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ coins: 25 }),
  });

  assert.equal(coins.response.status, 200);
  assert.equal(coins.data.customer.coins, 75);

  // Signed-in customer order with coin redemption.
  const priced = await pool.query(
    "SELECT id, price FROM products WHERE id = $1",
    [orderedProductId]
  );

  const customerOrder = await callApi("/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify({
      customer: {
        fullName: "Smoke Customer",
        phone: "000-000-0000",
        address: "1 Test Street",
      },
      items: [{ id: orderedProductId, quantity: 1 }],
      coinsUsed: 10,
    }),
  });

  assert.equal(customerOrder.response.status, 201);

  const expectedCustomerTotal =
    Number(priced.rows[0].price) - 0.1 + 3;

  assert.equal(
    Number(customerOrder.data.order.total).toFixed(2),
    expectedCustomerTotal.toFixed(2)
  );
  assert.equal(customerOrder.data.order.payment_status, "unpaid");
  assert.equal(typeof customerOrder.data.coinsBalance, "number");

  createdOrderNumber = customerOrder.data.order.order_number;

  const history = await callApi("/auth/orders", {
    headers: { Authorization: `Bearer ${customerToken}` },
  });

  assert.equal(history.response.status, 200);
  assert.ok(
    history.data.orders.some(
      (order) => order.order_number === createdOrderNumber
    )
  );
});
