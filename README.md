# DinePulse — Restaurant POS & Management Platform

A full-featured, Petpooja-style Restaurant POS & SaaS management platform built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Manrope** typography. Ready for **Supabase (PostgreSQL + RLS + Realtime)**.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Direct Application Routes (All 12 Portals)

Each portal is completely isolated and production-styled without cross-portal clutter. Access any portal directly via its URL:

### A. Public Website & SaaS Company
- `/` — Public Marketing Home
- `/features` — Platform Features
- `/pricing` — Plans & Add-On Modules
- `/contact` — Demo Booking & Contact
- `/login` — Partner Workspace Login
- `/support` — Support & Help Center (Knowledge Base, Videos, Ticket Desk)

### B. Super Admin Console (`/super-admin/*` with dedicated sidebar)
- `/super-admin` — Platform Revenue & Overview
- `/super-admin/outlets` — Brands & Outlets Management
- `/super-admin/subscriptions` — Subscriptions, Plans & Add-Ons
- `/super-admin/sales` — Website Demo Leads & Onboarding Checklists
- `/super-admin/tickets` — Support Ticket Queue
- `/super-admin/settings` — Platform Tax & Billing Policy
- `/super-admin/audit-logs` — Platform Audit Logs

### C. Restaurant Back Office (`/owner/*` with dedicated sidebar)
- `/owner` — Multi-Outlet Dashboard
- `/owner/menu` — Master Menu & Channel Pricing (Dine-in / Swiggy / Zomato)
- `/owner/tables` — Floor Plan, Tables & ESC/POS Printers
- `/owner/inventory` — Raw Material Stock, Vendors & Wastage Log
- `/owner/staff` — Staff Directory & Role Permissions
- `/owner/coupons` — Discounts & Promo Codes
- `/owner/reports` — Sales & GST Register (CSV Export)
- `/owner/customers` — Guest CRM & Loyalty Tiers
- `/owner/settings` — Outlet GSTIN/FSSAI, Aggregators & Subscription
- `/owner-mobile` — Owner Mobile App (PWA)

### D. Daily Operations & Customer Ordering
- `/pos` — Cashier POS Billing Terminal (GST, KOT, Split/Merge, Offline Mode, Thermal Bill)
- `/captain` — Waiter Captain App (Floor Map, Table Orders, Waiter Calls, UPI Collect)
- `/kds` — Kitchen Display System (Station Filters, Live Timers, Bump Orders)
- `/token-display` — Token Status TV Board & Swiggy/Zomato Rider OTP Check-In
- `/qr-order` — Dine-In QR Scan-and-Order Web App
- `/storefront` — Direct Zero-Commission Online Ordering Storefront
- `/kiosk` — Self-Order QSR Touchscreen Kiosk

---

## Connecting Supabase

1. Open your **Supabase Dashboard → SQL Editor**.
2. Paste and run `supabase/schema.sql` (creates all 17 multi-tenant tables, indexes, RLS policies, and Realtime publications).
3. Optionally paste and run `supabase/seed.sql` to populate initial sample restaurant data.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Typed queries are ready in `src/lib/supabase/queries.ts` and `src/lib/supabase/client.ts`.
