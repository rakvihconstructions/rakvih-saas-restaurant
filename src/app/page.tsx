"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  WifiOff,
  Receipt,
  ChefHat,
  QrCode,
  Layers,
  BarChart3,
  ShieldCheck,
  Clock,
  Zap,
  Star,
  BookOpen,
  X,
  Activity,
  Sparkles,
} from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { usePos } from "@/context/PosContext";
import {
  ScrollProgressBar,
  ScrollReveal,
  ScrollTiltShowcase,
  SpotlightCard,
} from "@/components/marketing/ScrollMotion";
import { StickySoftwareStory } from "@/components/marketing/StickySoftwareStory";
import { CinematicShowcaseSections } from "@/components/marketing/CinematicShowcaseSections";
import { HeroBannerSlider } from "@/components/marketing/HeroBannerSlider";

const BRAND_MARQUEE = [
  "Spice Route Hospitality",
  "Madras Filter House",
  "Chai & Toast Co.",
  "Biryani Syndicate",
  "Deccan Darbar",
  "Crust & Crumb Artisanal",
  "Kovai Tiffin Express",
  "Royal Tandoor Guild",
  "Malabar Coast Kitchen",
  "Urban Wok Collective",
];

const CORE_FEATURES: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  metric: string;
  desc: string;
  image: string;
  imageAlt: string;
  fit?: "cover" | "contain";
}[] = [
  {
    icon: Receipt,
    title: "3-Click GST Billing & KOT",
    metric: "2.8s Avg Bill",
    desc: "Punch dine-in, takeaway, and delivery bills with automatic CGST/SGST, split/merge tables, and instant ESC/POS thermal slips.",
    image: "/images/hero-slide-2-ordering.png",
    imageAlt: "DinePulse POS billing terminal with thermal receipt printer",
    fit: "contain",
  },
  {
    icon: WifiOff,
    title: "Offline-First Sync Engine",
    metric: "0% Downtime",
    desc: "Zero interruption when restaurant Wi-Fi drops. Continue printing bills and KOTs locally and auto-sync to cloud when back online.",
    image:
      "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Modern restaurant dining room running uninterrupted service",
  },
  {
    icon: ChefHat,
    title: "Station-Wise Kitchen KDS",
    metric: "3+ Stations",
    desc: "Route orders automatically to Tandoor, Main Kitchen, and Bar screens with color-coded prep timers and 1-tap bump to Token TV.",
    image:
      "https://images.unsplash.com/photo-1790156591384-dbb7c31b0062?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Stainless steel commercial kitchen setup with combi ovens",
  },
  {
    icon: Layers,
    title: "Recipe Inventory & Wastage",
    metric: "-6.4% Food Cost",
    desc: "Auto-deduct raw materials on every dish sold, get low-stock alerts on your phone, manage vendors, and log kitchen wastage.",
    image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Fresh culinary ingredients portioned for kitchen inventory",
  },
  {
    icon: QrCode,
    title: "QR Ordering & Self Kiosk",
    metric: "0% Fee Orders",
    desc: "Let guests scan table QRs to browse, order, call waiters, and pay via UPI — or deploy touchscreen kiosks for fast QSR counters.",
    image: "/images/hero-slide-3-dining.jpg",
    imageAlt: "Dining table with printed QR tent card and artisan Indian meal",
  },
  {
    icon: BarChart3,
    title: "Multi-Outlet Owner App",
    metric: "Live Z-Report",
    desc: "Track live sales across all branches, receive instant alerts for cancelled bills or high discounts, and view day-end Z-Reports.",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Upscale restaurant dining hall operating on multi-outlet POS",
  },
];

