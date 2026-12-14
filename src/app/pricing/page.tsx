"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { ScrollProgressBar } from "@/components/marketing/ScrollMotion";

const PLANS = [
  {
    name: "Core POS",
    tagline: "Essential billing & kitchen operations for single outlets",
    annualPrice: 10000,
    monthlyPrice: 1099,
    popular: false,
    features: [
      "Fast GST POS Billing (Offline + Cloud)",
      "Dine-in, Takeaway & Delivery Orders",
      "Print receipts through your browser",
      "Owner Admin Portal & Day-End Reports",
      "Role-Based Staff Permissions",
      "Support ticket desk",
    ],
  },
  {
    name: "Growth Suite",
    tagline: "Complete multi-portal suite for high-volume restaurants",
    annualPrice: 18000,
    monthlyPrice: 1899,
    popular: true,
    features: [
      "Everything in Core POS",
      "Kitchen Display System (KDS) + Token TV",
      "Captain Waiter App & QR Scan-and-Order",
      "Inventory, Vendor Details & Wastage Logs",
      "Direct Online Storefront + Loyalty CRM",
      "Four restaurant website designs",
    ],
  },
  {
    name: "Enterprise Chain",
    tagline: "Multi-outlet command center for growing restaurant brands",
    annualPrice: 28000,
    monthlyPrice: 2999,
    popular: false,
    features: [
      "Everything in Growth Suite",
      "Switch between assigned outlets",
      "Self-Order Kiosk Mode Included",
      "Owner Mobile Dashboard",
      "Outlet onboarding checklist",
      "Custom storefront domain setup",
    ],
  },
];

const ADDONS = [
  { name: "Kitchen Display System (KDS)", price: "₹3,000 / yr", desc: "Station-wise digital KOT screen with prep timers" },
  { name: "Captain Waiter App", price: "₹2,500 / yr", desc: "Unlimited waiter devices for tableside ordering" },
  { name: "QR Scan-and-Order Menu", price: "₹3,500 / yr", desc: "Contactless dine-in ordering, waiter call & UPI pay" },
  { name: "Direct Online Storefront", price: "₹4,500 / yr", desc: "Branded zero-commission delivery & pickup website" },
  { name: "Self-Order Kiosk License", price: "₹5,000 / yr", desc: "Touchscreen QSR ordering & automatic token issue" },
  { name: "Aggregator Integration", price: "Unavailable", desc: "Swiggy and Zomato sync are not available yet" },
];

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"annual" | "monthly">("annual");

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFEF7] overflow-x-clip">
      <ScrollProgressBar />
      <MarketingHeader />

      {/* Signature Deep-Emerald Pricing Hero */}
      <section
        style={{
          background:
            "radial-gradient(circle at 80% 20%, rgba(57,169,75,0.24) 0%, transparent 45%), linear-gradient(135deg, #071D12 0%, #0E3320 52%, #13442A 100%)",
        }}
        className="relative overflow-hidden text-white pt-16 pb-28 border-b border-emerald-400/20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-10 w-[400px] h-[400px] rounded-full bg-[#39A94B]/20 blur-3xl animate-aurora"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 w-[340px] h-[340px] rounded-full bg-[#F5B025]/10 blur-3xl animate-aurora-slow"
        />

        <div className="relative max-w-3xl mx-auto px-4 text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] border border-emerald-300/25 text-[#8CF29E] text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" /> Transparent Indian Pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight animate-fade-up text-white">
            Simple per-outlet plans.{" "}
            <span className="bg-gradient-to-r from-[#8CF29E] to-[#F8C146] bg-clip-text text-transparent">
              Zero hidden fees.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-emerald-100/80 max-w-xl mx-auto animate-fade-up-1">
            Start with Core POS and activate KDS, Captain App, QR Ordering, or Direct Storefront anytime.
          </p>

          <div className="pt-2 inline-flex items-center p-1.5 rounded-full bg-white/[0.08] border border-emerald-300/25 backdrop-blur-md">
            <button
              onClick={() => setBillingCycle("annual")}
              className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition ${
                billingCycle === "annual"
                  ? "bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] shadow-brand"
                  : "text-emerald-100/80 hover:text-white"
              }`}
            >
              Annual Billing <span className="ml-1 opacity-90">Save 22%</span>
            </button>
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition ${
                billingCycle === "monthly"
                  ? "bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] shadow-brand"
                  : "text-emerald-100/80 hover:text-white"
              }`}
            >
              Monthly Billing
            </button>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-12 pb-20 space-y-16 relative z-10">
        {/* Plans Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              style={
                plan.popular
                  ? {
                      background:
                        "linear-gradient(155deg, #F0FAE2 0%, #FFFFFF 55%, #EBF9ED 100%)",
                    }
                  : undefined
              }
              className={`rounded-3xl p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 ${
                plan.popular
                  ? "text-ink-950 shadow-elevated ring-2 ring-[#38AA4C] relative"
                  : "bg-white text-ink-950 border border-[#E2EFD8] shadow-soft hover:shadow-elevated"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] text-ink-950 text-[11px] font-extrabold uppercase tracking-wider shadow-soft">
                  Most Popular
                </span>
              )}
              <div>
                <h2 className="text-xl font-extrabold">{plan.name}</h2>
                <p className="text-xs mt-1 text-slate-500">{plan.tagline}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-ink-950">
                    ₹{(billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice).toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    /{billingCycle === "annual" ? "outlet / year" : "outlet / month"} + GST
                  </span>
                </div>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2E9240]" />
                      <span className="text-slate-700">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={`/contact?plan=${encodeURIComponent(plan.name.replace(" Chain",""))}&cycle=${billingCycle}`}
                className={`mt-8 w-full py-3.5 rounded-full text-center text-sm font-extrabold transition block ${
                  plan.popular
                    ? "btn-shimmer bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:from-[#2F9A42] hover:to-[#1F7732] text-white shadow-brand"
                    : "bg-[#EFF8E2] hover:bg-[#38AA4C] text-[#1F6F31] hover:text-white"
                }`}
              >
                Book Free Trial
              </Link>
            </div>
          ))}
        </div>

        {/* Optional Add-ons */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2EFD8] shadow-soft space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-ink-950">Optional Add-On Modules</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Add specialized modules to Core POS per outlet as your restaurant scales.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ADDONS.map((a) => (
              <div
                key={a.name}
                className="p-4 rounded-2xl bg-[#F6FBF0] border border-[#E2EFD8] hover:border-[#B8DF98] hover:-translate-y-0.5 transition space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-ink-950">{a.name}</h3>
                  <span className="text-xs font-extrabold text-[#2E9240] whitespace-nowrap">{a.price}</span>
                </div>
                <p className="text-xs text-slate-600">{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
