"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ArrowRight, ArrowUpRight, Check, Receipt, ChefHat, Package, Table2, Users, BarChart3, Monitor, Smartphone, Tv, Tablet, Globe, CalendarDays, Tags, Wallet, RotateCcw, Printer, WifiOff, ShieldCheck, LifeBuoy } from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { ScrollProgressBar, ScrollReveal, SpotlightCard } from "@/components/marketing/ScrollMotion";
import { MODULE_META, PlanModuleId } from "@/lib/planFeatures";
import type { BrandOutlet } from "@/types/pos";

const DETAILS = [
  {
    id: "billing", icon: Receipt, label: "01 / COUNTER & BILLING", title: "A smoother shift starts at the counter.",
    description: "Give your cashier a workspace built around the way restaurants serve. Create a bill, send the kitchen ticket, add another dish and record settlement from the same order.",
    points: ["Dine-in, takeaway and counter-recorded delivery bills", "Running bills, table merges and split payment records", "GST calculation, receipts and customer details", "Refund records, cash reconciliation and day closing"],
    image: "restaurant-suite", alt: "Illustrative restaurant POS terminal, printer, kitchen display and waiter device", caption: "From order entry to the closing Z-report", sub: "Counter POS · Billing · Customer records",
  },
  {
    id: "service", icon: ChefHat, label: "02 / KITCHEN & FLOOR", title: "Keep the next table and the next ticket in view.",
    description: "Bring table service, kitchen preparation and counter pickup into a connected restaurant workflow. Give each team a focused screen for the work in front of them.",
    points: ["Table layouts, running orders and waiter ordering", "Kitchen display with station filters and preparation status", "Ready-order tokens on a dedicated display", "Self-order kiosk for orders placed inside your restaurant"],
    image: "kitchen-service", alt: "Illustrative kitchen display and waiter device at a restaurant service pass", caption: "One order, shared across the service team", sub: "Waiter app · Kitchen display · Token TV",
  },
  {
    id: "management", icon: Package, label: "03 / STOCK & MANAGEMENT", title: "Know what went into service. See what came out.",
    description: "Keep ingredients, purchases and recipes together, then review the sales recorded during the shift. Your back office gives the everyday details a place to stay organised.",
    points: ["Ingredient records, recipes and stock deductions", "Vendors, purchase orders and received stock", "Wastage records and stock movement", "Sales, payment methods, GST and closing reports"],
    image: "inventory-management", alt: "Illustrative inventory dashboard beside ingredients and a kitchen scale", caption: "A clearer picture behind every dish", sub: "Inventory · Purchasing · Owner reports",
  },
];

