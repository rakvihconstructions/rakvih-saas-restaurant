"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Utensils,
  Zap,
  Coffee,
  ChefHat,
  Store,
  Building2,
  Wine,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import {
  ScrollProgressBar,
  ScrollReveal,
  ScrollTiltShowcase,
  SpotlightCard,
} from "@/components/marketing/ScrollMotion";

const OUTLET_TYPES = [
  {
    id: "fine-dine",
    name: "Fine Dine & Casual Dining",
    badge: "Most Popular",
    icon: Utensils,
    iconBg: "bg-[#D9F8E5]",
    iconColor: "text-[#1E873C]",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Upscale fine dining room with warm ambient lighting",
    tagline:
      "Elevated tableside hospitality with live floor maps, captain apps, and split billing.",
    metrics: "38% faster table turns · 0 missed KOTs",
    highlights: [
      "Interactive multi-section floor & table status map",
      "Captain Waiter App with running-bill KOT additions",
      "Course-wise kitchen firing to Tandoor, Bar & Main Kitchen KDS",
      "Table merge, split bill by guest, and instant UPI QR settlement",
    ],
  },
  {
    id: "qsr",
    name: "QSR & Fast Food",
    badge: "3-Sec Billing",
    icon: Zap,
    iconBg: "bg-[#FFDF8E]",
    iconColor: "text-[#B46900]",
    image:
      "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Modern fast-casual counter and dining hall",
    tagline:
      "Built for peak-hour counter speed with touchscreen combos, self-order kiosks, and lobby token TVs.",
    metrics: "2.8s avg bill time · 40% shorter queues",
    highlights: [
      "1-tap combo & modifier billing on touch POS",
      "Self-Order Kiosk with Veg filter & 15s auto-reset",
      "Lobby Token & Rider TV announcing Preparing & Ready tokens",
      "Offline-first queue so billing never stops during Wi-Fi drops",
    ],
  },
  {
    id: "cafe",
    name: "Cafes & Bakeries",
    badge: "Loyalty Ready",
    icon: Coffee,
    iconBg: "bg-[#E5DCFF]",
    iconColor: "text-[#5B3EE8]",
    image:
      "https://images.unsplash.com/photo-1757947361992-c76fe234ed47?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Artisan cafe bakery pastry display and specialty espresso counter",
    tagline:
      "Serve regulars faster with milk/size modifiers, shelf-life batch tracking, and WhatsApp loyalty.",
    metrics: "2.4× repeat visits · Automated recipe costing",
    highlights: [
      "Custom modifiers (Oat milk, extra shot, sugar level)",
      "Bakery pre-order & cake pickup scheduling",
      "Auto-deducting recipe inventory & wastage alerts",
      "Built-in CRM loyalty points synced across counter & QR",
    ],
  },
  {
    id: "cloud-kitchen",
    name: "Cloud Kitchens",
    badge: "Multi-Brand",
    icon: ChefHat,
    iconBg: "bg-[#DFF1FE]",
    iconColor: "text-[#0B6BA8]",
    image:
      "https://images.unsplash.com/photo-1790156591384-dbb7c31b0062?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Stainless steel commercial kitchen setup with combi ovens and prep counters",
    tagline:
      "Run 5+ virtual brands from one kitchen with unified Swiggy, Zomato, and direct D2C ordering.",
    metrics: "1 unified KDS · 0% fee direct web orders",
    highlights: [
      "Single screen for Swiggy, Zomato, ONDC & Direct Storefront",
      "Brand-wise menu pricing & instant 1-click item stock toggle",
      "Rider OTP verification & pickup SLA tracking",
      "Central kitchen raw-material indent & food-cost analytics",
    ],
  },
  {
    id: "food-court",
    name: "Food Courts",
    badge: "Central Counter",
    icon: Store,
    iconBg: "bg-[#D9F8E5]",
    iconColor: "text-[#1E873C]",
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Open dining terrace seating arranged for multi-counter service",
    tagline:
      "Unified multi-counter billing, shared token displays, and automated vendor revenue settlements.",
    metrics: "Multi-brand checkout · Instant vendor splits",
    highlights: [
      "Single guest bill routed to multiple kitchen counters",
      "Centralized token display screen for all stalls",
      "Automated revenue-share & daily vendor payout ledger",
      "QR ordering from shared food-court seating",
    ],
  },
  {
    id: "bar",
    name: "Bars, Pubs & Breweries",
    badge: "Peg & Pour",
    icon: Wine,
    iconBg: "bg-[#FFDF8E]",
    iconColor: "text-[#B46900]",
    image:
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Evening craft cocktail bar counter and pub lounge",
    tagline:
      "Track ml-level liquor inventory, open tabs, happy-hour pricing, and separate bar KOT printers.",
    metrics: "100% pour accountability · Auto happy-hour",
    highlights: [
      "Peg (30ml/60ml) & bottle inventory deduction",
      "Scheduled Happy Hour & weekend surge menus",
      "Dedicated Bar KDS & thermal KOT routing",
      "Split bar & kitchen GST/VAT tax calculation",
    ],
  },
  {
    id: "chains",
    name: "Multi-Outlet Chains",
    badge: "Enterprise",
    icon: Building2,
    iconBg: "bg-[#E5DCFF]",
    iconColor: "text-[#5B3EE8]",
    image: "/images/hero-slide-3-dining.jpg",
    imageAlt: "Modern hospitality dining table with QR stand and tablet counter terminal",
    tagline:
      "Control menus, pricing, staff PINs, and consolidated live sales across 5 to 500+ outlets.",
    metrics: "Real-time HQ dashboard · Role-based access",
    highlights: [
      "Push menu updates & seasonal offers to all branches in 1 click",
      "Live consolidated Owner Mobile PWA with void & discount alerts",
      "Outlet-wise comparison reports & GST filing exports",
      "Dedicated brand ordering website with branch auto-routing",
    ],
  },
];

