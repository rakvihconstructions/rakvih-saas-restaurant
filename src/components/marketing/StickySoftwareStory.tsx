"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Receipt,
  ChefHat,
  QrCode,
  BarChart3,
} from "lucide-react";

const STORY_STEPS: {
  num: string;
  tag: string;
  title: string;
  desc: string;
  bullets: string[];
  image: string;
  imageAlt: string;
  metricBadge: string;
  captionTitle: string;
  captionSub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    num: "01",
    tag: "Counter Billing",
    title: "3-second GST billing with instant 80mm thermal receipts.",
    desc: "Punch dine-in, takeaway, or delivery orders in three taps with automatic CGST/SGST splits, split/merge tables, and direct ESC/POS printer support.",
    bullets: [
      "Zero-lag keyboard & touch billing",
      "Auto CGST/SGST & FSSAI footer",
      "Existing & New Customer CRM sync",
    ],
    image:
      "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Modern restaurant dining room and open service pass",
    metricBadge: "2.4s Avg Bill · ESC/POS Ready",
    captionTitle: "INV #DP-4082 · Table T4 Settled",
    captionSub: "Auto CGST/SGST split & KOT routed to kitchen",
    icon: Receipt,
  },
  {
    num: "02",
    tag: "Kitchen & Aggregators",
    title: "Direct orders and station-wise kitchen displays.",
    desc: "Every dine-in KOT, QR order, and aggregator ticket flows onto one color-coded kitchen display with prep countdown timers and Rider OTP handoff.",
    bullets: [
      "Auto-route Tandoor, Bar & Main Kitchen",
      "Control availability on your direct menu",
      "Bump to Lobby Token TV automatically",
    ],
    image:
      "https://images.unsplash.com/photo-1790156591384-dbb7c31b0062?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Commercial stainless steel restaurant kitchen with combi ovens and prep counters",
    metricBadge: "3 Kitchen Stations Live",
    captionTitle: "Counter #882 & Direct #109",
    captionSub: "Publish menu availability from your restaurant dashboard",
    icon: ChefHat,
  },
  {
    num: "03",
    tag: "Contactless Dining",
    title: "Table QR ordering with mandatory guest capture & UPI pay.",
    desc: "Download print-ready acrylic table QR tents directly from your admin panel. Guests scan, browse, pay via UPI, and earn loyalty points with zero app download.",
    bullets: [
      "Zero commission direct table orders",
      "Compulsory guest name & phone CRM capture",
      "Live order status tracker on guest phone",
    ],
    image: "/images/hero-slide-3-dining.jpg",
    imageAlt: "Oak restaurant dining table with green QR table-tent card and artisan food",
    metricBadge: "0% Aggregator Fee",
    captionTitle: "Table T7 · Guest QR Checkout",
    captionSub: "Instant UPI settlement + WhatsApp digital receipt",
    icon: QrCode,
  },
  {
    num: "04",
    tag: "Owner Command Center",
    title: "Multi-outlet live sales, recipe costing & offline sync.",
    desc: "Watch branch-wise revenue, food-cost %, and void alerts in real time from anywhere — backed by an offline-first engine that never drops a bill.",
    bullets: [
      "Centralized menu & price push to 50+ outlets",
      "1-click TallyPrime & GSTR-1 exports",
      "Offline local billing queue with auto cloud sync",
    ],
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Multi-outlet flagship restaurant dining hall",
    metricBadge: "+28.4% WoW · Offline Safe",
    captionTitle: "3 Branches Synced · ₹3,49,970 Today",
    captionSub: "Recipe inventory auto-deducted & Tally export ready",
    icon: BarChart3,
  },
];

