# Rakvih restaurant POS and storefronts

The Next.js application uses Supabase Auth, PostgreSQL row-level security and Realtime. Restaurant employees use individual accounts. Guests use the storefront API. The service-role key belongs only on the server.

## Local development

Use Node 24 and run `npm ci`. Copy `.env.example` to `.env.local` only if you have no existing local configuration. Use a separate development Supabase project. Set the URL, anon key, service-role key and `SITE_URL` to the exact browser origin without a trailing slash. Run the database setup below, then `npm run dev`.

Configure the Supabase Auth site URL, allow `/set-password` on the full site origin as a redirect, enable email delivery and allow authenticator enrollment. Keep public Supabase Auth registration off for an invitation-only deployment. The trial request form uses the server. Configure your HTTPS proxy to overwrite forwarded IP headers and limit request sizes.

## Database setup and upgrades

1. Before changing an existing project, take a restricted backup, verify a restore and rehearse the upgrade on a staging copy. Keep an application rollback and database restore plan together. Do not run the development seed in production.
2. Review access to all existing accounts and any custom SQL policies. Resolve restaurant ownership before enabling access. Existing rows with no outlet association must be assigned after verification. In particular, audit the old demo IDs and any rows previously assigned to a default restaurant. Remove demo data only after verifying it is safe to do so.
3. Run `supabase/schema.sql` as the database administrator. It runs as a transaction. It removes the old public table grants and **drops the legacy plaintext storefront password column**. Old customer accounts without password hashes require re-registration. History remains separate unless ownership is verified. Never use a phone number alone to transfer historical orders. Review prior credential exposure and protect backups containing old passwords.
4. Check existing outlet status and expiry. A trial needs `trial_ends_at`, an active subscription needs `subscription_ends_at`. Missing or elapsed dates block access. Set staff roles on existing `user_profiles.staff_role` records after checking assignments. Supported roles are Cashier, Captain, Head Chef, Store Manager, Kiosk and Display. Unassigned staff cannot operate terminals.
5. Confirm Realtime publication membership, the deployed application version and the API schema cache. Verify isolation using two unrelated restaurants and a guest in different browser profiles. Check staff deactivation, MFA recovery and subscription expiry. The platform super admin has privileged access across restaurants.
6. For an empty installation, set a temporary random `ADMIN_SETUP_TOKEN` of at least 32 characters in the server environment. Initialize the first administrator on `/login`, remove the token and restart. Enable two-step sign-in in settings. Keep admin recovery procedures private.

## Client onboarding

Choose a package on `/pricing` and submit `/contact`. By default the administrator reviews the request in `/super-admin/sales`. Set `AUTO_APPROVE_TRIALS=true` for automatic invitations. Failed automatic activations stay in the sales queue for follow-up. An approved trial starts with 30 days, four tables and a disabled sample dish. A second branch can be assigned to an existing owner through admin outlet creation. Switching outlets changes the active outlet across that owner's sessions.

After accepting the invitation, the owner sets a password, signs in and opens `/portal`. Configure invoice details, edit and enable dishes in `/owner/menu`, invite individual operators in `/owner/staff`, then test the POS, kitchen and display. Use dedicated Kiosk and Display accounts on public devices. Avoid owner sessions on unattended hardware.

Growth Suite, Enterprise and outlets with Online Storefront can publish from `/owner/settings`. Check the default photography, opening hours, contact fields and menu before publishing. New storefronts stay private until first publication. Existing sites without the new flag remain available. Public addresses use `/r/<slug>`. QR menus use `/table/<table-id>`. Treat QR links as shareable and replace legacy predictable IDs before issuing new table codes. Tracking uses a guest cookie or the customer's authenticated account.

Enterprise domain routing requires verified ownership, DNS, TLS and a server-side `VERIFIED_STOREFRONTS` mapping. Match the enterprise outlet's saved domain and slug. Use a separate host for the platform console.

## Payments and operations

Platform payment links use `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`. Configure each restaurant's own merchant account in `RESTAURANT_GATEWAYS`. Use separate webhook secrets. Subscribe each gateway to `payment_link.paid` on the HTTPS endpoint `/api/payments/webhook`. Validate test-mode payments, signature failures, duplicate deliveries and the amounts credited to both accounts before going live. A browser redirect alone never confirms payment.

Monthly and annual renewals use hosted links or a manually verified reference recorded by the platform administrator. These are one-time payments. Check the plan amount, the configured tax assumptions and negotiated add-ons before invoicing. Reconcile duplicate charges, refunds, chargebacks and mismatches manually. No automatic recurring mandate or refund integration is included.

The POS queues unsent orders on an already open terminal in local browser storage. It is unencrypted. Use trusted devices with disk encryption, sync before clearing site data and verify provisional receipts against confirmed orders. Cold offline startup is unsupported. Test real printers and paper sizes with the browser print dialog. Direct cash drawer control, aggregator order sync, WhatsApp billing, Tally export, newsletter delivery and automatic ingredient purchasing are outside the current integration set. Review marketing claims, company contact details, service terms, privacy notices and retention rules before launch.

## Verification

- `npm test` runs TypeScript and disposable PostgreSQL tests through PGlite. It does not touch a hosted database.
- `npm run test:browser` creates a separate production build without local env files and uses Chrome, local fixtures on ports 4667 and 4676, and Playwright. It requires Chrome and build-time font access or a local Next font mock. Set `SHOTS` to choose the screenshot directory. It never requests real email delivery or charges.
- `npm run build` builds for deployment using the configured environment. Run provider, physical device and multi-terminal acceptance tests in staging, then independently review authorization, backups, recovery, monitoring and load before onboarding paying customers.
