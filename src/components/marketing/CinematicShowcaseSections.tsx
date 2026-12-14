"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  ShoppingCart,
  Users,
  Utensils,
  ShoppingBag,
  Truck,
  LayoutGrid,
  Printer,
  Sparkles,
  Receipt,
} from "lucide-react";
import {
  ImageRevealFrame,
  MouseTiltStage,
  ScrollParallaxTrack,
  ScrollReveal,
} from "./ScrollMotion";

export function CinematicShowcaseSections() {
  const [activeOrderMode, setActiveOrderMode] = useState<
    "Dine-In" | "Takeaway" | "Table 2" | "Delivery"
  >("Dine-In");
  const [tikkaQty, setTikkaQty] = useState(2);
  const [naanQty, setNaanQty] = useState(3);

  const subtotal = tikkaQty * 320 + naanQty * 75;
  const gst = Math.round(subtotal * 0.05);
  const grandTotal = subtotal + gst;

  return (
    <div className="space-y-0">
      {/* =================================================================== */}
      {/* SECTION 1: UNIFIED COUNTER & OWNER COMMAND ECOSYSTEM                */}
      {/* =================================================================== */}
      <section
        style={{
          background:
            "linear-gradient(135deg, #F5FBF0 0%, #FFFFFF 50%, #EDF8EC 100%)",
        }}
        className="relative py-20 sm:py-28 overflow-hidden border-b border-[#DCECC9]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-0 w-[460px] h-[460px] rounded-full bg-[#DCF1BC]/55 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* LEFT EDITORIAL CONTENT */}
            <ScrollReveal direction="right" className="lg:col-span-5 space-y-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0C2B1B] text-[#8CF29E] border border-[#2E9240]/35 text-xs font-extrabold shadow-soft">
                <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" />
                Unified Desktop + Mobile Ecosystem
              </span>

              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0B2317] tracking-[-0.025em] leading-[1.1]">
                Manage counter billing &amp;{" "}
                <span className="text-[#247634]">floor operations</span> in one synced flow.
              </h2>

              <p className="text-sm sm:text-base text-[#445B4E] leading-relaxed">
                Your cashier terminal, captain waiter phones, and owner mobile portal share one real-time cloud engine. Track gross revenue, completed vs. preparing KOTs, and repeat guest profiles from any branch.
              </p>

              <div className="space-y-3 pt-1">
                {[
                  "Real-time Today's Sales, Total Orders & Active Customer KPIs",
                  "Instant tableside Captain & QR orders synced straight to kitchen KOTs",
                  "Cloud storage with role-based access and optional two-step sign-in",
                ].map((pt) => (
                  <div
                    key={pt}
                    className="flex items-start gap-2.5 text-sm font-semibold text-[#132E20]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#2E9240] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/contact"
                  className="btn-shimmer group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#0F3823] via-[#1C5E3A] to-[#2E9240] text-white text-sm font-extrabold shadow-brand hover:-translate-y-0.5 transition"
                >
                  <span>Book a Free Demo</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/features"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#C6E2B3] text-[#174C23] text-sm font-extrabold hover:bg-[#EFF8E2] transition"
                >
                  All Features
                </Link>
              </div>
            </ScrollReveal>

            {/* RIGHT EDITORIAL PHOTO + SIGNATURE DEEP-EMERALD TELEMETRY CARD */}
            <div className="lg:col-span-7">
              <MouseTiltStage intensity={6} className="relative">
                {({ rx, ry }) => (
                  <div
                    className="relative mx-auto max-w-[640px]"
                    style={{
                      transform: `rotateX(${rx}deg) rotateY(${ry}deg)`,
                      transformStyle: "preserve-3d",
                      transition: "transform 180ms ease-out",
                    }}
                  >
                    <ImageRevealFrame
                      src="/images/hero-slide-3-dining.jpg"
                      alt="Sunlit oak restaurant table with QR stand, Indian dishes, espresso, and counter tablet stand"
                      className="h-[340px] sm:h-[420px] rounded-[28px] border-2 border-[#C8E4B6] shadow-elevated bg-white"
                    >
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(7,29,18,0.05) 0%, rgba(7,29,18,0.45) 100%)",
                        }}
                      />
                    </ImageRevealFrame>

                    {/* Overlapping Signature Deep-Emerald Live Telemetry Card */}
                    <div
                      className="relative sm:absolute sm:-bottom-8 sm:right-6 z-20 mt-4 sm:mt-0 sm:w-[400px] rounded-2xl bg-[#092416]/95 backdrop-blur-xl border border-emerald-300/25 p-4 shadow-[0_28px_65px_-14px_rgba(4,20,12,0.55)] space-y-3 text-white"
                      style={{
                        transform: `translate3d(${ry * 1.4}px, ${rx * -1.1}px, 32px)`,
                      }}
                    >
                      <div className="flex items-center justify-between border-b border-emerald-300/15 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#6CE082]" />
                          <span className="text-xs font-extrabold text-white">
                            Koramangala Flagship · Live Sync
                          </span>
                        </div>
                        <span className="text-[11px] font-extrabold text-[#7CE88F] bg-emerald-400/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-full">
                          Online
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 tabular-nums">
                        <div className="rounded-xl bg-white/[0.06] border border-emerald-300/15 p-2.5">
                          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-200/75">
                            <TrendingUp className="w-3 h-3 text-[#6CE082]" />
                            Sales
                          </div>
                          <p className="text-sm font-extrabold text-white mt-0.5">
                            ₹1,48,650
                          </p>
                          <p className="text-[10px] font-extrabold text-[#7CE88F]">+18%</p>
                        </div>
                        <div className="rounded-xl bg-white/[0.06] border border-emerald-300/15 p-2.5">
                          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-200/75">
                            <ShoppingCart className="w-3 h-3 text-[#6CE082]" />
                            Orders
                          </div>
                          <p className="text-sm font-extrabold text-white mt-0.5">342</p>
                          <p className="text-[10px] font-extrabold text-[#7CE88F]">+12%</p>
                        </div>
                        <div className="rounded-xl bg-amber-400/10 border border-amber-300/25 p-2.5">
                          <div className="flex items-center gap-1 text-[10px] font-bold text-amber-200/85">
                            <Users className="w-3 h-3 text-[#F8C146]" />
                            Guests
                          </div>
                          <p className="text-sm font-extrabold text-white mt-0.5">1,250</p>
                          <p className="text-[10px] font-extrabold text-[#F8C146]">CRM Sync</p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between py-1 border-b border-emerald-300/10">
                          <span className="font-semibold text-emerald-50">#1048 · Paneer Tikka + Naan</span>
                          <span className="font-extrabold text-[#7CE88F]">₹680 · Settled</span>
                        </div>
                        <div className="flex items-center justify-between py-1">
                          <span className="font-semibold text-emerald-50">#1049 · Dum Biryani Combo</span>
                          <span className="font-extrabold text-[#F8C146]">₹540 · Preparing</span>
                        </div>
                      </div>
                    </div>

                    {/* Top-Left Inset Secondary Hospitality Photo */}
                    <div
                      className="hidden sm:block absolute -top-6 -left-6 z-20 w-44 h-28 rounded-2xl overflow-hidden border-2 border-white shadow-elevated"
                      style={{
                        transform: `translate3d(${ry * -1.4}px, ${rx * 1.2}px, 28px)`,
                      }}
                    >
                      <img
                        src="https://images.unsplash.com/photo-1757947361992-c76fe234ed47?auto=format&fit=crop&w=600&q=80"
                        alt="Artisan bakery pastry display and espresso bar counter"
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <span className="absolute bottom-1.5 left-1.5 px-2.5 py-0.5 rounded-full bg-[#092416]/90 text-[10px] font-extrabold text-[#8CF29E] shadow-xs">
                        3 Outlets Synced
                      </span>
                    </div>
                  </div>
                )}
              </MouseTiltStage>
            </div>
          </div>
        </div>
      </section>

      {/* SIGNATURE DEEP-EMERALD CAPABILITY SCROLL TRACK */}
      <div
        style={{
          background: "linear-gradient(90deg, #082014 0%, #0F3421 50%, #082014 100%)",
        }}
        className="py-6 border-b border-emerald-400/20 space-y-2.5 overflow-hidden"
      >
        <ScrollParallaxTrack
          dark
          direction={1}
          items={[
            "2.8s GST Billing",
            "80mm ESC/POS Thermal Print",
            "QR Table Ordering",
            "Station-Wise KDS",
            "Direct Storefront Orders",
            "Multi-Outlet Live P&L",
          ]}
        />
        <ScrollParallaxTrack
          dark
          direction={-1}
          items={[
            "Offline-First Local Sync",
            "Automated CGST & SGST",
            "Dynamic UPI QR Settlement",
            "Recipe Raw-Material Deduction",
            "Cashier & Captain PIN Locks",
            "TallyPrime Ready Exports",
          ]}
        />
      </div>

      {/* =================================================================== */}
      {/* SECTION 2: INTERACTIVE POS BILLING TERMINAL + REAL COUNTER PHOTO    */}
      {/* =================================================================== */}
      <section
        style={{
          background:
            "linear-gradient(135deg, #FFFFFF 0%, #F4FAF0 55%, #EAF6EC 100%)",
        }}
        className="relative py-20 sm:py-28 overflow-hidden border-b border-[#DCECC9]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 -right-28 w-[420px] h-[420px] rounded-full bg-[#DCF1BC]/45 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* LEFT INTERACTIVE COUNTER SANDBOX + HOSPITALITY PHOTO */}
            <div className="lg:col-span-7 order-2 lg:order-1">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                {/* Real Hospitality Backdrop Card */}
                <div className="md:col-span-5 relative rounded-[26px] overflow-hidden border-2 border-[#CFE4BE] shadow-elevated min-h-[260px]">
                  <ImageRevealFrame
                    src="https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=85"
                    alt="Bustling restaurant dining room and service counter"
                    className="h-full min-h-[260px]"
                  >
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(7,29,18,0.06) 0%, rgba(7,29,18,0.85) 100%)",
                      }}
                    />
                    <div className="absolute bottom-4 left-4 right-4 text-white space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#38AA4C] text-[10px] font-extrabold uppercase tracking-wider">
                        <Receipt className="w-3 h-3" /> Live Counter Test
                      </span>
                      <p className="text-sm font-extrabold leading-snug">
                        Switch order channels or adjust dish quantities to preview live GST billing.
                      </p>
                    </div>
                  </ImageRevealFrame>
                </div>

                {/* Interactive Real-Time Billing Card with Deep-Emerald Header Strip */}
                <div className="md:col-span-7 rounded-[26px] bg-white border border-[#CBE4B8] shadow-[0_24px_60px_-18px_rgba(11,39,25,0.18)] overflow-hidden flex flex-col justify-between">
                  <div className="bg-gradient-to-r from-[#0B2A1A] to-[#15462C] px-5 py-3.5 flex items-center justify-between text-white">
                    <span className="text-xs font-extrabold">
                      Counter Terminal · INV #4082
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#6CE082]/20 border border-[#6CE082]/35 text-[#8CF29E] text-[10px] font-extrabold">
                      GST 5% Active
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { name: "Dine-In", icon: Utensils },
                          { name: "Takeaway", icon: ShoppingBag },
                          { name: "Table 2", icon: LayoutGrid },
                          { name: "Delivery", icon: Truck },
                        ] as const
                      ).map((mode) => {
                        const Icon = mode.icon;
                        const active = activeOrderMode === mode.name;
                        return (
                          <button
                            key={mode.name}
                            type="button"
                            onClick={() => setActiveOrderMode(mode.name)}
                            className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[11px] font-extrabold transition ${
                              active
                                ? "bg-[#0C2B1B] text-[#8CF29E] border-[#0C2B1B] shadow-xs"
                                : "bg-[#F6FBF0] text-[#2C4736] border-[#DCECC9] hover:bg-[#EAF6DD]"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{mode.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Interactive Items */}
                    <div className="space-y-2.5">
                      <div className="p-3 rounded-2xl bg-[#F6FBF0] border border-[#DFEDD3] flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#0B2317]">
                            Smoked Paneer Tikka
                          </p>
                          <p className="text-[11px] font-bold text-[#247634] tabular-nums">
                            ₹320 × {tikkaQty} = ₹{(320 * tikkaQty).toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTikkaQty((q) => Math.max(1, q - 1))}
                            className="w-7 h-7 rounded-lg bg-white border border-[#CFE4BE] text-sm font-extrabold text-[#0B2317] hover:bg-[#ECF9E6] transition"
                            aria-label="Decrease Paneer Tikka quantity"
                          >
                            -
                          </button>
                          <span className="w-5 text-center text-xs font-extrabold tabular-nums">
                            {tikkaQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTikkaQty((q) => q + 1)}
                            className="w-7 h-7 rounded-lg bg-[#2E9240] text-white text-sm font-extrabold hover:bg-[#247634] transition"
                            aria-label="Increase Paneer Tikka quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#F6FBF0] border border-[#DFEDD3] flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#0B2317]">
                            Burnt Garlic Butter Naan
                          </p>
                          <p className="text-[11px] font-bold text-[#247634] tabular-nums">
                            ₹75 × {naanQty} = ₹{(75 * naanQty).toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNaanQty((q) => Math.max(0, q - 1))}
                            className="w-7 h-7 rounded-lg bg-white border border-[#CFE4BE] text-sm font-extrabold text-[#0B2317] hover:bg-[#ECF9E6] transition"
                            aria-label="Decrease Butter Naan quantity"
                          >
                            -
                          </button>
                          <span className="w-5 text-center text-xs font-extrabold tabular-nums">
                            {naanQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setNaanQty((q) => q + 1)}
                            className="w-7 h-7 rounded-lg bg-[#2E9240] text-white text-sm font-extrabold hover:bg-[#247634] transition"
                            aria-label="Increase Butter Naan quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* GST & Settlement Footer */}
                    <div className="pt-3 border-t border-[#E6F1DD] space-y-2 text-xs tabular-nums">
                      <div className="flex justify-between text-[#546B5D] font-semibold">
                        <span>Subtotal ({activeOrderMode})</span>
                        <span className="font-bold text-[#0B2317]">₹{subtotal.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between text-[#546B5D] font-semibold">
                        <span>CGST (2.5%) + SGST (2.5%)</span>
                        <span className="font-bold text-[#0B2317]">₹{gst.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-[#CBE4B8]">
                        <span className="text-sm font-extrabold text-[#0B2317]">Grand Total</span>
                        <span className="text-lg font-extrabold text-[#247634]">
                          ₹{grandTotal.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <Link
                        href="/contact"
                        className="btn-shimmer mt-1 w-full py-2.5 rounded-full bg-gradient-to-r from-[#0F3823] via-[#1C5E3A] to-[#2E9240] text-white text-xs font-extrabold text-center block shadow-brand hover:brightness-110 transition"
                      >
                        Request Free POS Trial →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT EDITORIAL CONTENT */}
            <ScrollReveal direction="left" className="lg:col-span-5 order-1 lg:order-2 space-y-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFF6DF] border border-[#F2D179] text-[#9A5800] text-xs font-extrabold">
                <Printer className="w-3.5 h-3.5" />
                3-Second Counter Billing &amp; Thermal Print
              </span>

              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0B2317] tracking-[-0.025em] leading-[1.1]">
                Dine-In, Takeaway &amp; Delivery billed{" "}
                <span className="text-[#247634]">effortlessly.</span>
              </h2>

              <p className="text-sm sm:text-base text-[#445B4E] leading-relaxed">
                Switch seamlessly between Dine-In tables, Takeaway tokens, and Delivery orders without leaving the billing screen. Click the order modes or dish quantities on the interactive card to preview real-time GST calculation.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {[
                  { label: "Avg. Bill Speed", val: "2.8 sec", tone: "bg-[#ECF9E6] text-[#175C29]" },
                  { label: "Thermal Printers", val: "80mm ESC/POS", tone: "bg-[#0C2B1B] text-[#8CF29E]" },
                  { label: "Tax Compliance", val: "CGST + SGST", tone: "bg-[#FFF6DF] text-[#9A5800]" },
                  { label: "Offline Queue", val: "100% Synced", tone: "bg-[#E6F4FE] text-[#0B6BA8]" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl bg-white border border-[#DCECC9] p-3.5 shadow-soft"
                  >
                    <p className="text-[11px] font-bold text-[#546B5D]">{stat.label}</p>
                    <p className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-xs font-extrabold ${stat.tone}`}>
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/contact"
                  className="btn-shimmer group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#0F3823] via-[#1C5E3A] to-[#2E9240] text-white text-sm font-extrabold shadow-brand hover:-translate-y-0.5 transition"
                >
                  <span>Request Free Demo</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#C6E2B3] text-[#174C23] text-sm font-extrabold hover:bg-[#EFF8E2] transition"
                >
                  Book Hardware Demo
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </div>
  );
}
