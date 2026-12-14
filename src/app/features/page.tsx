"use client";

import React from "react";
import Link from "next/link";
import {
  Receipt,
  ChefHat,
  Layers,
  ShoppingBag,
  BarChart3,
  WifiOff,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import {
  ImageRevealFrame,
  ScrollProgressBar,
  ScrollReveal,
  ScrollTiltShowcase,
  SpotlightCard,
} from "@/components/marketing/ScrollMotion";

const FEATURE_BLOCKS: {
  id: string;
  num: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
  title: string;
  desc: string;
  points: string[];
  image: string;
  imageAlt: string;
  fit?: "cover" | "contain";
  metricTitle: string;
  metricSub: string;
  ctaLabel: string;
  ctaHref: string;
}[] = [
  {
    id: "billing",
    num: "01",
    icon: Receipt,
    tag: "Billing & Counter",
    title: "Lightning-Fast GST Billing & KOT Management",
    desc: "Designed for peak-hour rushes. Create dine-in, takeaway, and delivery bills in 3 clicks with automated 5%/18% GST splits, split/merge tables, and ESC/POS thermal receipt printing.",
    points: [
      "Keyboard & touch shortcuts",
      "Automatic CGST / SGST breakdown",
      "Split bill & table merge",
      "Cash drawer & UPI QR sync",
    ],
    image: "/images/hero-slide-2-ordering.png",
    imageAlt: "DinePulse POS billing screen with order modes and 80mm thermal receipt printer",
    fit: "contain",
    metricTitle: "2.4s Avg Checkout",
    metricSub: "80mm Thermal & GST Compliant",
    ctaLabel: "Book a Billing Demo",
    ctaHref: "/contact",
  },
  {
    id: "kitchen",
    num: "02",
    icon: ChefHat,
    tag: "Kitchen & Floor",
    title: "Real-Time Kitchen Display (KDS) & Captain App",
    desc: "Eliminate lost paper slips. Waiters punch orders directly at the table on Android phones while station-wise KDS screens show live prep timers and push ready tokens straight to TV displays.",
    points: [
      "Station routing (Tandoor, Bar, Kitchen)",
      "Color-coded overdue timers",
      "Waiter call & bill request alerts",
      "Rider OTP dispatch verification",
    ],
    image:
      "https://images.unsplash.com/photo-1790156591384-dbb7c31b0062?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Stainless steel commercial kitchen setup with combi ovens and prep counters",
    metricTitle: "3+ Kitchen Stations",
    metricSub: "0 Missed KOTs · Live Token TV",
    ctaLabel: "Request KDS Demo",
    ctaHref: "/contact",
  },
  {
    id: "inventory",
    num: "03",
    icon: Layers,
    tag: "Back Office",
    title: "Recipe-Level Inventory, Vendors & Multi-Outlet Control",
    desc: "Control food cost down to the last gram. Deduct raw materials automatically on every bill, log kitchen wastage, manage supplier purchase orders, and sync menu prices across all branches.",
    points: [
      "Auto raw-material deduction",
      "Low-stock owner mobile alerts",
      "Channel-wise Swiggy/Zomato pricing",
      "Tally-ready GST CSV exports",
    ],
    image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Fresh culinary prep and raw ingredient portion control",
    metricTitle: "-6.4% Food Cost",
    metricSub: "Real-Time Gram-Level Deduction",
    ctaLabel: "See Back-Office Demo",
    ctaHref: "/contact",
  },
  {
    id: "direct-ordering",
    num: "04",
    icon: ShoppingBag,
    tag: "Direct Ordering",
    title: "QR Table Ordering, Direct Storefront & Self-Order Kiosk",
    desc: "Grow direct revenue with zero aggregator commissions. Let diners scan QR menus at the table, order delivery from your branded website, or skip QSR lines at touchscreen kiosks.",
    points: [
      "Zero-commission direct delivery",
      "Instant UPI & card checkout",
      "Live kitchen order tracking",
      "Built-in promo codes & loyalty",
    ],
    image: "/images/hero-slide-3-dining.jpg",
    imageAlt: "Restaurant dining table with QR table-tent card, artisan Indian food, and tablet counter stand",
    metricTitle: "0% Commission",
    metricSub: "Direct Storefront + Table QR",
    ctaLabel: "Request Direct Ordering Trial",
    ctaHref: "/contact",
  },
  {
    id: "offline-owner",
    num: "05",
    icon: BarChart3,
    tag: "Resilience & Owner HQ",
    title: "Offline-First Sync Engine & Multi-Outlet Owner Portal",
    desc: "Keep billing uninterrupted even if restaurant Wi-Fi drops during Friday dinner rush. Monitor live outlet sales, cancelled bills, and day-end Z-Reports from anywhere.",
    points: [
      "Local offline invoice & KOT queue",
      "Zero duplicate GST bills on sync",
      "Centralized menu push to 50+ outlets",
      "Real-time void & discount alerts",
    ],
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Upscale restaurant dining room operating on cloud POS",
    metricTitle: "99.95% Uptime",
    metricSub: "Offline Local Queue + Cloud Sync",
    ctaLabel: "Book Live Walkthrough",
    ctaHref: "/contact",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBFEF7] overflow-x-clip">
      <ScrollProgressBar />
      <MarketingHeader />

      {/* Signature Deep-Emerald Hero Banner */}
      <section
        className="py-16 sm:py-24 border-b border-emerald-400/20 relative overflow-hidden text-white"
        style={{
          background:
            "radial-gradient(circle at 80% 20%, rgba(57,169,75,0.24) 0%, transparent 45%), linear-gradient(135deg, #071D12 0%, #0E3320 52%, #13442A 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[400px] h-[400px] rounded-full bg-[#39A94B]/20 blur-3xl"
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <span className="animate-fade-up inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] border border-emerald-300/25 text-[#8CF29E] text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" />
            Platform Capabilities
          </span>
          <h1 className="animate-fade-up-1 text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white leading-[1.08]">
            One complete OS for every corner of your{" "}
            <span className="bg-gradient-to-r from-[#8CF29E] to-[#C8F59E] bg-clip-text text-transparent">
              restaurant.
            </span>
          </h1>
          <p className="animate-fade-up-2 text-emerald-100/80 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            From 3-second billing and offline sync to recipe inventory, KDS, and direct online ordering — engineered for Indian hospitality.
          </p>

          {/* Quick Feature Anchor Jump Strip */}
          <div className="animate-fade-up-3 pt-2 flex flex-wrap items-center justify-center gap-2">
            {FEATURE_BLOCKS.map((b) => (
              <a
                key={b.id}
                href={`#${b.id}`}
                className="px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-emerald-300/20 text-xs font-extrabold text-emerald-50 hover:text-[#8CF29E] transition backdrop-blur-sm"
              >
                {b.num} · {b.tag}
              </a>
            ))}
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-24 sm:space-y-28">
        {FEATURE_BLOCKS.map((block, idx) => {
          const Icon = block.icon;
          const reversed = idx % 2 === 1;
          return (
            <section
              id={block.id}
              key={block.id}
              className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
            >
              {/* Text Column */}
              <ScrollReveal
                direction={reversed ? "left" : "right"}
                className={`lg:col-span-6 space-y-5 ${reversed ? "lg:order-2" : ""}`}
              >
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECF9E6] border border-[#D4EBC8] text-[#1E873C] text-xs font-extrabold">
                    <Icon className="w-4 h-4" />
                    <span>{block.tag}</span>
                  </div>
                  <span className="text-xs font-extrabold text-[#546B5D] tabular-nums">
                    {block.num} / 05
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#16212E] tracking-[-0.025em] leading-[1.15]">
                  {block.title}
                </h2>
                <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
                  {block.desc}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {block.points.map((pt) => (
                    <div
                      key={pt}
                      className="flex items-center gap-2 text-sm font-bold text-[#16212E]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#2E9240] shrink-0" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <Link
                    href={block.ctaHref}
                    className="group inline-flex items-center gap-2 text-sm font-extrabold text-[#2E9240] hover:text-[#1E7732] transition"
                  >
                    <span>{block.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </ScrollReveal>

              {/* Photographic Showcase Column with Motion & Parallax */}
              <ScrollTiltShowcase className={`lg:col-span-6 ${reversed ? "lg:order-1" : ""}`}>
                <div className="relative rounded-[28px] p-2.5 bg-white border border-[#DCECC9] shadow-elevated group">
                  <ImageRevealFrame
                    src={block.image}
                    alt={block.imageAlt}
                    parallax={block.fit !== "contain"}
                    className={`h-[300px] sm:h-[370px] rounded-[22px] ${
                      block.fit === "contain"
                        ? "bg-gradient-to-br from-[#F7FCF2] via-white to-[#EDF8E4] p-3"
                        : "bg-[#EFF8E2]"
                    }`}
                    imgClassName={
                      block.fit === "contain"
                        ? "object-contain group-hover:scale-[1.03]"
                        : "group-hover:scale-105"
                    }
                  >
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          block.fit === "contain"
                            ? "linear-gradient(180deg, rgba(22,33,46,0) 65%, rgba(22,33,46,0.16) 100%)"
                            : "linear-gradient(180deg, rgba(22,33,46,0.04) 0%, rgba(22,33,46,0.68) 100%)",
                      }}
                    />
                    <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between gap-3 rounded-2xl bg-white/95 backdrop-blur-md border border-[#DCECC9] px-4 py-3 shadow-soft">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#EFF8E2] text-[#2E9240] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-extrabold text-[#16212E]">
                            {block.metricTitle}
                          </p>
                          <p className="text-[11px] font-semibold text-[#546B5D]">
                            {block.metricSub}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#E8F8EC] text-[#1E873C] text-[10px] font-extrabold uppercase">
                        Live Ready
                      </span>
                    </div>
                  </ImageRevealFrame>
                </div>
              </ScrollTiltShowcase>
            </section>
          );
        })}

        {/* Bottom Capability Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4">
          {[
            {
              icon: WifiOff,
              title: "Works 100% Offline",
              desc: "Local queue syncs bills & KOTs automatically when Wi-Fi returns.",
            },
            {
              icon: Smartphone,
              title: "Owner Mobile PWA",
              desc: "Live outlet sales, void alerts, and Z-Reports on your phone.",
            },
            {
              icon: BarChart3,
              title: "Real-Time GST Reports",
              desc: "Item-wise sales, tax registers, and Tally-ready CSV exports.",
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.title} delay={idx * 90}>
                <SpotlightCard className="p-6 rounded-3xl bg-white border border-[#E2EFD8] shadow-soft hover:shadow-elevated hover:-translate-y-1 transition-all duration-300 space-y-2.5 h-full">
                  <div className="w-11 h-11 rounded-2xl bg-[#EFF8E2] text-[#2E9240] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#16212E]">{item.title}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                </SpotlightCard>
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal direction="scale" className="text-center pt-2">
          <Link
            href="/contact"
            className="btn-shimmer group inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white font-extrabold shadow-brand transition"
          >
            <span>Book a Personalized Walkthrough</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </ScrollReveal>
      </main>

      <MarketingFooter />
    </div>
  );
}