export default function OutletsPage() {
  const [selectedId, setSelectedId] = useState(OUTLET_TYPES[0].id);
  const activeOutlet =
    OUTLET_TYPES.find((o) => o.id === selectedId) || OUTLET_TYPES[0];
  const ActiveIcon = activeOutlet.icon;

  const handleSelectOutlet = (id: string) => {
    setSelectedId(id);
    if (typeof window !== "undefined") {
      const spotlight = document.getElementById("outlet-spotlight");
      spotlight?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FCF5] text-[#16212E] flex flex-col overflow-x-clip">
      <ScrollProgressBar />
      <MarketingHeader />

      {/* Signature Deep-Emerald Hero */}
      <section
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(57,169,75,0.22) 0%, transparent 45%), linear-gradient(135deg, #071D12 0%, #0E3320 52%, #13442A 100%)",
        }}
        className="border-b border-emerald-400/20 py-16 sm:py-22 relative overflow-hidden text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-10 w-[360px] h-[360px] rounded-full bg-[#39A94B]/20 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <span className="animate-fade-up inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] border border-emerald-300/25 text-xs font-extrabold text-[#8CF29E]">
            <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" />
            Tailored for Every Hospitality Format
          </span>
          <h1 className="animate-fade-up-1 text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white">
            One POS built for{" "}
            <span className="bg-gradient-to-r from-[#8CF29E] to-[#C8F59E] bg-clip-text text-transparent">
              every restaurant type.
            </span>
          </h1>
          <p className="animate-fade-up-2 text-sm sm:text-base text-emerald-100/80 max-w-2xl mx-auto leading-relaxed">
            Whether you run a 120-seat fine dining hall, a high-volume QSR counter, or a 10-brand cloud kitchen, DinePulse adapts to your exact floor and kitchen workflow.
          </p>
        </div>
      </section>

      {/* Interactive Format Spotlight */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        {/* Filter Pills */}
        <div id="outlet-spotlight" className="scroll-mt-24 flex flex-wrap justify-center gap-2">
          {OUTLET_TYPES.map((o) => {
            const active = o.id === selectedId;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelectedId(o.id)}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white shadow-brand"
                    : "bg-white border border-[#DCEAD5] text-[#2C4736] hover:bg-[#ECF9E6]"
                }`}
              >
                {o.name}
              </button>
            );
          })}
        </div>

        {/* Photographic Highlight Showcase Card */}
        <ScrollTiltShowcase>
          <div className="bg-white rounded-3xl border border-[#DCECC9] shadow-elevated overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Photographic Preview */}
            <div
              key={`photo-${activeOutlet.id}`}
              className="lg:col-span-6 relative min-h-[290px] sm:min-h-[380px] overflow-hidden bg-[#16212E] animate-fade-up group"
            >
              <img
                src={activeOutlet.image}
                alt={activeOutlet.imageAlt}
                className="w-full h-full object-cover animate-ken-burns group-hover:scale-105 transition-transform duration-700"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(22,33,46,0.08) 0%, rgba(22,33,46,0.78) 100%)",
                }}
              />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#1E873C] text-xs font-extrabold shadow-soft">
                  {activeOutlet.badge}
                </span>
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-white">
                <p className="px-3.5 py-1.5 rounded-full bg-[#16212E]/85 backdrop-blur-md border border-white/15 text-xs font-extrabold">
                  {activeOutlet.metrics}
                </p>
              </div>
            </div>

            {/* Right Format Details & Workflow Modules */}
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl ${activeOutlet.iconBg} ${activeOutlet.iconColor} flex items-center justify-center`}
                  >
                    <ActiveIcon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2E9240]">
                    Tailored Workflow Suite
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#16212E] tracking-tight">
                  {activeOutlet.name}
                </h2>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {activeOutlet.tagline}
                </p>

                <div className="rounded-2xl bg-[#F7FCF4] border border-[#DCEFD3] p-5 space-y-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                    Included Workflow Modules
                  </p>
                  {activeOutlet.highlights.map((h) => (
                    <div
                      key={h}
                      className="flex items-start gap-2.5 text-sm font-semibold text-[#16212E]"
                    >
                      <CheckCircle2 className="w-4.5 h-4.5 text-[#2E9240] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/contact"
                  className="btn-shimmer group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-sm font-extrabold shadow-brand hover:brightness-105 transition"
                >
                  <span>Book Live Demo</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-sm font-extrabold transition"
                >
                  View Plans &amp; Pricing
                </Link>
              </div>
            </div>
          </div>
        </ScrollTiltShowcase>

        {/* All Outlet Types Grid with Real Photography */}
        <div className="space-y-6">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#2E9240] mb-1">
                All 7 Hospitality Formats
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#16212E] tracking-tight">
                Select any format to inspect its workflow.
              </h2>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {OUTLET_TYPES.map((o, idx) => {
              const Icon = o.icon;
              const isSelected = o.id === selectedId;
              return (
                <ScrollReveal
                  key={o.id}
                  delay={idx * 65}
                  direction={idx % 2 === 0 ? "right" : "left"}
                >
                  <SpotlightCard
                    className={`h-full rounded-3xl border bg-white shadow-soft hover:shadow-elevated hover:-translate-y-1.5 transition-all duration-300 group flex flex-col cursor-pointer ${
                      isSelected
                        ? "border-[#2E9240] ring-2 ring-[#8AD27B]/60"
                        : "border-[#E6F1E0]"
                    }`}
                  >
                    <div
                      onClick={() => handleSelectOutlet(o.id)}
                      className="h-full flex flex-col"
                    >
                      {/* Photographic Card Header */}
                      <div className="relative h-44 overflow-hidden rounded-t-3xl bg-[#EFF8E2]">
                        <img
                          src={o.image}
                          alt={o.imageAlt}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              "linear-gradient(180deg, rgba(22,33,46,0.06) 0%, rgba(22,33,46,0.48) 100%)",
                          }}
                        />
                        <div
                          className={`absolute top-3.5 left-3.5 w-10 h-10 rounded-xl ${o.iconBg} ${o.iconColor} flex items-center justify-center shadow-soft`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#1E873C] text-[10px] font-extrabold uppercase shadow-xs">
                          {o.badge}
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <h3 className="text-lg font-extrabold text-[#16212E] group-hover:text-[#2E9240] transition-colors">
                            {o.name}
                          </h3>
                          <p className="text-xs text-[#546B5D] leading-relaxed mt-1.5">
                            {o.tagline}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-[#EFF6EA] flex items-center justify-between text-xs">
                          <span className="font-extrabold text-[#1E873C]">
                            {o.metrics.split("·")[0].trim()}
                          </span>
                          <span className="font-extrabold text-[#16212E] group-hover:text-[#2E9240]">
                            Inspect →
                          </span>
                        </div>
                      </div>
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
