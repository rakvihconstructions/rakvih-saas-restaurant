"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Bike,
  CreditCard,
  Calculator,
  MessageSquare,
  Printer,
  Globe,
} from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { ScrollProgressBar, ScrollReveal } from "@/components/marketing/ScrollMotion";

type Category = "All" | "Aggregators" | "Payments" | "Accounting" | "Delivery" | "Marketing" | "Hardware";

const INTEGRATIONS: {
  name: string;
  category: Exclude<Category, "All">;
  description: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}[] = [
  {
    name: "Swiggy Direct Sync",
    category: "Aggregators",
    description: "Auto-accept Swiggy orders directly into POS & KDS with 1-click menu and stock sync.",
    badge: "Official Partner",
    icon: Bike,
    iconBg: "bg-[#FFDF8E]",
    iconColor: "text-[#B46900]",
  },
  {
    name: "Zomato Order & Menu Sync",
    category: "Aggregators",
    description: "Push live dish availability, item photos, and rider OTP verification straight from POS.",
    badge: "Official Partner",
    icon: Bike,
    iconBg: "bg-[#D9F8E5]",
    iconColor: "text-[#1E873C]",
  },
  {
    name: "ONDC Network",
    category: "Aggregators",
    description: "Sell across Paytm, Ola, and Magicpin buyer apps with lower commissions and unified billing.",
    badge: "Live",
    icon: Globe,
    iconBg: "bg-[#DFF1FE]",
    iconColor: "text-[#0B6BA8]",
  },
  {
    name: "Razorpay POS & Payment Links",
    category: "Payments",
    description: "Dynamic UPI QR on every thermal bill, tap-to-pay terminals, and auto-reconciled settlements.",
    badge: "Instant Settlement",
    icon: CreditCard,
    iconBg: "bg-[#E5DCFF]",
    iconColor: "text-[#5B3EE8]",
  },
  {
    name: "PhonePe & UPI Soundbox",
    category: "Payments",
    description: "Zero-MDR UPI QR generation at counter, tableside Captain app, and QR self-ordering.",
    badge: "Zero MDR",
    icon: CreditCard,
    iconBg: "bg-[#D9F8E5]",
    iconColor: "text-[#1E873C]",
  },
  {
    name: "TallyPrime Auto-Export",
    category: "Accounting",
    description: "Daily sales vouchers, CGST/SGST ledgers, and purchase invoices exported in Tally XML.",
    badge: "CA Approved",
    icon: Calculator,
    iconBg: "bg-[#FFDF8E]",
    iconColor: "text-[#B46900]",
  },
  {
    name: "Zoho Books Sync",
    category: "Accounting",
    description: "Automated outlet-wise revenue, vendor bills, and GSTR-1 ready tax summaries.",
    badge: "2-Way Sync",
    icon: Calculator,
    iconBg: "bg-[#DFF1FE]",
    iconColor: "text-[#0B6BA8]",
  },
  {
    name: "Shadowfax & Dunzo Hyperlocal",
    category: "Delivery",
    description: "Dispatch third-party riders automatically for orders placed on your direct D2C website.",
    badge: "Auto Dispatch",
    icon: Bike,
    iconBg: "bg-[#E5DCFF]",
    iconColor: "text-[#5B3EE8]",
  },
  {
    name: "WhatsApp Business Cloud API",
    category: "Marketing",
    description: "Send digital GST bills, live KDS order updates, loyalty points, and birthday offers.",
    badge: "High Open Rate",
    icon: MessageSquare,
    iconBg: "bg-[#D9F8E5]",
    iconColor: "text-[#1E873C]",
  },
  {
    name: "ESC/POS Thermal Printers (80mm)",
    category: "Hardware",
    description: "Plug-and-play LAN, USB, and Bluetooth printing for Billing, Tandoor, Bar, and Main Kitchen.",
    badge: "Plug & Play",
    icon: Printer,
    iconBg: "bg-[#FFDF8E]",
    iconColor: "text-[#B46900]",
  },
];

const CATEGORIES: Category[] = [
  "All",
  "Aggregators",
  "Payments",
  "Accounting",
  "Delivery",
  "Marketing",
  "Hardware",
];

export default function IntegrationsPage() {
  const [category, setCategory] = useState<Category>("All");
  const [search, setSearch] = useState("");

  const filtered = INTEGRATIONS.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8FCF5] text-[#16212E] flex flex-col overflow-x-clip">
      <ScrollProgressBar />
      <MarketingHeader />

      {/* Signature Deep-Emerald Hero */}
      <section
        style={{
          background:
            "radial-gradient(circle at 80% 25%, rgba(57,169,75,0.22) 0%, transparent 45%), linear-gradient(135deg, #071D12 0%, #0E3320 52%, #13442A 100%)",
        }}
        className="border-b border-emerald-400/20 py-16 sm:py-22 text-white relative overflow-hidden"
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] border border-emerald-300/25 text-xs font-extrabold text-[#8CF29E]">
            <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" />
            200+ Native Ecosystem Connectors
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Connect your entire{" "}
            <span className="bg-gradient-to-r from-[#8CF29E] to-[#C8F59E] bg-clip-text text-transparent">
              restaurant stack.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-emerald-100/80 max-w-2xl mx-auto">
            Sync Swiggy, Zomato, ONDC, UPI payments, Tally accounting, WhatsApp bills, and thermal kitchen printers — all managed from one dashboard.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Search & Category Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition ${
                  category === c
                    ? "bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white shadow-brand"
                    : "bg-white border border-[#DCEAD5] text-[#2C4736] hover:bg-[#ECF9E6]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#7C8E84] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search integrations..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#DCEAD5] text-xs font-semibold focus:outline-none focus:border-[#43B856]"
            />
          </div>
        </div>

        {/* Integrations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.name} delay={idx * 50}>
                <div className="h-full bg-white rounded-3xl border border-[#E6F1E0] shadow-soft hover:shadow-elevated hover:-translate-y-1 transition-all duration-200 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className={`w-12 h-12 rounded-2xl ${item.iconBg} ${item.iconColor} flex items-center justify-center`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[10px] font-extrabold uppercase">
                        {item.badge}
                      </span>
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C8E84]">
                        {item.category}
                      </p>
                      <h2 className="text-lg font-extrabold text-[#16212E] mt-0.5">{item.name}</h2>
                      <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFF6EA] flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-extrabold text-[#1E873C]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Activate
                    </span>
                    <Link href="/contact" className="font-extrabold text-[#2E9240] hover:underline">
                      Connect →
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* CTA Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#ECF9DE] via-[#F7FDF1] to-[#E6F5EC] border border-[#DCEFD3] p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center md:text-left">
            <h2 className="text-2xl font-extrabold text-[#16212E]">Need a custom ERP or webhook integration?</h2>
            <p className="text-sm text-[#546B5D]">
              Our developer API &amp; webhooks connect DinePulse with SAP, custom loyalty apps, and enterprise BI tools.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-sm font-extrabold shadow-brand shrink-0 hover:brightness-105 transition"
          >
            Talk to Integration Team <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