const OUTLET_TYPES: {
  id: string;
  name: string;
  tagline: string;
  metric: string;
  desc: string;
  image: string;
  imageAlt: string;
  highlights: string[];
}[] = [
  {
    id: "fine-dine",
    name: "Fine Dine",
    tagline: "Table management, Captain app & course-wise KOTs",
    metric: "38% faster table turns · 0 missed KOTs",
    desc: "Deliver elevated tableside hospitality with live floor maps, split & merge bills, instant captain KOT routing, and CRM guest preferences.",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Fine dining restaurant interior with warm evening lighting",
    highlights: [
      "Visual Floor & Table Map",
      "Captain Android/iOS App",
      "Split & Merge Billing",
      "VIP Guest Loyalty",
    ],
  },
  {
    id: "qsr",
    name: "QSR & Fast Food",
    tagline: "3-second billing, Self-Order Kiosks & Token TV displays",
    metric: "2.8s avg bill · 40% shorter queues",
    desc: "Keep peak-hour queues moving effortlessly with combo modifiers, touchscreen self-order kiosks, ESC/POS thermal printing, and live token displays.",
    image:
      "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "High-speed casual dining and QSR service counter",
    highlights: [
      "3-Click Rapid Billing",
      "Self-Order Kiosk Mode",
      "TV Token Status Board",
      "Combo & Upsell Engine",
    ],
  },
  {
    id: "cafe",
    name: "Cafes & Bakeries",
    tagline: "Batch shelf-life tracking, QR ordering & loyalty rewards",
    metric: "2.4x repeat visits · Recipe costing",
    desc: "Track raw beans, milk & bakery batches down to the gram while letting regulars scan-and-order from their tables and earn loyalty points.",
    image:
      "https://images.unsplash.com/photo-1757947361992-c76fe234ed47?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Artisan cafe bakery pastry display and specialty coffee counter",
    highlights: [
      "Recipe & Bean Inventory",
      "QR Scan-and-Order",
      "Custom Modifiers",
      "WhatsApp Digital Bills",
    ],
  },
  {
    id: "cloud",
    name: "Cloud Kitchens",
    tagline: "Direct ordering and kitchen displays",
    metric: "1 unified KDS · 0% direct fee",
    desc: "Manage direct orders, follow kitchen tickets and update customers as their orders move from preparation to pickup.",
    image:
      "https://images.unsplash.com/photo-1790156591384-dbb7c31b0062?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Commercial stainless steel cloud kitchen setup",
    highlights: [
      "Direct order tracking",
      "Live Pickup Tokens",
      "Zero-Commission Storefront",
      "Multi-Brand Analytics",
    ],
  },
  {
    id: "chains",
    name: "Multi-Outlet Chains",
    tagline: "Centralized menu control, base-kitchen indent & live P&L",
    metric: "Central HQ sync · 50+ outlets",
    desc: "Push price updates across 50+ outlets in one click, monitor outlet-wise live sales from the Owner Mobile App, and enforce strict role permissions.",
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Open dining terrace restaurant operating across multiple outlets",
    highlights: [
      "Central Menu Push",
      "Outlet-Wise Live KPIs",
      "Role-Based Access Control",
      "Tally & ERP Export",
    ],
  },
];

const BLOG_POSTS: {
  id: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  body: string;
}[] = [
  {
    id: "b1",
    category: "Operations",
    readTime: "4 min read",
    title: "How Cloud Kitchens Cut Food Cost by 6.4% Using Recipe-Level Inventory",
    excerpt:
      "Mapping every menu SKU to raw material grams uncovers hidden pilferage and portion drift before month-end.",
    image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Fresh portioned ingredients for restaurant recipe inventory",
    body: "Most restaurants only discover food-cost overruns when the monthly P&L closes. By linking every menu item and variant to exact raw material recipes inside DinePulse, every KOT automatically deducts paneer, chicken, cream, and packaging boxes in real time. Owners receive instant mobile alerts when stock hits minimum threshold or wastage spikes.",
  },
  {
    id: "b2",
    category: "Growth",
    readTime: "5 min read",
    title: "Direct Online Ordering vs. Aggregators: Building a Zero-Commission Channel",
    excerpt:
      "Turn first-time Swiggy and Zomato diners into repeat direct-storefront customers using QR inserts and loyalty points.",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Freshly plated food prepared for direct restaurant ordering",
    body: "Aggregators are unmatched for customer discovery, but paying 22-28% commission on repeat loyal diners erodes net margins. With DinePulse Online Storefront, every outlet gets a branded ordering site with instant UPI checkout, promo codes, and live kitchen order tracking.",
  },
  {
    id: "b3",
    category: "Technology",
    readTime: "3 min read",
    title: "Why Offline-First POS Architecture Matters During Peak Friday Dinner Rush",
    excerpt:
      "Internet flickers shouldn't stop thermal bills or kitchen KOTs. Here's how local sync engines keep counters running.",
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80",
    imageAlt: "Packed evening dining service at peak dinner hours",
    body: "During a packed 8:30 PM dinner rush, even 90 seconds of Wi-Fi downtime can back up tables and frustrate guests. DinePulse POS caches your full menu, GST rules, and active tables locally, letting cashiers print bills and KOTs offline and automatically syncing every invoice to the cloud when connectivity returns.",
  },
];