const CAPABILITIES = [
  { icon: Receipt, title: "Menu management", text: "Maintain dishes, categories, prices, availability, item variants and add-ons from the restaurant back office." },
  { icon: Receipt, title: "POS billing", text: "Create and update bills, calculate GST and record cash, card or UPI payments received at the restaurant." },
  { icon: Table2, title: "Tables & running bills", text: "Maintain tables, follow occupancy, add dishes to open bills and merge table bills when needed." },
  { icon: Smartphone, title: "Waiter app", text: "Take table orders on a waiter device and send dishes into the restaurant kitchen workflow." },
  { icon: ChefHat, title: "Kitchen display", text: "Follow incoming tickets, filter kitchen stations and update preparation and ready statuses." },
  { icon: Tv, title: "Token display", text: "Show preparing and ready counter tokens on a screen where guests can follow their pickup." },
  { icon: Tablet, title: "Self-order kiosk", text: "Let guests place orders on an in-restaurant kiosk, with tokens and counter settlement." },
  { icon: Package, title: "Ingredients & recipes", text: "Maintain ingredient quantities, link recipes to dishes and follow stock deductions and wastage." },
  { icon: Wallet, title: "Purchasing & vendors", text: "Keep supplier details, create purchase records and receive ingredients into restaurant stock." },
  { icon: Users, title: "Staff & permissions", text: "Manage the staff directory and assign access to the restaurant screens each role needs." },
  { icon: CalendarDays, title: "Reservation records", text: "Record bookings in the back office and check table availability and overlapping reservations." },
  { icon: Users, title: "Customer directory", text: "Keep customer details entered through the POS, together with visits, spending and bill history." },
  { icon: Tags, title: "POS coupons", text: "Maintain percentage or flat discounts and apply eligible coupons to restaurant POS bills." },
  { icon: BarChart3, title: "Sales & GST reports", text: "Review recorded sales, payment methods and GST totals from the owner dashboard." },
  { icon: RotateCcw, title: "Refunds & day closing", text: "Record refunds, reconcile payment totals and retain closing records with the Z-report." },
  { icon: Printer, title: "Receipts & counter hardware", text: "Print through the browser or a configured Windows counter. USB printer capabilities depend on the model and setup." },
  { icon: WifiOff, title: "Offline counter operation", text: "A configured Windows local counter supports devices on restaurant Wi-Fi during an internet outage, with later reconciliation." },
  { icon: Globe, title: "Restaurant website", text: "Publish your menu, restaurant story and contact information using one of four visual themes." },
  { icon: Monitor, title: "Multi-outlet & owner views", text: "Give each restaurant its own workspace, switch between assigned outlets and review reports. Mobile owner access is available on eligible plans." },
  { icon: ShieldCheck, title: "Restaurant access controls", text: "Keep restaurant records scoped to the outlet and manage team access through staff roles and account controls." },
  { icon: LifeBuoy, title: "Support desk", text: "Raise support tickets from your account and follow responses from the platform team." },
];

const PLAN_ROWS: { label: string; module?: PlanModuleId }[] = [
  { label: "POS billing & owner workspace", module: "pos" },
  { label: "Customer directory & bill history" },
  { label: "Staff access & closing reports", module: "owner" },
  { label: "Kitchen display", module: "kds" },
  { label: "Waiter app", module: "captain" },
  { label: "Token display", module: "token" },
  { label: "Inventory & purchasing", module: "inventory" },
  { label: "POS coupons", module: "coupons" },
  { label: "Restaurant website & four themes", module: "storefront" },
  { label: "Self-order kiosk", module: "kiosk" },
  { label: "Owner mobile", module: "owner_mobile" },
  { label: "Custom website domain", module: "custom_domain" },
];
const PLANS: BrandOutlet["plan"][] = ["Core POS", "Growth Suite", "Enterprise"];

