# Admin release checks · 16 December 2026

**Local tests and hosted database preflight passed. Application deployment still needs verification.** The Vercel login page returned HTTP 200. The browser tests below used a production build and a simulated Supabase provider. They did not sign into the deployed panels. No real invitations, payments, account changes or writes to the hosted database were made.

## Hosted migration follow-up

The configured Supabase project now returns HTTP 200 for orders.sync_revision, all 12 table checks and the menu photo bucket. Supabase lists activate_paid_restaurant, save_outlet_branding, change_outlet_access, adjust_ingredient and delegated in the API schema. These were read-only checks. No functions were executed or live role permissions tested. No repeat migration is needed on this project based on these results.

## Release order for a new environment

1. Confirm the Vercel project and Supabase project match. Check the backup and rehearse the migration on staging before changing production. Confirm that the intended primary administrator is active, with a null admin_title and an empty admin_permissions array. The migration converts previous super admins with a title or assigned modules into restricted sub-admins. Review those accounts first. Resolve duplicate coupon codes within each outlet before applying the unique index.
2. For an existing database, check the applied migrations. The configured project already exposes the CMS, enquiry and menu columns. Ensure the restaurant operations, menu, CMS, enquiry and owner workspace migrations are installed. For a new database start with supabase/schema.sql and apply the CMS and enquiry extensions. Never run the development seed against production.
3. In a maintenance window, apply [20261218_admin_readiness.sql](../supabase/migrations/20261218_admin_readiness.sql) with database administration access. This transaction adds order revisions, delegated access policies, atomic paid activation, branding, access changes, stock adjustments and POS coupon redemption. Adding revisions to existing orders can lock the table. The new app and database changes must be released together. If a rollout fails, keep writes paused and use the tested restore plan with the matching app version.
4. Run `node --env-file=.env.local tests/check-deployment.mjs` with the target environment. This read-only test passed 12 table checks, including the order relationships, and the public menu photo bucket. The separate orders.sync_revision check returned HTTP 400 before migration. Confirm it returns 200 or 206 afterwards.
5. Deploy the complete checkout to Vercel, including new routes and tests. The production fallback is https://rakvih-saas-restaurant.vercel.app. If SITE_URL is set, use that origin without /login or a trailing slash. Use a separate SITE_URL for staging. In Supabase Auth set the production site URL and allow https://rakvih-saas-restaurant.vercel.app/set-password as a redirect. Test email delivery and two-step sign-in. The site URL used by the app is separate from Supabase Auth configuration.
6. In the deployed admin console open System health. Check table reads, link origin and the photo bucket. Test one real invitation with a designated test account. Verify two unrelated restaurants cannot see each other’s records. Check a read-only or limited sub-admin, staff revocation, storage uploads, simultaneous order changes, a printed receipt and backup restoration before onboarding paying restaurants. Confirm live performance at expected order volume. Razorpay configuration is outside this release.

## Automated checks

- npm test passed TypeScript and local PostgreSQL tests. Coverage includes role isolation, MFA, expiry, duplicate paid activation rollback, coupons, inventory, staff access, payments, refunds and day closing.
- npm run test:browser passed the production build, page checks, a support-only login with blocked access to other admin functions, sales approval, suspension and restoration, subscriptions, manual renewals, CMS save, account access, announcements, ticket replies, audit filters, reports, menu editing, contact submission and offline POS retry.
- Every route below rendered with the expected path and a heading and without an uncaught page error or failing HTTP response during initial load. This is a navigation check, not a test of every possible action. Browser fixtures do not exercise hosted row-level security.

## SaaS admin · 14 pages

- `/super-admin/announcements` passed
- `/super-admin/audit-logs` passed
- `/super-admin/enquiries` passed
- `/super-admin/integrations` passed
- `/super-admin/invoices` passed
- `/super-admin/outlets` passed
- `/super-admin` passed
- `/super-admin/reports` passed
- `/super-admin/sales` passed
- `/super-admin/settings` passed
- `/super-admin/sub-admins` passed
- `/super-admin/subscriptions` passed
- `/super-admin/themes` passed
- `/super-admin/tickets` passed

## Restaurant owner · 17 pages

- `/owner/coupons` passed
- `/owner/customers` passed
- `/owner/inventory` passed
- `/owner/menu/add` passed
- `/owner/menu/list` passed
- `/owner/menu` passed
- `/owner/menu/stock` passed
- `/owner/menu/subcategories` passed
- `/owner/operations` passed
- `/owner/orders` passed
- `/owner` passed
- `/owner/plan` passed
- `/owner/reports` passed
- `/owner/settings` passed
- `/owner/staff` passed
- `/owner/support` passed
- `/owner/tables` passed

## Behavior to confirm with the restaurant

- Net sales group refunds by the original bill date. Day closing uses the date the refund was recorded. Recording an issued refund does not return money through a provider.
- Wastage deducts stock from a chosen ingredient and uses its unit cost. Flat coupons apply to a new POS bill before it is sent. A zero order minimum stays zero.
- Account and two-step sign-in controls are under Website & Settings for full administrators. Delegated module access is configured on the Sub-Admins page. Delegates with Sales or Outlets can generate owner setup links, so assign these modules only to trusted onboarding staff.
- Refreshes use bill revisions to avoid downloading all line items again. Full history views still retrieve the initial history in batches. Load-test the largest expected outlet.
