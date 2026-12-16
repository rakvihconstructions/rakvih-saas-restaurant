"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Receipt,
  ChefHat,
  Package,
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
    title: "Start service with a clear counter and a ready POS.",
    desc: "Open a dine-in or takeaway bill, find dishes quickly and keep the order together as guests add more. Calculate GST and record the payment received at your counter.",
    bullets: [
      "Dine-in and takeaway billing",
      "GST calculation and printed receipts",
      "Customer details saved through the POS",
    ],
    image:
      "/images/hero-slide-1-pos.png",
    imageAlt: "Restaurant POS software on counter and mobile screens",
    metricBadge: "Counter POS",
    captionTitle: "From first order to final receipt",
    captionSub: "Menu, tables and billing in one workspace",
    icon: Receipt,
  },
  {
    num: "02",
    tag: "Kitchen & Service",
    title: "Keep the kitchen and floor working from the same order.",
    desc: "Send orders from the counter or waiter app to the kitchen display. Follow preparation and ready status so your team can see what needs attention during a busy service.",
    bullets: [
      "Waiter orders linked to restaurant tables",
      "Kitchen tickets with preparation status",
      "Ready orders on the counter token display",
    ],
    image:
      "/images/hero-slide-3-dining.jpg",
    imageAlt: "Restaurant dining and table service setting",
    metricBadge: "Kitchen Display & Waiter App",
    captionTitle: "Order taken. Kitchen informed.",
    captionSub: "A shared view of the next dish to prepare",
    icon: ChefHat,
  },
  {
    num: "03",
    tag: "Stock & Preparation",
    title: "Give every dish a recipe and every ingredient a record.",
    desc: "Maintain ingredients, link recipes to menu items and receive purchases into stock. Record wastage and review stock movement to plan the next round of preparation.",
    bullets: [
      "Ingredient stock and recipe quantities",
      "Supplier and purchase records",
      "Stock deductions and wastage tracking",
    ],
    image: "/images/hero-slide-2-ordering.png",
    imageAlt: "Restaurant software workspace for managing menu and operations",
    metricBadge: "Inventory & Purchasing",
    captionTitle: "Prepare with a clearer stock picture",
    captionSub: "Keep purchases, recipes and wastage together",
    icon: Package,
  },
  {
    num: "04",
    tag: "Owner Reports & Closing",
    title: "Finish the shift with recorded sales and a closing report.",
    desc: "Review bills, payment methods and GST from the owner dashboard. Reconcile the counter at day closing and use the Z-report to understand the sales recorded during the shift.",
    bullets: [
      "Sales and GST reports for your restaurant",
      "Payment totals and cash reconciliation",
      "Day closing and Z-report records",
    ],
    image:
      "/images/hero-slide-1-pos.png",
    imageAlt: "Restaurant management software across counter and owner devices",
    metricBadge: "Owner Dashboard",
    captionTitle: "A clearer view at the end of service",
    captionSub: "Recorded sales, payment totals and closing records",
    icon: BarChart3,
  },
];

export function StickySoftwareStory() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let observers: IntersectionObserver[] = [];
    const observeSteps = () => {
      observers.forEach((observer) => observer.disconnect());
      // Vertical percentage root margins use viewport width. Use pixels so
      // the active band stays in the viewport on wide desktop screens too.
      const rootMargin = `-${Math.round(window.innerHeight * 0.32)}px 0px -${Math.round(window.innerHeight * 0.4)}px 0px`;
      observers = stepRefs.current.flatMap((element, index) => {
        if (!element) return [];
        const observer = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) setActiveIndex(index);
        }, { rootMargin, threshold: 0.1 });
        observer.observe(element);
        return [observer];
      });
    };
    observeSteps();
    window.addEventListener("resize", observeSteps);
    return () => {
      observers.forEach((observer) => observer.disconnect());
      window.removeEventListener("resize", observeSteps);
    };
  }, []);

  const current = STORY_STEPS[activeIndex] || STORY_STEPS[0];

  return (
    <section id="tour" className="scroll-mt-20 relative py-20 sm:py-28 bg-white border-b border-[#DCECC9]">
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
            Scroll or select a stage to explore how Rakvih Software brings counter billing, kitchen service, ingredient stock and owner reports into your restaurant workspace.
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
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setActiveIndex(idx);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  aria-label={`Explore ${step.tag}`}
                  className={`cursor-pointer rounded-3xl p-6 border transition-all duration-500 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#247634] ${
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
                      aria-pressed={idx === activeIndex}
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
                      className={`absolute inset-0 transition-all duration-700 ease-out motion-reduce:transition-none ${
                        isCurrent
                          ? "opacity-100 scale-100 z-10"
                          : "opacity-0 scale-105 z-0 pointer-events-none"
                      }`}
                    >
                      <img
                        src={step.image}
                        alt={step.imageAlt}
                        className={`w-full h-full object-cover ${
                          isCurrent ? "animate-ken-burns motion-reduce:animate-none" : ""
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
                  className="absolute inset-x-4 bottom-4 z-20 rounded-2xl bg-[#071D12]/90 backdrop-blur-xl border border-emerald-300/25 p-4 shadow-elevated flex items-center justify-between gap-4 animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100"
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
                    Contact us <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="flex items-center justify-between px-2 pt-1">
                <p className="text-xs font-semibold text-emerald-100/75">
                  Explore the tools that fit your restaurant and team.
                </p>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#F8C146] hover:text-[#FDE047] transition"
                >
                  <span>View plans</span>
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
