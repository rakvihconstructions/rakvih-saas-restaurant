"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Store, Building2, Network } from "lucide-react";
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
      "Captain Waiter App & Table Service",
      "Inventory, Vendor Details & Wastage Logs",
      "POS Customer Directory & Bill History",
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
      "Restaurant website domain setup",
    ],
  },
];

const ADDONS = [
  { name: "Kitchen Display System (KDS)", price: "₹3,000 / yr", desc: "Station-wise digital KOT screen with prep timers" },
  { name: "Captain Waiter App", price: "₹2,500 / yr", desc: "Unlimited waiter devices for tableside ordering" },
  { name: "Restaurant Website", price: "₹4,500 / yr", desc: "Restaurant website with menu and contact details" },
  { name: "Self-Order Kiosk License", price: "₹5,000 / yr", desc: "Touchscreen QSR ordering & automatic token issue" },
];

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"annual" | "monthly">("annual");

  return (
    <div className="showcase price-page min-h-screen flex flex-col bg-[#FBFEF7] overflow-x-clip">
      <ScrollProgressBar />
      <MarketingHeader />

      <section className="price-hero relative overflow-hidden px-4 pb-32 pt-16 text-center">
        <div className="relative mx-auto max-w-4xl">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-green-800">Pricing per outlet</p>
          <h1 className="my-5 text-5xl font-extrabold tracking-tight sm:text-7xl">
            Plans for <em className="font-serif font-normal text-green-800">every scale.</em>
          </h1>
          <p>Choose the tools you need for one counter or an entire restaurant group.</p>
          <div className="mt-8 inline-flex rounded-full bg-[#0b3624] p-1.5 shadow-lg">
            <button
              aria-pressed={billingCycle === "annual"} onClick={() => setBillingCycle("annual")}
              className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition ${
                billingCycle === "annual"
                  ? "bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] shadow-brand"
                  : "text-emerald-100/80 hover:text-white"
              }`}
            >
              Annual billing
            </button>
            <button
              aria-pressed={billingCycle === "monthly"} onClick={() => setBillingCycle("monthly")}
              className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition ${
                billingCycle === "monthly"
                  ? "bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] shadow-brand"
                  : "text-emerald-100/80 hover:text-white"
              }`}
            >
              Monthly billing
            </button>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-12 pb-20 space-y-16 relative z-10">
        {/* Plans Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PLANS.map((plan,index) => {
            const Icon = [Store, Building2, Network][index];
            const savings = plan.monthlyPrice * 12 - plan.annualPrice;
            return (
              <div key={plan.name} className={`plan-card relative flex flex-col justify-between rounded-[2rem] p-7 ${plan.popular ? "growth" : ""}`}>
                {plan.popular && (
                  <span className="absolute whitespace-nowrap -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] text-ink-950 text-[11px] font-extrabold uppercase tracking-wider shadow-soft">
                    Most Popular
                  </span>
                )}
                <div>
                  <Icon className="mb-5 rounded-2xl bg-[#bffa94] p-3 text-[#103821]" size={50}/>
                  <h2 className="text-2xl font-extrabold">{plan.name}</h2>
                  <p className="text-xs mt-1 text-slate-500">{plan.tagline}</p>
                  <div key={billingCycle} className="status mt-6 flex flex-wrap items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-ink-950">
                      ₹{(billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice).toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      /{billingCycle === "annual" ? "outlet / year" : "outlet / month"} + GST
                    </span>
                  </div>

                  <p className="mt-3 border-b border-current/20 pb-6 text-xs font-semibold">
                    {billingCycle === "annual" ? "Save" : "Switch to annual to save"} ₹{savings.toLocaleString("en-IN")} per year
                  </p>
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
                  Contact sales
                </Link>
              </div>
            );
          })}
        </div>

        {/* Optional Add-ons */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2EFD8] shadow-soft space-y-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-950">Customise Core POS</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Add specialized modules to Core POS per outlet as your restaurant scales.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
            {ADDONS.map((a) => (
              <div
                key={a.name}
                className="addon p-6 rounded-2xl bg-[#F6FBF0] border border-[#E2EFD8] hover:border-[#B8DF98] hover:-translate-y-0.5 transition space-y-1"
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
