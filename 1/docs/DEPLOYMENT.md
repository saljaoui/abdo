# Deployment

You need a GitHub repository, a [Supabase](https://supabase.com) project, a [Vercel](https://vercel.com) account and Telegram.

## 1. Database

1. Create a Supabase project. Choose a European region and save the database password.
2. In this folder, link the project and apply the migration:

   ```sh
   npx supabase@3.8.0 login
   npx supabase@3.8.0 link --project-ref YOUR-PROJECT-REF
   npx supabase@3.8.0 db push
   ```

   Without the CLI, paste `supabase/migrations/20261225120000_orders.sql` into the SQL Editor and run it once.
3. **Authentication > Sign In / Providers:** turn off new user sign-ups. The settings in `supabase/config.jsonc` only affect the local copy.

## 2. Administrator

1. **Authentication > Users > Add user:** enter your email and a unique password of at least 12 characters, and confirm the user automatically.
2. Open `supabase/setup/create-admin.sql`, replace the email, and run it in the SQL Editor. It must return one row.

An account without this second step cannot see any order. To remove access, delete the user in Supabase.

## 3. Telegram

1. In Telegram, message **@BotFather**, send `/newbot`, and copy the token.
2. Send any message to your new bot. For a team, add the bot to a private group and write there.
3. Open `https://api.telegram.org/botYOUR-TOKEN/getUpdates` and copy `chat.id`. Group numbers start with `-`.
4. Use these as `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.

Messages contain customer names, phone numbers and addresses. Keep the chat private. If the token leaks, send `/revoke` to BotFather.

## 4. Vercel

1. Import the repository. **Set Root Directory to `1`**, because the project is inside that folder.
2. Add the variables from `.env.example` for **Production**. Mark the ones labelled SECRET as sensitive. Generate `CRON_SECRET` with `openssl rand -hex 32`.
3. Do not give Preview deployments the production Supabase keys: test orders would mix with real ones.
4. Deploy, connect your domain, set `SITE_URL` to it, and redeploy.

`NEXT_PUBLIC_` values and `SITE_URL` are fixed at build time. **Redeploy after every change**, including the price.

## 5. Notification retries

A notification is sent immediately after each order. To retry failures every minute, edit the two values in `supabase/setup/notification-cron.sql` and run it once in the SQL Editor. `vercel.json` also adds a daily check.

To stop it: `select cron.unschedule('order-notifications');`

## 6. Optional services

**WhatsApp Business Cloud API.** Only the official API is supported. Create an approved Arabic (`ar`) *utility* template whose body has nine variables, in this order: reference, name, phone, city, address, product, quantity, total, date. Then set the five `WHATSAPP_` variables. Meta may charge per message.

**Turnstile.** Create a Cloudflare Turnstile widget for your domain and set both keys. Add it if you receive fake orders.

**Tracking.** Set any of the three IDs. A consent banner appears, and nothing loads before the visitor agrees.

| Moment | GA4 | Meta | TikTok |
| --- | --- | --- | --- |
| Product page | `view_item` | `ViewContent` | `ViewContent` |
| Checkout opened | `begin_checkout` | `InitiateCheckout` | `InitiateCheckout` |
| Order saved | `purchase` | `Purchase` | `PlaceAnOrder` |

The last row means an order was *placed*. With cash on delivery, no money has been received and the order may still be cancelled. Use the dashboard for real revenue. Values exclude delivery. In Meta and TikTok, keep automatic advanced matching off so they do not read the form.

## Hosting elsewhere

Rate limiting trusts the visitor address that Vercel provides. On another host, make the proxy overwrite `X-Real-IP` and `X-Forwarded-For`, otherwise visitors can fake them.

## Costs

Checked in December 2026. Confirm before paying.

| Service | Plan | Monthly |
| --- | --- | --- |
| Vercel | Pro. The free Hobby plan is limited to personal, non-commercial use | $20 |
| Supabase | Free: 500 MB, **no backups**, paused after 1 week without activity | $0 |
| | Pro: daily backups kept for 7 days, never paused | from $25 |
| Telegram, Turnstile | | $0 |

Your domain is extra. On Supabase Free, export the orders to CSV regularly.
