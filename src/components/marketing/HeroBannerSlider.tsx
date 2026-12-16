"use client";
import {useSiteSettings} from "@/lib/useSiteSettings";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Printer,
  QrCode,
  TrendingUp,
  Wifi,
  CheckCircle2,
} from "lucide-react";
import { AnimatedCounter } from "./ScrollMotion";

interface HeroSlide {
  id: string;
  num: string;
  label: string;
  mobileLabel: string;
  shortSub: string;
  badge: string;
  mobileBadge: string;
  image: string;
  imageAlt: string;
  fit: "contain" | "cover";
  titlePrefix: string;
  titleHighlight: string;
  titleGold: string;
  subtitle: string;
  secondaryCta: { label: string; href: string };
  footerLeftTitle: string;
  footerLeftSub: string;
  footerRightMetric: string;
  footerRightTag: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "dashboard",
    num: "01",
    label: "Restaurant Management Software",
    mobileLabel: "Rakvih Software",
    shortSub: "Counter, kitchen and owner tools",
    badge: "Restaurant POS and Management Software",
    mobileBadge: "Restaurant Management Software",
    image: "/images/hero-slide-1-pos.png",
    imageAlt: "Rakvih restaurant software on desktop and mobile screens",
    fit: "contain",
    titlePrefix: "Restaurant software for ",
    titleHighlight: "everyday",
    titleGold: "operations.",
    subtitle:
      "Sell and serve with a restaurant workspace for GST billing, table service, kitchen tickets, staff and reports.",
    secondaryCta: { label: "View plans and pricing", href: "/pricing" },
    footerLeftTitle: "Your restaurant workspace",
    footerLeftSub: "Counter POS, kitchen display and owner dashboard",
    footerRightMetric: "POS",
    footerRightTag: "Billing software",
  },
  {
    id: "billing",
    num: "02",
    label: "Counter Billing and Tables",
    mobileLabel: "POS Billing",
    shortSub: "Dine-in and takeaway billing",
    badge: "Billing and Table Management",
    mobileBadge: "POS and Tables",
    image: "/images/hero-slide-2-ordering.png",
    imageAlt: "Restaurant POS terminal with receipt printer",
    fit: "contain",
    titlePrefix: "From the first order to ",
    titleHighlight: "the final",
    titleGold: "bill.",
    subtitle:
      "Record orders, calculate GST, manage running table bills and keep customer details entered at the counter.",
    secondaryCta: { label: "See billing features", href: "/features" },
    footerLeftTitle: "Made for restaurant service",
    footerLeftSub: "Bills, payment records and receipts",
    footerRightMetric: "GST",
    footerRightTag: "Billing and reports",
  },
  {
    id: "kitchen",
    num: "03",
    label: "Waiter and Kitchen Screens",
    mobileLabel: "Kitchen Screens",
    shortSub: "Orders your team can follow",
    badge: "Waiter App and Kitchen Display",
    mobileBadge: "Team Operations",
    image: "/images/hero-slide-3-dining.jpg",
    imageAlt: "Restaurant table and counter software",
    fit: "cover",
    titlePrefix: "Keep your counter and ",
    titleHighlight: "kitchen",
    titleGold: "connected.",
    subtitle:
      "Give waiters and kitchen staff their own screens. Follow preparation, table status and pickup tokens throughout service.",
    secondaryCta: { label: "Compare plans", href: "/pricing" },
    footerLeftTitle: "One team, clear order status",
    footerLeftSub: "Waiter orders, preparation and pickup",
    footerRightMetric: "KDS",
    footerRightTag: "Kitchen display",
  },
];