export default function FeaturesPage() {
  const [query, setQuery] = useState("");
  const results = CAPABILITIES.filter(({title,text}) =>
    (title + " " + text).toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <div className="showcase feature-page overflow-x-clip min-h-screen bg-[#F8FCF5] text-[#16212E]">
      <ScrollProgressBar />
      <MarketingHeader />
      <main>
        <section className="relative overflow-hidden border-b border-emerald-300/20 bg-gradient-to-br from-[#071D12] via-[#103A24] to-[#16452B] px-5 py-16 text-white sm:px-8 sm:py-24">
          <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <ScrollReveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#8CF29E]">Rakvih  /  Product tour</p>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-7xl">From first order <span className="block font-serif font-normal italic text-[#bffa94]">to closing time.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-emerald-100/75">From your first kitchen ticket to the closing report, give your team a connected workspace for billing, service, stock and management.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="#all-features" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#8CF29E] to-[#50CB67] px-6 py-3.5 text-sm font-extrabold text-[#082514] shadow-brand">Explore all features <ArrowRight className="h-4 w-4" /></Link>
                <Link href="#compare-plans" className="rounded-full border border-emerald-200/30 bg-white/5 px-6 py-3.5 text-sm font-bold transition hover:bg-white/10">Compare plans</Link>
              </div>
              <p className="mt-6 text-xs leading-6 text-emerald-100/60">Choose the modules included in your plan or available as add-ons.</p>
            </ScrollReveal>
            <ScrollReveal direction="scale">
              <figure className="suite-shot overflow-hidden rounded-[28px] border border-emerald-200/25 bg-[#EAF2E6] p-2.5 shadow-2xl">
                <img src="/images/features/restaurant-suite.webp" alt="Illustrative restaurant software suite with POS, kitchen display, waiter device and receipt printer" width={1280} height={853} className="aspect-[3/2] w-full rounded-[20px] object-cover" fetchPriority="high" />
                <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-[10px] font-bold text-[#31523B]"><span>One restaurant. Connected workspaces.</span><span>Illustrative product visual</span></figcaption>
              </figure>
            </ScrollReveal>
          </div>
        </section>
        <nav aria-label="Feature sections" className="border-b border-[#DCEACF] bg-white px-5 py-5 sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 sm:gap-3">
            {[["Billing & counter", "billing"], ["Kitchen & floor", "service"], ["Stock & management", "management"], ["All features", "all-features"], ["Compare plans", "compare-plans"]].map(([label, id]) => <Link key={id} href={`#${id}`} className="rounded-full border border-[#DCEACF] bg-[#F6FAF1] px-4 py-2 text-xs font-bold text-[#247634] transition hover:border-[#8BCB8A] hover:bg-[#EAF5DF]">{label}</Link>)}
          </div>
        </nav>
        {DETAILS.map(({ id, icon: Icon, label, title, description, points, image, alt, caption, sub }, index) => (
          <section key={id} id={id} className={`scroll-mt-28 border-b border-[#E0ECD7] px-5 py-16 sm:px-8 sm:py-24 ${index % 2 ? "bg-[#EEF6E7]" : "bg-[#FBFDF9]"}`}>
            <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <ScrollReveal direction={index % 2 ? "left" : "right"} className={index % 2 ? "lg:order-2" : ""}>
                <p className="inline-flex items-center gap-2 text-[11px] font-extrabold tracking-widest text-[#247634]"><Icon className="h-4 w-4" />{label}</p>
                <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#0B2317] sm:text-5xl">{title}</h2>
                <p className="mt-5 text-sm leading-8 text-slate-600">{description}</p>
                <ul className="mt-7 space-y-4">{points.map((point) => <li key={point} className="flex items-start gap-3 text-sm font-semibold text-[#284C34]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E9240]" />{point}</li>)}</ul>
                <Link href="#compare-plans" className="mt-8 inline-flex items-center gap-2 text-sm font-extrabold text-[#247634] hover:underline">Find your plan<ArrowUpRight className="h-4 w-4" /></Link>
              </ScrollReveal>
              <ScrollReveal direction="scale" className={index % 2 ? "lg:order-1" : ""}>
                <figure className="chapter-shot group overflow-hidden rounded-[28px] border border-[#DCEACF] bg-white p-2.5 shadow-elevated">
                  <div className="overflow-hidden rounded-[20px]"><img src={`/images/features/${image}.webp`} alt={alt} width={1280} height={853} loading="lazy" className="aspect-[3/2] w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.035]" /></div>
                  <figcaption className="p-5"><p className="text-base font-extrabold text-[#12341F]">{caption}</p><p className="mt-2 text-xs text-[#5A7461]">{sub}</p><p className="mt-3 text-[10px] text-slate-400">Illustrative product visual</p></figcaption>
                </figure>
              </ScrollReveal>
            </div>
          </section>
        ))}
        <section id="all-features" className="scroll-mt-28 px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <ScrollReveal><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634]">The complete toolkit</p><h2 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-[#0B2317] sm:text-5xl">Explore all {CAPABILITIES.length} features.</h2><p className="mt-5 max-w-2xl leading-8 text-slate-600">Search by task or tool, then compare plans to check what’s included.</p></ScrollReveal>
            <label className="mt-8 flex max-w-xl items-center gap-3 rounded-full border border-green-900/20 bg-white px-6 py-4 shadow-soft focus-within:ring-2 focus-within:ring-green-600">
              <Search size={20} />
              <input type="search" aria-label="Search features" value={query} onChange={e => setQuery(e.target.value)}
                className="min-w-0 flex-1 outline-none" placeholder="Search billing, stock, menus…" />
              <span aria-live="polite" className="text-xs font-bold">{results.length} found</span>
            </label>
            {!results.length && <p className="mt-6">Try a different keyword or clear your search.</p>}
            <div className="toolkit mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {results.map(({ icon: Icon, title, text }, index) => <ScrollReveal key={title} delay={(index % 3) * 45} className="h-full"><SpotlightCard className="group h-full rounded-2xl border border-[#DCEACF] bg-white p-6 shadow-soft transition duration-300 hover:border-[#8BCB8A] hover:shadow-elevated"><span className="inline-flex rounded-xl bg-[#EAF5DF] p-3 text-[#247634]"><Icon className="h-5 w-5 transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5" /></span><h3 className="mt-5 text-base font-extrabold text-[#173E27]">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-600">{text}</p></SpotlightCard></ScrollReveal>)}
            </div>
          </div>
        </section>
        <section id="compare-plans" className="scroll-mt-28 border-t border-[#DCEACF] bg-[#EEF6E7] px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <ScrollReveal><div className="flex flex-wrap items-end justify-between gap-6"><div className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634]">Find your fit</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2317] sm:text-5xl">Compare software plans.</h2><p className="mt-5 leading-8 text-slate-600">Start with the counter essentials or choose a wider suite for your restaurant. Here’s how the main modules fit together.</p></div><Link href="/pricing" className="inline-flex items-center gap-2 rounded-full bg-[#247634] px-6 py-3 text-sm font-extrabold text-white shadow-brand transition hover:bg-[#1D5E2B]">View plans & pricing <ArrowUpRight className="h-4 w-4" /></Link></div></ScrollReveal>
            <p className="mt-6 text-xs font-semibold text-[#247634] sm:hidden">Swipe the table to compare all three plans →</p>
            <div className="relative mt-5 overflow-x-auto rounded-3xl border border-[#D5E5C9] bg-white shadow-elevated sm:mt-10" tabIndex={0} role="region" aria-label="Scrollable software plan comparison">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <caption className="sr-only">Restaurant software plan module comparison</caption>
                <thead className="bg-[#103A24] text-white"><tr><th scope="col" className="p-6 font-bold">Restaurant tools</th>{PLANS.map((plan) => <th scope="col" key={plan} className={`px-5 py-6 text-center font-extrabold ${plan === "Growth Suite" ? "bg-[#1B5030] text-[#A3F4AC]" : ""}`}>{plan}</th>)}</tr></thead>
                <tbody>{PLAN_ROWS.map(({ label, module }, index) => <tr key={label} className={`border-t border-[#E6EFDF] ${index % 2 ? "bg-[#FAFCF7]" : ""}`}><th scope="row" className="px-6 py-4 font-semibold text-[#24462F]">{label}</th>{PLANS.map((plan) => {
                  const meta = module ? MODULE_META[module] : undefined;
                  const included = !meta || meta.includedPlans.includes(plan);
                  return <td key={plan} className="px-5 py-4 text-center text-xs">{included ? <span className="inline-flex items-center gap-1.5 font-bold text-[#247634]"><Check className="h-3.5 w-3.5" />Included</span> : meta?.requiredAddon ? <span className="font-semibold text-[#8A6526]">Add-on</span> : <span className="text-slate-400"><span aria-hidden="true">—</span><span className="sr-only">Not included</span></span>}</td>;
                })}</tr>)}</tbody>
              </table>
            </div>
            <p className="mt-5 text-xs leading-6 text-slate-600">Add-ons are optional and billed separately. Offline networking, printers and custom domains require configuration. The pricing page shows billing options and available add-ons.</p>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#103A24] p-7 text-white sm:p-9"><div><h3 className="text-xl font-extrabold sm:text-2xl">Let’s find the right setup for your restaurant.</h3><p className="mt-3 text-sm leading-7 text-emerald-100/70">Tell us about your counter, kitchen and team. We’ll help you choose a plan.</p></div><Link href="/contact" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#8CF29E] px-6 py-3.5 text-sm font-extrabold text-[#082514]">Contact Rakvih <ArrowRight className="h-4 w-4" /></Link></div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