export function StickySoftwareStory() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    stepRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveIndex(idx);
          }
        },
        { rootMargin: "-38% 0px -42% 0px", threshold: 0.1 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const current = STORY_STEPS[activeIndex] || STORY_STEPS[0];

  return (
    <section className="relative py-20 sm:py-28 bg-white border-b border-[#DCECC9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#247634] mb-2">
            Platform Walkthrough
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2317] tracking-[-0.025em]">
            Built for every shift — from{" "}
            <span className="text-[#2E9240]">morning prep to closing Z-Report.</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#445B4E]">
            Scroll or select any stage to see how DinePulse unifies counter billing, kitchen displays, QR ordering, and multi-branch oversight.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Scrollable Story Steps */}
          <div className="lg:col-span-5 space-y-6 lg:space-y-20 lg:py-6">
            {STORY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === activeIndex;
              return (
                <div
                  key={step.num}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer rounded-3xl p-6 border transition-all duration-500 ${
                    isActive
                      ? "bg-[#F4FAF0] border-[#2E9240] shadow-[0_20px_50px_-18px_rgba(14,51,32,0.22)] lg:translate-x-2"
                      : "bg-white border-[#E4F0DA] opacity-75 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold ${
                        isActive
                          ? "bg-[#0B2919] text-[#8CF29E]"
                          : "bg-[#EFF8E2] text-[#1E7E36]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {step.tag}
                    </span>
                    <span className="text-xs font-extrabold text-[#2E9240]/75 tabular-nums">
                      {step.num} / 04
                    </span>
                  </div>

                  <h3 className="text-xl font-extrabold text-[#0B2317] leading-snug">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#445B4E] leading-relaxed">
                    {step.desc}
                  </p>

                  <div className="mt-4 space-y-2">
                    {step.bullets.map((b) => (
                      <div
                        key={b}
                        className="flex items-center gap-2 text-xs font-bold text-[#132E20]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#2E9240] shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>

                  {/* Mobile inline photographic stage */}
                  <div className="mt-5 lg:hidden relative h-56 rounded-2xl overflow-hidden border border-[#DCECC9]">
                    <img
                      src={step.image}
                      alt={step.imageAlt}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(7,29,18,0) 40%, rgba(7,29,18,0.85) 100%)",
                      }}
                    />
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#38AA4C] text-[10px] font-extrabold mb-1">
                        {step.metricBadge}
                      </span>
                      <p className="text-xs font-extrabold">{step.captionTitle}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Pinned Deep-Emerald Luxury Stage (Desktop) */}
          <div className="hidden lg:block lg:col-span-7 sticky top-28">
            <div
              style={{
                background:
                  "linear-gradient(145deg, #092416 0%, #103A24 55%, #0B2A1A 100%)",
              }}
              className="rounded-[34px] p-5 border border-emerald-400/25 shadow-[0_32px_80px_-20px_rgba(4,20,12,0.5)] space-y-4"
            >
              {/* Stage Stepper Dots */}
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  {STORY_STEPS.map((s, idx) => (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        idx === activeIndex
                          ? "w-10 bg-gradient-to-r from-[#7CE88F] to-[#F8C146]"
                          : "w-2.5 bg-emerald-200/30 hover:bg-emerald-200/55"
                      }`}
                      aria-label={`View ${s.tag}`}
                    />
                  ))}
                </div>
                <span className="text-xs font-extrabold text-[#8CF29E] tabular-nums">
                  {current.num} · {current.tag}
                </span>
              </div>

              {/* Crossfading Real Hospitality Photography Frame */}
              <div className="relative h-[430px] rounded-[24px] overflow-hidden border border-emerald-300/20 bg-[#071D12]">
                {STORY_STEPS.map((step, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <div
                      key={step.num}
                      aria-hidden={!isCurrent}
                      className={`absolute inset-0 transition-all duration-700 ease-out ${
                        isCurrent
                          ? "opacity-100 scale-100 z-10"
                          : "opacity-0 scale-105 z-0 pointer-events-none"
                      }`}
                    >
                      <img
                        src={step.image}
                        alt={step.imageAlt}
                        className={`w-full h-full object-cover ${
                          isCurrent ? "animate-ken-burns" : ""
                        }`}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(7,29,18,0.1) 0%, rgba(7,29,18,0.18) 45%, rgba(7,29,18,0.88) 100%)",
                        }}
                      />
                    </div>
                  );
                })}

                {/* Top-Right Metric Badge */}
                <div className="absolute top-4 right-4 z-20 px-3.5 py-1.5 rounded-full bg-[#092416]/90 backdrop-blur-md border border-emerald-300/30 text-xs font-extrabold text-[#8CF29E] shadow-soft">
                  {current.metricBadge}
                </div>

                {/* Bottom Glass Caption Card */}
                <div
                  key={`story-caption-${current.num}`}
                  className="absolute inset-x-4 bottom-4 z-20 rounded-2xl bg-[#071D12]/90 backdrop-blur-xl border border-emerald-300/25 p-4 shadow-elevated flex items-center justify-between gap-4 animate-fade-up"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-300/25 text-[#7CE88F] flex items-center justify-center shrink-0">
                      <current.icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white truncate">
                        {current.captionTitle}
                      </p>
                      <p className="text-xs font-medium text-emerald-200/75 truncate">
                        {current.captionSub}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/contact"
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] text-xs font-extrabold shadow-brand hover:brightness-105 transition"
                  >
                    Book Demo <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="flex items-center justify-between px-2 pt-1">
                <p className="text-xs font-semibold text-emerald-100/75">
                  See every module tailored to your restaurant format in a live walkthrough
                </p>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#F8C146] hover:text-[#FDE047] transition"
                >
                  <span>Request Trial</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