export default function MarketingHomePage() {
  const { addDemoLead } = usePos();
  const [selectedOutletType, setSelectedOutletType] = useState(OUTLET_TYPES[0]);
  const [activeBlog, setActiveBlog] = useState<(typeof BLOG_POSTS)[0] | null>(null);

  const [leadForm, setLeadForm] = useState({
    name: "",
    restaurantName: "",
    phone: "",
    email: "",
    city: "",
    outletCount: "1 Outlet",
    outletType: "Fine Dine",
  });
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name || !leadForm.phone || !leadForm.restaurantName) return;
    try{
      const res=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(leadForm)});
      if(!res.ok){alert((await res.json()).error);return}
    }catch{alert("Request not submitted. Check your connection.");return}
    setLeadSubmitted(true);
    setLeadForm({
      name: "",
      restaurantName: "",
      phone: "",
      email: "",
      city: "",
      outletCount: "1 Outlet",
      outletType: "Fine Dine",
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FCF2] overflow-x-clip">
      <ScrollProgressBar />

      <MarketingHeader />

      {/* SIGNATURE DEEP-EMERALD LUXURY HERO SLIDER */}
      <HeroBannerSlider />

      {/* DEEP FOREST TRUST MARQUEE */}
      <section className="py-7 border-b border-emerald-400/20 bg-[#082115] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 mb-4 flex items-center justify-center gap-4">
          <span className="h-px w-12 sm:w-20 bg-emerald-400/30" />
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#8CF29E] text-center">
            Powering India&apos;s Fastest-Growing Hospitality Brands
          </p>
          <span className="h-px w-12 sm:w-20 bg-emerald-400/30" />
        </div>
        <div className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#082115] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#082115] to-transparent"
          />
          <div className="animate-marquee gap-4">
            {[...BRAND_MARQUEE, ...BRAND_MARQUEE].map((brand, idx) => (
              <span
                key={`${brand}-${idx}`}
                className="mx-1.5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.06] border border-emerald-300/20 text-xs sm:text-sm font-extrabold text-emerald-50 backdrop-blur-sm whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#F8C146]" />
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* UNIFIED COMMAND CENTER & INTERACTIVE POS BILLING SHOWCASE */}
      <CinematicShowcaseSections />

      {/* STICKY SCROLL PLATFORM WALKTHROUGH */}
      <StickySoftwareStory />

      {/* CORE FEATURES WITH REAL PHOTOGRAPHY & PREMIUM BENTO DEPTH */}
      <section className="py-16 sm:py-24 bg-[#F5FBF0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634] mb-2">
                Smart POS Features
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2317] tracking-[-0.025em]">
                Everything you need to run a high-margin restaurant.
              </h2>
            </div>
            <Link
              href="/features"
              className="group inline-flex items-center gap-1.5 text-sm font-extrabold text-[#247634] hover:text-[#174C23]"
            >
              <span>Explore all features</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <ScrollReveal
                  key={feat.title}
                  delay={idx * 70}
                  direction={idx % 2 === 0 ? "right" : "left"}
                >
                  <SpotlightCard className="h-full bg-white rounded-3xl border border-[#D8EBC8] shadow-soft hover:shadow-[0_24px_55px_-16px_rgba(11,41,25,0.2)] hover:border-[#38AA4C] hover:-translate-y-1.5 transition-all duration-300 group flex flex-col">
                    {/* Photographic Header */}
                    <div
                      className={`relative h-48 overflow-hidden rounded-t-3xl ${
                        feat.fit === "contain"
                          ? "bg-gradient-to-br from-[#F7FCF2] via-white to-[#EDF8E4] p-2"
                          : "bg-[#EFF8E2]"
                      }`}
                    >
                      <img
                        src={feat.image}
                        alt={feat.imageAlt}
                        loading="lazy"
                        className={`w-full h-full transition-transform duration-700 ease-out group-hover:scale-105 ${
                          feat.fit === "contain" ? "object-contain" : "object-cover"
                        }`}
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            feat.fit === "contain"
                              ? "linear-gradient(180deg, rgba(7,29,18,0) 60%, rgba(7,29,18,0.14) 100%)"
                              : "linear-gradient(180deg, rgba(7,29,18,0.08) 0%, rgba(7,29,18,0.52) 100%)",
                        }}
                      />
                      <div className="absolute top-3.5 left-3.5 w-10 h-10 rounded-xl bg-[#092416]/90 backdrop-blur-md border border-emerald-300/30 text-[#7CE88F] flex items-center justify-center shadow-soft group-hover:bg-[#2E9240] group-hover:text-white transition-colors duration-300">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="absolute bottom-3.5 right-3.5 px-3 py-1 rounded-full bg-[#092416]/90 backdrop-blur-md border border-emerald-300/25 text-[11px] font-extrabold text-[#F8C146] shadow-xs">
                        {feat.metric}
                      </span>
                    </div>

                    {/* Feature Body */}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-lg font-extrabold text-[#0B2317] mb-2 group-hover:text-[#247634] transition-colors">
                          {feat.title}
                        </h3>
                        <p className="text-sm text-[#445B4E] leading-relaxed">
                          {feat.desc}
                        </p>
                      </div>
                      <Link
                        href="/features"
                        className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#247634] group-hover:gap-2.5 transition-all"
                      >
                        <span>View capability</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SIGNATURE DEEP-EMERALD OUTLET TYPES SHOWCASE */}
      <section
        id="outlets"
        style={{
          background:
            "radial-gradient(circle at 85% 20%, rgba(57,169,75,0.22) 0%, transparent 45%), linear-gradient(135deg, #071D12 0%, #0E3320 55%, #092517 100%)",
        }}
        className="py-20 sm:py-28 text-white relative overflow-hidden border-y border-emerald-400/20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full bg-[#39A94B]/15 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#7CE88F] mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" />
                Built For Every Format
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white">
                Tailored POS workflows for your exact outlet type.
              </h2>
            </div>
            <Link
              href="/outlets"
              className="group inline-flex items-center gap-1.5 text-sm font-extrabold text-[#F8C146] hover:text-[#FDE047]"
            >
              <span>View all 7 outlet formats</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </ScrollReveal>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-4 mb-8">
            {OUTLET_TYPES.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelectedOutletType(o)}
                className={`px-5 py-2.5 rounded-full text-sm font-extrabold whitespace-nowrap transition-all duration-200 ${
                  selectedOutletType.id === o.id
                    ? "bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] shadow-[0_10px_26px_-6px_rgba(92,217,117,0.5)]"
                    : "bg-white/[0.07] border border-emerald-300/20 text-emerald-100/90 hover:bg-white/[0.14]"
                }`}
              >
                {o.name}
              </button>
            ))}
          </div>

          <ScrollTiltShowcase>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white/[0.07] backdrop-blur-xl border border-emerald-300/25 rounded-3xl p-5 sm:p-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)]">
              <div
                key={selectedOutletType.id}
                className="lg:col-span-6 relative h-[300px] sm:h-[380px] rounded-2xl overflow-hidden border border-emerald-300/25 animate-fade-up group"
              >
                <img
                  src={selectedOutletType.image}
                  alt={selectedOutletType.imageAlt}
                  className="w-full h-full object-cover animate-ken-burns group-hover:scale-105 transition-transform duration-700"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(7,29,18,0.06) 0%, rgba(7,29,18,0.82) 100%)",
                  }}
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-[#092416]/90 backdrop-blur-md border border-emerald-300/25 text-xs font-extrabold text-[#F8C146] shadow-soft">
                    {selectedOutletType.metric}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#38AA4C] text-white text-[11px] font-extrabold">
                    {selectedOutletType.name}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <span className="inline-flex px-3.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-[#8CF29E] text-xs font-extrabold">
                  {selectedOutletType.name} Software Suite
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight text-white">
                  {selectedOutletType.tagline}
                </h3>
                <p className="text-emerald-100/80 text-sm sm:text-base leading-relaxed">
                  {selectedOutletType.desc}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {selectedOutletType.highlights.map((h) => (
                    <div
                      key={h}
                      className="flex items-center gap-2 text-sm font-bold text-white"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#7CE88F] shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 flex flex-wrap gap-3">
                  <Link
                    href="/contact"
                    className="btn-shimmer inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7CE88F] to-[#43C45B] hover:brightness-105 text-[#072013] text-sm font-extrabold shadow-brand transition"
                  >
                    Book {selectedOutletType.name} Demo <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/outlets"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-emerald-300/25 text-white text-sm font-extrabold transition"
                  >
                    Explore Details
                  </Link>
                </div>
              </div>
            </div>
          </ScrollTiltShowcase>
        </div>
      </section>

      {/* INTEGRATIONS ECOSYSTEM */}
      <section id="integrations" className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634] mb-2">
              Integration availability
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2317] tracking-[-0.025em]">
              Check payments, delivery and accounting options.
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { name: "Swiggy", tag: "Unavailable", color: "bg-orange-50 text-orange-700 border-orange-200" },
              { name: "Zomato", tag: "Unavailable", color: "bg-amber-50 text-amber-800 border-amber-200" },
              { name: "Razorpay", tag: "UPI & Card Links", color: "bg-sky-50 text-sky-700 border-sky-200" },
              { name: "PhonePe", tag: "Unavailable", color: "bg-lavender-50 text-lavender-600 border-lavender-200" },
              { name: "Tally Prime", tag: "Unavailable", color: "bg-[#EFF8E2] text-[#247634] border-[#C6E2B3]" },
              { name: "WhatsApp API", tag: "Unavailable", color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
            ].map((intg, idx) => (
              <ScrollReveal key={intg.name} delay={idx * 60} direction="scale">
                <div className="p-5 rounded-2xl border border-[#DCECC9] bg-[#F9FDF5] hover:bg-white hover:border-[#38AA4C] hover:shadow-elevated hover:-translate-y-1.5 transition-all duration-200 text-center flex flex-col items-center justify-center gap-2.5 h-full">
                  <span className={`px-3.5 py-1.5 rounded-xl text-sm font-extrabold border ${intg.color}`}>
                    {intg.name}
                  </span>
                  <p className="text-xs font-semibold text-[#4E6658]">{intg.tag}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal delay={180} className="text-center mt-8">
            <Link
              href="/integrations"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#0C2B1B] hover:bg-[#14432A] text-[#8CF29E] text-xs font-extrabold shadow-soft transition"
            >
              Browse All Integrations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* TESTIMONIALS & PLAYBOOKS */}
      <section id="blog" className="py-16 sm:py-24 bg-[#F4FAF0] border-t border-[#DCECC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          <div>
            <ScrollReveal className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634] mb-2">
                Loved By Restaurateurs
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2317] tracking-[-0.025em]">
                Trusted across India&apos;s busiest kitchens.
              </h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote:
                    "Switching to DinePulse cut our Saturday night billing queue in half. The Captain App and Tandoor KDS work like clockwork even when Wi-Fi blips.",
                  author: "Siddharth Verma",
                  initials: "SV",
                  role: "Founder, Spice Route Hospitality (3 Outlets, Bengaluru)",
                },
                {
                  quote:
                    "Our direct Online Storefront now drives 34% of repeat delivery orders with zero aggregator commissions. The ROI paid for the annual plan in 12 days.",
                  author: "Meenakshi Sundaram",
                  initials: "MS",
                  role: "Co-Founder, Madras Filter House (Chennai)",
                },
                {
                  quote:
                    "As a chain owner, checking live outlet sales and low-stock alerts from the Owner Mobile App while travelling is a total game-changer.",
                  author: "Kabir Malhotra",
                  initials: "KM",
                  role: "Director, Chai & Toast Co. (Mumbai)",
                },
              ].map((t, idx) => (
                <ScrollReveal
                  key={t.author}
                  delay={idx * 90}
                  direction={idx === 0 ? "right" : idx === 2 ? "left" : "up"}
                >
                  <div className="h-full p-6 rounded-3xl bg-white border border-[#D8EBC8] shadow-soft hover:shadow-elevated hover:border-[#38AA4C] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
                    <div>
                      <div className="flex gap-1 text-[#F5B025] mb-4">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-4 h-4 fill-[#F5B025]" />
                        ))}
                      </div>
                      <p className="text-sm text-[#2E4237] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-[#EBF5E2] flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#0C2B1B] text-[#8CF29E] text-xs font-extrabold flex items-center justify-center shrink-0">
                        {t.initials}
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-[#0B2317]">{t.author}</p>
                        <p className="text-xs text-[#4E6658]">{t.role}</p>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>

          <div>
            <ScrollReveal className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634] mb-1">
                  Resources &amp; Playbooks
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2317]">
                  Insights for profitable restaurants
                </h2>
              </div>
              <Link
                href="/features"
                className="text-sm font-extrabold text-[#247634] hover:underline hidden sm:inline"
              >
                Explore Platform →
              </Link>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {BLOG_POSTS.map((post, idx) => (
                <ScrollReveal
                  key={post.id}
                  delay={idx * 90}
                  direction={idx === 0 ? "right" : idx === 2 ? "left" : "up"}
                >
                  <article
                    onClick={() => setActiveBlog(post)}
                    className="h-full cursor-pointer rounded-3xl border border-[#D8EBC8] overflow-hidden bg-white hover:shadow-elevated hover:border-[#38AA4C] hover:-translate-y-1.5 transition-all duration-300 group flex flex-col"
                  >
                    <div className="relative h-52 overflow-hidden bg-[#EFF8E2]">
                      <img
                        src={post.image}
                        alt={post.imageAlt}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#092416]/90 backdrop-blur-md text-[11px] font-extrabold text-[#8CF29E] shadow-xs">
                        {post.category}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#4E6658] font-bold mb-2">
                          {post.readTime}
                        </p>
                        <h3 className="text-base font-extrabold text-[#0B2317] group-hover:text-[#247634] transition">
                          {post.title}
                        </h3>
                        <p className="mt-2 text-xs text-[#445B4E] leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0B2317] group-hover:text-[#247634]">
                        <BookOpen className="w-3.5 h-3.5" /> Read Article
                      </span>
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* LUXURY SPLIT DEMO BOOKING SECTION */}
      <section id="demo" className="py-16 sm:py-24 bg-white border-t border-[#DCECC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-[34px] overflow-hidden border border-[#CBE4B8] shadow-[0_28px_75px_-22px_rgba(9,36,22,0.25)] grid grid-cols-1 lg:grid-cols-12">
            {/* Left Deep-Emerald Feature Panel */}
            <div
              style={{
                background:
                  "linear-gradient(145deg, #082014 0%, #103A24 55%, #0A2819 100%)",
              }}
              className="lg:col-span-5 p-8 sm:p-10 text-white flex flex-col justify-between space-y-6"
            >
              <div className="space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/[0.08] border border-emerald-300/25 text-[#8CF29E] text-xs font-extrabold">
                  <Zap className="w-3.5 h-3.5 text-[#F8C146]" /> Free Personalized Demo
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-[-0.025em] leading-[1.12]">
                  See DinePulse live with your own restaurant menu.
                </h2>
                <p className="text-emerald-100/80 text-sm sm:text-base leading-relaxed">
                  Our restaurant specialists will walk you through POS billing, KDS, online ordering, and hardware setup in 20 minutes.
                </p>
              </div>

              <ul className="space-y-3.5 text-sm font-semibold text-emerald-50 pt-4 border-t border-emerald-300/15">
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#7CE88F] shrink-0" />
                  <span>Go live in under 24 hours with free menu digitization</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Activity className="w-4 h-4 text-[#7CE88F] shrink-0" />
                  <span>Works on your existing Windows PC, Android tablet, or iPad</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#7CE88F] shrink-0" />
                  <span>Zero lock-in with transparent annual &amp; monthly plans</span>
                </li>
              </ul>
            </div>

            {/* Right Elevated Form Panel */}
            <div className="lg:col-span-7 bg-[#F8FCF4] p-7 sm:p-10 flex items-center">
              <div className="w-full">
                {leadSubmitted ? (
                  <div className="text-center py-8 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-[#E6F9ED] text-[#247634] flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-[#0B2317]">
                      Demo Request Confirmed!
                    </h3>
                    <p className="text-sm text-[#445B4E] max-w-md mx-auto">
                      Thank you! A DinePulse restaurant specialist will call you within 15 minutes to schedule your personalized walkthrough.
                    </p>
                    <button
                      type="button"
                      onClick={() => setLeadSubmitted(false)}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F3823] to-[#2E9240] text-white text-sm font-bold"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleLeadSubmit} className="space-y-4">
                    <h3 className="text-xl font-extrabold text-[#0B2317]">
                      Book Your Free Demo
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        required
                        value={leadForm.name}
                        onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                        placeholder="Your Name *"
                        className="w-full px-4 py-3 rounded-xl border border-[#CFE4BE] bg-white text-sm text-[#0B2317] focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                      />
                      <input
                        required
                        value={leadForm.restaurantName}
                        onChange={(e) =>
                          setLeadForm({ ...leadForm, restaurantName: e.target.value })
                        }
                        placeholder="Restaurant / Brand Name *"
                        className="w-full px-4 py-3 rounded-xl border border-[#CFE4BE] bg-white text-sm text-[#0B2317] focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                      />
                      <input
                        required
                        value={leadForm.phone}
                        onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                        placeholder="Phone Number *"
                        className="w-full px-4 py-3 rounded-xl border border-[#CFE4BE] bg-white text-sm text-[#0B2317] focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                      />
                      <input
                        type="email"
                        required value={leadForm.email}
                        onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                        placeholder="Email Address *"
                        className="w-full px-4 py-3 rounded-xl border border-[#CFE4BE] bg-white text-sm text-[#0B2317] focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                      />
                      <input
                        value={leadForm.city}
                        onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                        placeholder="City"
                        className="w-full px-4 py-3 rounded-xl border border-[#CFE4BE] bg-white text-sm text-[#0B2317] focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                      />
                      <select
                        value={leadForm.outletType}
                        onChange={(e) =>
                          setLeadForm({ ...leadForm, outletType: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-xl border border-[#CFE4BE] bg-white text-sm text-[#0B2317] focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                      >
                        <option>Fine Dine</option>
                        <option>QSR &amp; Fast Food</option>
                        <option>Cafe &amp; Bakery</option>
                        <option>Cloud Kitchen</option>
                        <option>Food Court</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="btn-shimmer w-full py-3.5 rounded-full bg-gradient-to-r from-[#0F3823] via-[#1C5E3A] to-[#2E9240] hover:brightness-110 text-white font-extrabold text-sm shadow-brand transition"
                    >
                      Schedule My Free Demo →
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <MarketingFooter />

      {activeBlog && (
        <div className="fixed inset-0 z-50 bg-[#071D12]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-elevated border border-[#CFE4BE] animate-fade-up">
            <div className="relative h-60 overflow-hidden bg-[#F5FBE9]">
              <img
                src={activeBlog.image}
                alt={activeBlog.imageAlt}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveBlog(null)}
                aria-label="Close article"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#092416]/90 text-white flex items-center justify-center shadow"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <span className="inline-flex px-3 py-1 rounded-full bg-[#0C2B1B] text-[#8CF29E] text-xs font-extrabold">
                {activeBlog.category} · {activeBlog.readTime}
              </span>
              <h3 className="text-2xl font-extrabold text-[#0B2317]">{activeBlog.title}</h3>
              <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                {activeBlog.body}
              </p>
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveBlog(null)}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F3823] to-[#2E9240] text-white text-sm font-bold"
                >
                  Close Article
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