export function HeroBannerSlider() {
  const [slides, setSlides] = useState<(HeroSlide & { mobileImage?: string })[]>(HERO_SLIDES);
  const [activeSlide, setActiveSlide] = useState(0);
  const [prevSlide, setPrevSlide] = useState<number | null>(null);
  const [progressKey, setProgressKey] = useState(0);
  const settings=useSiteSettings();
  const activeRef = useRef(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const cmsSlides=settings.hero_slides;
    if(!Array.isArray(cmsSlides)||!cmsSlides.length)return;
        setSlides(
          HERO_SLIDES.map((def, idx) => {
            const ov = cmsSlides[idx] || {};
            return {
              ...def,
              badge: ov.badge || def.badge,
              titlePrefix: ov.titlePrefix ?? def.titlePrefix,
              titleHighlight: ov.titleHighlight ?? def.titleHighlight,
              titleGold: ov.titleGold ?? def.titleGold,
              subtitle: ov.subtitle || def.subtitle,
              image: ov.desktopImage || def.image,
              mobileImage: ov.mobileImage || ov.desktopImage || def.image,
            };
          }),
        );
  }, [settings.hero_slides]);

  const transitionTo = (nextIdx: number) => {
    if (nextIdx === activeRef.current) return;
    setPrevSlide(activeRef.current);
    activeRef.current = nextIdx;
    setActiveSlide(nextIdx);
    setProgressKey((k) => k + 1);
  };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const next = (activeRef.current + 1) % slides.length;
      setPrevSlide(activeRef.current);
      activeRef.current = next;
      setActiveSlide(next);
      setProgressKey((k) => k + 1);
    }, 3800);
    return () => clearInterval(timer);
  }, [progressKey, slides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 35) return;
    if (delta < 0) {
      transitionTo((activeSlide + 1) % slides.length);
    } else {
      transitionTo((activeSlide - 1 + slides.length) % slides.length);
    }
  };

  const slide = slides[activeSlide] || HERO_SLIDES[0];
  const SlideIcon = activeSlide === 0 ? TrendingUp : activeSlide === 1 ? Printer : QrCode;

  const renderBannerStage = (isMobileStage = false) => (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="rounded-3xl sm:rounded-[32px] bg-white/[0.08] backdrop-blur-xl border border-emerald-300/25 p-2 sm:p-3.5 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.65)] ring-1 ring-white/10"
    >
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/10] rounded-2xl sm:rounded-[24px] overflow-hidden bg-gradient-to-br from-[#F7FCF2] via-white to-[#EDF8E4] border border-white/20">
        {slides.map((s, idx) => {
          const isCurrent = idx === activeSlide;
          const isLeaving = idx === prevSlide && idx !== activeSlide;
          if (!isCurrent && !isLeaving) return null;
          const imgSrc = isMobileStage ? s.mobileImage || s.image : s.image;

          return (
            <div
              key={`${s.id}-${isCurrent ? `in-${progressKey}` : `out-${progressKey}`}`}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 ${
                isCurrent
                  ? prevSlide === null
                    ? "z-20"
                    : "z-20 animate-hero-slide-in"
                  : "z-10 animate-hero-slide-out pointer-events-none"
              }`}
            >
              <img
                src={imgSrc}
                alt={s.imageAlt}
                className={`w-full h-full ${
                  s.fit === "cover" ? "object-cover object-center" : "object-contain object-center p-1 sm:p-0"
                }`}
              />
            </div>
          );
        })}

        {/* Top-Left Live Status Pill */}
        <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-30 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-[#092416]/90 backdrop-blur-md border border-emerald-300/30 text-[9.5px] sm:text-xs font-extrabold text-[#8CF29E] shadow-soft">
          <Wifi className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#6CE082] shrink-0" />
          <span>Offline-First · GST</span>
        </div>

        {/* Top-Right Slide Counter Pill */}
        <div className="absolute top-2 right-2 sm:top-4 sm:right-4 z-30 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[#092416]/90 backdrop-blur-md border border-white/15 text-white text-[9.5px] sm:text-xs font-extrabold tabular-nums">
          {slide.num} / 03
        </div>
      </div>

      {/* Clean Docked Dark-Glass Telemetry Bar */}
      <div
        key={`footer-${slide.id}`}
        className="mt-2 sm:mt-3 rounded-2xl bg-[#071D12]/85 border border-emerald-300/20 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3 animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 text-[#7CE88F] flex items-center justify-center shrink-0">
            <SlideIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11.5px] sm:text-sm font-extrabold text-white truncate">
              {slide.footerLeftTitle}
            </p>
            <p className="text-[10px] sm:text-xs font-medium text-emerald-200/75 truncate">
              {slide.footerLeftSub}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0 tabular-nums">
          <p className="text-xs sm:text-base font-extrabold text-[#F8C146]">{slide.footerRightMetric}</p>
          <p className="text-[9.5px] sm:text-[10px] font-extrabold text-[#7CE88F] inline-flex items-center gap-1 justify-end">
            <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            {slide.footerRightTag}
          </p>
        </div>
      </div>

      {/* MOBILE-ONLY SLEEK HORIZONTAL SLIDE SWITCHER (Swipe + Tap Pills) */}
      <div className="mt-2.5 flex lg:hidden items-center gap-1.5">
        <button
          type="button"
          onClick={() => transitionTo((activeSlide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous slide"
          className="w-8 h-9 rounded-xl bg-white/[0.08] border border-emerald-300/20 text-emerald-100 flex items-center justify-center shrink-0 active:scale-95 transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 grid grid-cols-3 gap-1.5">
          {HERO_SLIDES.map((s, idx) => {
            const isActive = idx === activeSlide;
            return (
              <button
                key={`mob-${s.id}`}
                type="button"
                onClick={() => transitionTo(idx)}
                className={`relative overflow-hidden py-2 px-1.5 rounded-xl border text-center transition-all ${
                  isActive
                    ? "bg-white/[0.16] border-[#6CE082]/60 text-white shadow-sm"
                    : "bg-white/[0.04] border-emerald-300/15 text-emerald-100/70"
                }`}
              >
                <span className="block text-[10px] font-extrabold truncate">
                  <span className={isActive ? "text-[#F8C146]" : "text-[#6CE082]"}>{s.num}</span>{" "}
                  {s.mobileLabel}
                </span>
                {isActive && (
                  <span
                    key={`mprog-${progressKey}`}
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#7CE88F] to-[#F8C146] animate-slide-progress"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => transitionTo((activeSlide + 1) % HERO_SLIDES.length)}
          aria-label="Next slide"
          className="w-8 h-9 rounded-xl bg-white/[0.08] border border-emerald-300/20 text-emerald-100 flex items-center justify-center shrink-0 active:scale-95 transition"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <section
      style={{
        background:
          "radial-gradient(circle at 80% 18%, rgba(57,169,75,0.28) 0%, transparent 45%), radial-gradient(circle at 12% 85%, rgba(245,176,37,0.12) 0%, transparent 40%), linear-gradient(135deg, #071D12 0%, #0E3320 52%, #13442A 100%)",
      }}
      className="home-banner relative overflow-hidden text-white pt-5 pb-7 sm:py-10 lg:py-12 border-b border-emerald-400/20"
    >
      {/* Architectural Emerald Aurora & Subtle Precision Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-8%] w-[520px] h-[520px] rounded-full bg-[#39A94B]/20 blur-3xl animate-aurora"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-[-6%] w-[420px] h-[420px] rounded-full bg-[#63C24B]/15 blur-3xl animate-aurora-slow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage: "radial-gradient(rgba(155,217,102,0.55) 0.85px, transparent 0.85px)",
          backgroundSize: "26px 26px",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-11 items-center">
          {/* LEFT EDITORIAL COLUMN */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-5">
            <div className="animate-enter-left motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-emerald-300/25 text-[#A7F3B5] text-[11px] sm:text-xs font-extrabold shadow-soft max-w-full">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6CE082] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6CE082]" />
                </span>
                <span className="sm:hidden">{slide.mobileBadge}</span>
                <span className="hidden sm:inline truncate">{slide.badge}</span>
              </div>
            </div>

            {/* Responsive Headline + Subtitle */}
            <div className="animate-enter-left-1 motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none space-y-2.5 sm:space-y-3 text-center lg:text-left">
              <div className="lg:min-h-[112px] flex items-center justify-center lg:justify-start">
                <h1
                  key={`title-${slide.id}`}
                  className="text-[30px] leading-[1.1] sm:text-5xl lg:text-[50px] font-extrabold text-white tracking-[-0.03em] lg:leading-[1.06] animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
                >
                  {slide.titlePrefix}
                  <span className="bg-gradient-to-r from-[#9BD966] via-[#63C24B] to-[#C8EA9E] bg-clip-text text-transparent">
                    {slide.titleHighlight}
                  </span>{" "}
                  <span className="text-[#F8C146]">{slide.titleGold}</span>
                </h1>
              </div>

              <div className="lg:min-h-[68px] flex items-start justify-center lg:justify-start">
                <p
                  key={`sub-${slide.id}`}
                  className="text-[13.5px] sm:text-[16px] text-emerald-100/85 leading-relaxed max-w-xl animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
                >
                  {slide.subtitle}
                </p>
              </div>
            </div>

            {/* MOBILE-FIRST BANNER STAGE (Appears right below Headline/Subtitle on phones & tablets) */}
            <div className="banner-media lg:hidden pt-1">{renderBannerStage(true)}</div>

            {/* Primary & Secondary Action Buttons */}
            <div className="animate-enter-left-2 motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none grid grid-cols-1 sm:flex sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-1">
              <a
                href="/#tour"
                className="demo-link btn-shimmer group inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 rounded-full font-extrabold text-sm sm:text-base hover:-translate-y-0.5 transition duration-200"
              >
                <span>View demo</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
              <Link
                href={slide.secondaryCta.href}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-emerald-200/25 text-white font-extrabold text-sm sm:text-base backdrop-blur-sm hover:-translate-y-0.5 transition duration-200"
              >
                <span>{slide.secondaryCta.label}</span>
              </Link>
            </div>

            {/* DESKTOP-ONLY Frosted Emerald 3-Slide Vertical Stack Controls */}
            <div className="hidden lg:flex animate-enter-left-3 motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none items-stretch gap-2.5 pt-1">
              <div className="flex-1 grid grid-cols-1 gap-1.5">
                {HERO_SLIDES.map((s, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => transitionTo(idx)}
                      className={`relative overflow-hidden w-full px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all duration-200 ${
                        isActive
                          ? "bg-white/[0.14] text-white border-[#6CE082]/50 shadow-[0_8px_24px_-8px_rgba(46,146,64,0.45)] backdrop-blur-md"
                          : "bg-white/[0.04] text-emerald-100/80 border-emerald-300/15 hover:bg-white/[0.09]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 relative z-10">
                        <span
                          className={`text-[11px] font-extrabold tabular-nums ${
                            isActive ? "text-[#F8C146]" : "text-[#6CE082]"
                          }`}
                        >
                          {s.num}
                        </span>
                        <span className="text-xs font-extrabold truncate">{s.label}</span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold truncate relative z-10 ${
                          isActive ? "text-emerald-100/90" : "text-emerald-200/55"
                        }`}
                      >
                        {s.shortSub}
                      </span>
                      {isActive && (
                        <span
                          key={`prog-${progressKey}`}
                          className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#7CE88F] to-[#F8C146] animate-slide-progress"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Up / Down Controls */}
              <div className="flex flex-col justify-between gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => transitionTo((activeSlide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                  aria-label="Previous slide"
                  className="flex-1 w-9 rounded-2xl bg-white/[0.07] border border-emerald-300/20 text-emerald-100 flex items-center justify-center hover:bg-white/[0.15] transition"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => transitionTo((activeSlide + 1) % HERO_SLIDES.length)}
                  aria-label="Next slide"
                  className="flex-1 w-9 rounded-2xl bg-white/[0.07] border border-emerald-300/20 text-emerald-100 flex items-center justify-center hover:bg-white/[0.15] transition"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP RIGHT HERO BANNER STAGE */}
          <div className="banner-media hidden lg:block lg:col-span-6 animate-enter-right motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none">
            {renderBannerStage()}
          </div>
        </div>
      </div>
    </section>
  );
}
