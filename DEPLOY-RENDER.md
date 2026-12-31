# Deploy GAMEZONE on Render

The included render.yaml creates a Node web service and PostgreSQL database in Singapore. Review the resource plans and current pricing before deploying. Free resources have limitations and are intended for a trial.

## 1. Put the project on GitHub

Create a private GitHub repository and push this project to it. Include render.yaml, package-lock.json and backend/package-lock.json. Do not upload .env files, node_modules or database backups. Your local .env is not needed by Render.

## 2. Create the deployment

1. Sign in at https://dashboard.render.com/
2. Choose New > Blueprint.
3. Connect GitHub and select the GAMEZONE repository and branch.
4. Review the two resources and any costs, then choose Deploy Blueprint.
5. Wait for the build and database startup to finish. Open the URL shown on the web service.

The storefront is at /, the admin page at /admin, and the health check at /api/health.

## 3. Check the store

Open /api/health and confirm success is true. Browse products and try the cart and registration with a test account. The server runs the existing database migrations and catalog seed at startup. Use a new database for this first deployment.

## 4. Optional payments

Card checkout requires your own Stripe configuration. The initial deployment can run without card checkout. See the existing backend environment example for the variable names and the payment section of README.md for the webhook path.

## Local development

Run npm install at the project root and inside backend. Configure backend/.env using backend/.env.example. Start the backend with npm run dev inside backend and the frontend with npm run dev at the project root.

## References

https://render.com/docs/infrastructure-as-code
https://render.com/docs/blueprint-spec