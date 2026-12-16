# Rakvih restaurant POS and storefronts

The Next.js application uses Supabase Auth, PostgreSQL row-level security and Realtime. Restaurant employees use individual accounts. Guests use the storefront API. The service-role key belongs only on the server.

## Admin release

See [the release checks and migration order](docs/admin-production-review.md). The base schema alone does not install the admin extensions.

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

Use the demo form on the home page for restaurant onboarding. The separate contact form submits general enquiries. Review requests under /super-admin/sales. After verifying receipt, select a plan and enter a unique payment reference. Paid activation creates the outlet and subscription together. Share setup links only with the verified owner. A second branch can be assigned to the same owner through outlet creation. Switching outlets changes the active outlet across that owner's sessions.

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

## Restaurant operations update

The owner sidebar now includes Operations. Cashiers and store managers can open the payment form from POS. The payment form records two payment methods against an existing unpaid bill, with a server check that the amounts equal its total. Save new POS bills through KOT before splitting. Refunds are records of money already returned through cash or the payment provider. They do not initiate a transfer. Refund references are unique within a restaurant and retries do not duplicate entries.

Owner operations include dated cash reconciliation, supplier records, purchase drafts and stock receipt, and base recipes. Purchase receipts safely retry using the same reference and details. A saved closing records the ledger as it stood at closing. Later transactions remain in the ledger. Count sales cash after cash refunds, excluding opening float and unrelated cash transfers. Legacy paid bills are backfilled using their original creation timestamp. Legacy split bills without a breakdown block that day's closing until reconciled. Refund recording preserves the original bill, and reports provide a link to its separate ledger.

Recipe quantities use each ingredient's stock unit. A configured recipe deducts stock atomically with the order. Insufficient stock rejects the order. Cancelling an unpaid order returns its original deductions. Recipe changes affect subsequent orders. Variants and add-ons currently use the base recipe, so review recipes before accepting orders. Reservations allocate one suitable table for two hours. Old bookings with unrecognized date labels must be reviewed and rescheduled or cancelled before availability can be trusted.

If the previous schema has already been applied, the new operational SQL is in `supabase/migrations/20261215_restaurant_operations.sql`. Rehearse it in staging and apply it with the matching application release. The full schema also includes it. These changes have not been applied automatically to the hosted project. The earlier staff synchronization, table safeguards and KDS fix are part of the previous full schema update.

Operations, menu option editing, coupon expiry and redemption limits, staff account linking, and report filtering have been added locally. Real email delivery, provider transfers, printing hardware, and offline communication between separate devices still need their deployment-specific setup. An installed local service on a designated counter computer is needed for coordinated operation across devices during an internet outage.

### Windows counter and USB receipts

The local-counter folder now contains a standalone counter service, its browser interface and a PowerShell setup script for the chosen Windows PC plus Wi-Fi tablet arrangement. See local-counter/README.md for installation and its current boundaries. The local service supports independent startup without internet, local staff authentication, new table orders, kitchen progress, settlement and stored receipts. Windows USB receipt printing uses an installed printer queue. Cloud Owner Operations can export a catalog, import completed local sales, and produce a receipt report to acknowledge on the counter. This sync is operator initiated. It does not merge existing open cloud bills or offer every cloud feature offline. Original local sale times remain in the local receipts, while cloud accounting records synchronization time.

Verification now includes the cloud browser flow for a local sale import, local counter API and Chrome tests, and local database persistence across restart. It does not include installation on Windows, tablet certificate trust, the Windows print spooler, paper cutting, cash drawer hardware or physical kitchen printer routing. The exact printer model remains unknown beyond USB. Live email delivery, provider refunds and automatic marketing delivery remain dependent on configured providers.
