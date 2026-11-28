# Spendly

Spendly is a single-user personal finance MVP built with Next.js, Prisma, and hosted PostgreSQL. It supports income and expense transactions, dashboard totals, category summaries, search, filters, editing, and deletion.

## Requirements

- Node.js 20.19 or newer (Node.js 22 LTS recommended)
- A PostgreSQL database; the example configuration is for Neon

## Run locally

1. Create or link a Neon project and copy its pooled and unpooled PostgreSQL connection strings.
2. Neon CLI writes `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) to `.env.local` or `.env`. Keep both values private.
3. Install and initialize:

   ```powershell
   npm install
   npm run db:generate
   npm run db:deploy
   npm run dev
   ```

4. Open `http://localhost:3000`.

The migration creates the transaction table. Amounts are stored as PostgreSQL `DECIMAL`, not floating-point values. The dashboard and API require a reachable database.

## Deploy

Deploy this Next.js app to Vercel or another Node.js host. Add both `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to its environment variables and run `npm run db:deploy` against the production database before serving the app. Do not commit `.env` or database credentials.

This MVP intentionally has no login or multi-user access. Keep it private and use sample data until authentication is added; do not store sensitive real financial records in a public deployment.

## API

- `GET /api/transactions` (optional `type`, `category`, and `search` query parameters)
- `POST /api/transactions`
- `GET /api/transactions/:id`
- `PUT /api/transactions/:id`
- `DELETE /api/transactions/:id`
- `GET /api/summary`
