# Forma store

Arabic (RTL) single-product store for Morocco: Next.js 16, TypeScript, Tailwind, Supabase PostgreSQL. Customers order without an account. Orders are managed at `/admin` and announced on Telegram.

- [Deployment, administrator and Telegram setup](docs/DEPLOYMENT.md)
- [Launch checklist](docs/LAUNCH-CHECKLIST.md)
- [Image sources](PHOTOGRAPHY.md)

## Run locally

Needs Node.js 22.12+ and Docker.

```sh
npm ci
npm run db:start   # local Supabase; applies supabase/migrations
npm run env:dev    # writes .env.local with placeholder values
npm run dev        # http://localhost:3000
```

The placeholder price, delivery cost and policies are not real. A banner says so while `NEXT_PUBLIC_DEMO=true`.

To open the local `/admin`, create a user and make it an administrator (replace the email and password):

```sh
set -a; . ./.env.local; set +a
curl -s "$SUPABASE_URL/auth/v1/admin/users" -H "apikey: $SUPABASE_SECRET_KEY" \
  -H "Authorization: Bearer $SUPABASE_SECRET_KEY" -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","password":"a-long-password","email_confirm":true}'
sed 's/owner@example.com/me@example.com/' supabase/setup/create-admin.sql \
  | docker exec -i supabase_db_forma-store psql -U postgres
```

## How an order works

1. The browser checks the form, then sends it to the server action in `app/orders.ts`.
2. The server validates again with Zod, applies the rate limit and optional bot check, and takes prices from its own settings. A price sent by the browser is never used.
3. `place_order()` saves the order and its pending notification in one transaction. Repeated submissions return the first order.
4. After the reply is sent, the notification is delivered. Failures are retried with growing delays, up to 12 attempts, and shown in the dashboard. The order is safe either way.

A notification can rarely arrive twice if Telegram accepts it but its reply is lost. That is deliberate: a repeat is better than a missed order.

## Where things are

| Path | Purpose |
| --- | --- |
| `lib/store.ts` | Product name, specifications, prices, delivery text |
| `.env.example` | Every setting, explained |
| `app/orders.ts`, `lib/checkout.ts` | Ordering and validation |
| `app/admin` | Dashboard, order page, CSV export |
| `lib/server` | Server-only code: database, notifications, protection |
| `supabase/migrations` | Tables, access policies and database functions |
| `lib/analytics.ts` | Optional GA4, Meta and TikTok events |

After changing a migration: `npx supabase@3.8.0 db reset` (erases **local** data), then `npm run db:types`.

## Tests

```sh
npm run typecheck && npm run lint
npm run db:start && npm run env:test && npm run build:test
npx playwright install chromium   # or set CHROME_PATH
npm test
```

Tests use the local database and a stand-in for Telegram. They refuse to run against a remote project. `build:test` contains placeholder prices: run `npm run build` before using `npm start` for anything else.
