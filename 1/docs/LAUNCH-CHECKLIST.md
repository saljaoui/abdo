# Launch checklist

Search engines stay blocked until the business settings below are complete. The server log lists what is missing.

## Business
- [ ] Price, delivery cost and cities are confirmed
- [ ] Cash on delivery is confirmed
- [ ] WhatsApp number or email is monitored
- [ ] Return and exchange policy is written
- [ ] Seller identity is written in `NEXT_PUBLIC_SELLER_AR`
- [ ] Confirmed dimensions, weight, materials and cleaning are added in `lib/store.ts`
- [ ] Photos match the real product. All scenes except the main cut-out are AI-generated: compare them, including how the drum fits, with a real unit
- [ ] A professional has checked Moroccan requirements: consumer protection and distance selling (law 31-08) and personal data, including any CNDP declaration (law 09-08)
- [ ] You have decided how long to keep customer data

## Technical
- [ ] Migration applied and public sign-ups turned off
- [ ] Administrator can sign in, with a unique password
- [ ] Two-factor login is on for GitHub, Vercel and Supabase
- [ ] `NEXT_PUBLIC_DEMO` is `false` and `SITE_URL` is the final https address
- [ ] Notification retry job is running
- [ ] Backups: Supabase Pro, or a regular CSV export

## On the live site
- [ ] Place a real order from a phone on mobile data
- [ ] The Telegram message arrives and both buttons work
- [ ] The order appears in `/admin`; change its status, then cancel it
- [ ] `/robots.txt` allows indexing; submit `/sitemap.xml` in Google Search Console
- [ ] Share the link on WhatsApp and check the preview
