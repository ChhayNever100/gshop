# Hosting GAMEZONE

This package serves the storefront and API from one Node.js service.

## Hosted deployment

1. Create a PostgreSQL database and a Node.js web service using this folder as the project root.
2. Set the build command to `npm ci && npm ci --prefix backend --omit=dev && npm run build`.
3. Set the start command to `npm start --prefix backend`.
4. Set DATABASE_URL to your database connection string, JWT_SECRET to a private randomly generated value of at least 32 characters, and FRONTEND_URL to the public URL of the service. Your host normally supplies PORT.
5. Open the public URL. The admin page is at /admin and the database health endpoint is /api/health.

The backend runs its existing migrations and catalog seed on startup. Use a new database for a first deployment or back up an existing database before starting.

## Container deployment

Build the image with `docker build -t gamezone .` and run it on your container host with the same environment variables and a reachable PostgreSQL database. The service defaults to port 5000 when PORT is unset.

## Local production preview

Install Node.js 24 and PostgreSQL. Install dependencies with the build command above. Create backend/.env using backend/.env.example as a template, then run `npm start --prefix backend`. Open http://localhost:5000.

Payment checkout requires the existing Stripe environment variables to be configured. Without them, card checkout remains unavailable.

The package excludes local environment files and installed dependencies. Existing database connectivity and the full checkout flow have not been verified.
