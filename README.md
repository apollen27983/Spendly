# Spendly

Spendly is a personal finance app built with Next.js, Prisma, and hosted PostgreSQL. It supports income and expense transactions, dashboard totals, category summaries, search, filters, editing, and deletion, with account authentication and OWNER/GUEST roles.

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

4. Open `http://localhost:3000` and create an account. Every new account has the GUEST role.

The migrations create the transaction, user, and session tables. Amounts are stored as PostgreSQL `DECIMAL`, not floating-point values. The dashboard and API require a reachable database.

## Accounts and roles

- Sign up at `/sign-up` and sign in at `/sign-in`. Passwords are hashed with Node.js `scrypt`; sessions use random opaque tokens in HttpOnly, SameSite cookies, with only token hashes stored in the database.
- Anyone can register; every account starts as GUEST. To bootstrap the first OWNER, register that account and run this statement using a trusted PostgreSQL admin connection:

  ```sql
  UPDATE "User" SET "role" = 'OWNER' WHERE "email" = 'owner@example.com';
  ```

- After bootstrap, OWNERs can change other users' roles at `/users` and can create, edit, and delete transactions.
- GUEST accounts can view transactions and summaries, but cannot modify transactions or access user management. Transaction data remains shared across accounts.
- Owners cannot change their own roles. The application also checks permissions in its API handlers; hiding controls in the UI is not the security boundary.

## Deploy

Deploy this Next.js app to Vercel or another Node.js host. Add both `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to its environment variables and run `npm run db:deploy` against the production database before serving the app. Use HTTPS in production so session cookies are Secure. Do not commit `.env` or database credentials.

## API

- `POST /api/auth/signup`, `POST /api/auth/signin`, and `POST /api/auth/logout`
- `GET /api/transactions` (authenticated; optional `type`, `category`, and `search` query parameters)
- `POST /api/transactions`, `PUT /api/transactions/:id`, and `DELETE /api/transactions/:id` (OWNER only)
- `GET /api/transactions/:id` and `GET /api/summary` (authenticated)
- `GET /api/users` and `PATCH /api/users/:id` (OWNER only; role changes cannot target the current user)
