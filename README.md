# GAMEZONE Store

A gaming gear storefront with a React (Vite + Tailwind) frontend and an
Express + PostgreSQL backend. The visual theme stays black, purple, and blue.

## Layout

```
/                     Storefront (products, cart, checkout, wishlist, comparison)
/admin                Administrator login and dashboard
backend/              Express API
backend/routes/       API route modules (products, auth, orders, discounts,
                      wishlist, customers, payments)
backend/tests/        Integration smoke tests against the real database
```

## Running locally

Frontend (http://localhost:5173):

```
npm install
npm run dev
```

Backend (http://localhost:5000):

```
cd backend
npm install
cp .env.example .env    # then fill in real values
npm run dev
```

On boot the backend applies additive, idempotent database migrations
(`backend/upgrade-database.js`) and seeds the catalog
(`backend/seed-products.js`) before accepting requests.

## Environment variables (backend/.env)

- `DATABASE_URL` - PostgreSQL connection string (required).
- `JWT_SECRET` - session signing secret, at least 32 characters (required).
- `FRONTEND_URL` - allowed CORS origin(s), comma separated.
- `LOCAL_ADMIN_BYPASS` - keep `false`; ignored in production.
- `STRIPE_SECRET_KEY` - enables hosted card checkout when set.
- `STRIPE_WEBHOOK_SECRET` - enables verified payment webhooks when set.

Frontend (optional `.env.local` at the repo root):

- `VITE_API_URL` - backend API base including `/api`
  (defaults to `http://localhost:5000/api`).

## Administrator access

Register an account in the storefront, then promote it:

```
cd backend
node make-admin.js your@email.com
```

Or create a dedicated administrator with a strong password:

```
ADMIN_PASSWORD="a-long-strong-password" node set-admin-password.js admin@example.com
```

Administrators sign in at `/admin`. Every admin-only API route re-verifies
the `admin` role against the database on each request.

## Tests

```
cd backend
npm test          # integration smoke tests against the configured database
npm run upgrade   # apply migrations manually
npm run seed      # seed/backfill the product catalog
npm run check-db  # list database tables
```

Frontend checks:

```
npm run lint
npm run build
```

## Payments

Card payments use Stripe Checkout. The backend creates a hosted payment
session from the server-stored order total (client prices are never trusted),
and order payment status only becomes `paid` through a signature-verified
Stripe webhook (`POST /api/payments/webhook`).

Until `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are configured, the
storefront reports card payments as unavailable and records orders as
`unpaid`.
