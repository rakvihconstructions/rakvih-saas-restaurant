"use client";

import React from "react";
import {
  Receipt,
  Printer,
  CheckCircle2,
  ChefHat,
  QrCode,
  WifiOff,
  CloudUpload,
  TrendingUp,
  Layers,
  Smartphone,
  Clock,
  Sparkles,
  Store,
  CreditCard,
  BellRing,
  Utensils,
} from "lucide-react";

export type SoftwareVisualVariant =
  | "pos-billing"
  | "fine-dine"
  | "qsr-kiosk"
  | "cafe-qr"
  | "cloud-kds"
  | "multi-outlet"
  | "inventory-recipe"
  | "offline-sync";

interface SoftwareVisualProps {
  variant: SoftwareVisualVariant;
  className?: string;
}

/**
 * Ultra-crisp, zero-human Restaurant POS Software & Billing UI visuals
 * matching DinePulse pastel mint-lime, leaf-green & warm-gold aesthetic.
 */
export function SoftwareVisual({ variant, className = "" }: SoftwareVisualProps) {
  switch (variant) {
    case "pos-billing":
      return <PosBillingVisual className={className} />;
    case "fine-dine":
      return <FineDineFloorVisual className={className} />;
    case "qsr-kiosk":
      return <QsrKioskTokenVisual className={className} />;
    case "cafe-qr":
      return <CafeQrUpiVisual className={className} />;
    case "cloud-kds":
      return <CloudKitchenKdsVisual className={className} />;
    case "multi-outlet":
      return <MultiOutletAnalyticsVisual className={className} />;
    case "inventory-recipe":
      return <InventoryRecipeVisual className={className} />;
    case "offline-sync":
      return <OfflineSyncVisual className={className} />;
  }
}

/* 1. POS BILLING TERMINAL + LIVE THERMAL RECEIPT */
function PosBillingVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#F1FAE3] via-[#FAFEF5] to-[#E6F5EA] p-4 sm:p-5 flex flex-col justify-between select-none ${className}`}
    >
      {/* Top Window Bar */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2EFD6]">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#38AA4C]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#F5B025]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#A89AF8]" />
          </div>
          <span className="text-[11px] font-extrabold text-[#16212E] tracking-tight">
            DinePulse POS Terminal · Counter 01
          </span>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F9ED] text-[#1E873C] text-[10px] font-extrabold">
          <Printer className="w-3 h-3" /> 80mm Ready
        </span>
      </div>

      {/* Main Split: Menu Grid (Left) + Live GST Bill (Right) */}
      <div className="grid grid-cols-12 gap-3 my-3 flex-1 items-stretch">
        {/* Menu Tiles */}
        <div className="col-span-7 flex flex-col gap-2">
          <div className="flex gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-[#2E9240] text-white text-[10px] font-extrabold">
              Mains
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white border border-[#DCEAD0] text-[#4C6355] text-[10px] font-bold">
              Tandoor
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white border border-[#DCEAD0] text-[#4C6355] text-[10px] font-bold">
              Drinks
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 flex-1">
            {[
              { name: "Paneer Tikka", price: "₹320", qty: "2×", active: true },
              { name: "Butter Naan", price: "₹75", qty: "4×", active: true },
              { name: "Dal Makhani", price: "₹280", qty: "1×", active: false },
              { name: "Filter Coffee", price: "₹95", qty: "+", active: false },
            ].map((item) => (
              <div
                key={item.name}
                className={`rounded-xl p-2.5 border flex flex-col justify-between transition ${
                  item.active
                    ? "bg-white border-[#8AD27B] shadow-sm"
                    : "bg-white/80 border-[#E4F0D9]"
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-[11px] font-extrabold text-[#16212E] leading-tight">
                    {item.name}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold ${
                      item.active
                        ? "bg-[#E8F7DC] text-[#1E873C]"
                        : "bg-[#F3F6F1] text-slate-500"
                    }`}
                  >
                    {item.qty}
                  </span>
                </div>
                <span className="text-[11px] font-extrabold text-[#2E9240] mt-2">
                  {item.price}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Live GST Bill & Receipt */}
        <div className="col-span-5 rounded-2xl bg-white border border-[#DCECC9] shadow-soft p-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-[10px] font-extrabold text-[#1E873C] pb-1.5 border-b border-dashed border-[#DCEAD0]">
              <span>INV #DP-4082</span>
              <span className="text-[#D97706]">Table T4</span>
            </div>
            <div className="space-y-1.5 py-2 text-[10px] text-[#334155]">
              <div className="flex justify-between font-semibold">
                <span>2× Paneer Tikka</span>
                <span>₹640</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>4× Butter Naan</span>
                <span>₹300</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>CGST + SGST (5%)</span>
                <span>₹47</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E6F1DD] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500">Total Bill</span>
              <span className="text-sm font-extrabold text-[#16212E]">₹987</span>
            </div>
            <div className="w-full py-1.5 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-[10px] font-extrabold text-center shadow-sm">
              Settle &amp; Print GST Bill
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Live Status Strip */}
      <div className="flex items-center justify-between text-[10px] font-bold text-[#3B5946] bg-white/85 border border-[#E2EFD6] rounded-xl px-3 py-1.5">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#2E9240]" />
          KOT Sent to Tandoor KDS
        </span>
        <span className="text-[#D97706] font-extrabold">2.4s Bill Time</span>
      </div>
    </div>
  );
}

/* 2. FINE DINE FLOOR MAP + CAPTAIN KOT */
function FineDineFloorVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#EFF9E1] via-white to-[#EAF6EE] p-4 sm:p-5 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#E2EFD6]">
        <div className="flex items-center gap-2">
          <Utensils className="w-4 h-4 text-[#2E9240]" />
          <span className="text-xs font-extrabold text-[#16212E]">
            Live Floor Map · Main Dining Hall
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 text-[#1E873C]">
            <span className="w-2 h-2 rounded-full bg-[#38AA4C]" /> Running
          </span>
          <span className="inline-flex items-center gap-1 text-[#B46900]">
            <span className="w-2 h-2 rounded-full bg-[#F5B025]" /> Bill Req
          </span>
        </div>
      </div>

      {/* 6 Table Cards */}
      <div className="grid grid-cols-3 gap-2.5 my-3 flex-1">
        {[
          { id: "T1", status: "Running", amt: "₹1,420", tone: "bg-[#ECF9E6] border-[#B4DF9F] text-[#1E873C]" },
          { id: "T2", status: "Vacant", amt: "4 Seats", tone: "bg-white border-[#E4EFE0] text-slate-500" },
          { id: "T3", status: "Bill Ready", amt: "₹2,840", tone: "bg-[#FFF7DF] border-[#F6D77E] text-[#B46900]" },
          { id: "T4", status: "Running", amt: "₹980", tone: "bg-[#ECF9E6] border-[#B4DF9F] text-[#1E873C]" },
          { id: "T5", status: "Captain KOT", amt: "₹3,150", tone: "bg-[#EFEAFF] border-[#D0C4FB] text-[#5B3EE8]" },
          { id: "T6", status: "Vacant", amt: "6 Seats", tone: "bg-white border-[#E4EFE0] text-slate-500" },
        ].map((t) => (
          <div
            key={t.id}
            className={`rounded-2xl border p-2.5 flex flex-col justify-between ${t.tone}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">{t.id}</span>
              <span className="text-[9px] font-extrabold uppercase">{t.status}</span>
            </div>
            <span className="text-xs font-extrabold mt-2">{t.amt}</span>
          </div>
        ))}
      </div>

      {/* Floating Captain App Bar */}
      <div className="rounded-xl bg-white border border-[#DCECC9] px-3 py-2 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#2E9240]" />
          <div>
            <p className="text-[11px] font-extrabold text-[#16212E]">
              Captain Arjun punched KOT #114 · Table T5
            </p>
            <p className="text-[10px] text-slate-500">Course 2 auto-routed to Tandoor &amp; Bar</p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-[#E8F7DC] text-[#1E873C] text-[10px] font-extrabold">
          Synced
        </span>
      </div>
    </div>
  );
}

/* 3. QSR SELF-ORDER KIOSK + LOBBY TOKEN TV */
function QsrKioskTokenVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#F4FCE8] via-white to-[#FFF9EA] p-4 sm:p-5 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between pb-2.5 border-b border-[#E2EFD6]">
        <span className="text-xs font-extrabold text-[#16212E]">
          QSR Self-Order Kiosk &amp; Token TV Sync
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#FFF4D6] text-[#B46900] text-[10px] font-extrabold">
          Avg Queue: 2.8s
        </span>
      </div>

      <div className="grid grid-cols-12 gap-3 my-3 flex-1">
        {/* Kiosk Screen */}
        <div className="col-span-6 rounded-2xl bg-white border border-[#DCEAD0] p-3 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase text-[#2E9240]">
              Touch Kiosk #2
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#E8F7DC] text-[#1E873C] text-[9px] font-bold">
              Veg Only
            </span>
          </div>
          <div className="space-y-1.5 my-2">
            <div className="p-2 rounded-xl bg-[#F6FBF0] border border-[#E2EFD6] flex justify-between items-center">
              <span className="text-[11px] font-extrabold text-[#16212E]">Crispy Burger Combo</span>
              <span className="text-[11px] font-extrabold text-[#2E9240]">₹249</span>
            </div>
            <div className="p-2 rounded-xl bg-[#FAFDFA] border border-[#E8F2E2] flex justify-between items-center">
              <span className="text-[11px] font-bold text-[#334155]">Peri-Peri Fries + Dip</span>
              <span className="text-[11px] font-extrabold text-[#2E9240]">₹129</span>
            </div>
          </div>
          <div className="py-1.5 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-[10px] font-extrabold text-center">
            Pay ₹378 via UPI QR
          </div>
        </div>

        {/* Lobby Token TV */}
        <div className="col-span-6 rounded-2xl bg-[#F2FAE6] border border-[#CBE6B8] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase text-[#1E873C]">
              Lobby Token TV
            </span>
            <BellRing className="w-3.5 h-3.5 text-[#F5A623]" />
          </div>
          <div className="grid grid-cols-2 gap-2 my-2 flex-1">
            <div className="rounded-xl bg-white border border-[#CBE6B8] p-2 text-center flex flex-col justify-center">
              <span className="text-[9px] font-extrabold uppercase text-[#1E873C]">Ready</span>
              <span className="text-xl font-extrabold text-[#1E873C] mt-0.5">#104</span>
              <span className="text-[9px] font-bold text-slate-400">Counter A</span>
            </div>
            <div className="rounded-xl bg-[#FFF9E8] border border-[#F6D77E] p-2 text-center flex flex-col justify-center">
              <span className="text-[9px] font-extrabold uppercase text-[#B46900]">Preparing</span>
              <span className="text-xl font-extrabold text-[#B46900] mt-0.5">#105</span>
              <span className="text-[9px] font-bold text-slate-400">~2 mins</span>
            </div>
          </div>
          <p className="text-[10px] font-bold text-center text-[#3B5946]">
            Auto-announced on chime &amp; KDS bump
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] font-bold text-[#3B5946] bg-white/90 border border-[#E2EFD6] rounded-xl px-3 py-1.5">
        <span>Zero cashier bottleneck · 15s auto-reset</span>
        <span className="text-[#2E9240] font-extrabold">ESC/POS Slip Printed</span>
      </div>
    </div>
  );
}

/* 4. CAFE QR TABLE ORDERING + UPI CHECKOUT */
function CafeQrUpiVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#F2FAE6] via-white to-[#F2EEFF] p-4 sm:p-5 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between pb-2.5 border-b border-[#E2EFD6]">
        <span className="text-xs font-extrabold text-[#16212E]">
          QR Table Tent &amp; Instant Guest Checkout
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#EFEAFF] text-[#5B3EE8] text-[10px] font-extrabold">
          0% Commission
        </span>
      </div>

      <div className="grid grid-cols-12 gap-3 my-3 flex-1 items-center">
        {/* Acrylic Table QR Tent Card */}
        <div className="col-span-5 rounded-2xl bg-white border-2 border-[#CDE7B8] p-3 text-center shadow-soft flex flex-col items-center justify-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-[#E8F7DC] text-[#1E873C] text-[9px] font-extrabold uppercase">
            Table T7 · Scan to Order
          </span>
          <div className="w-20 h-20 rounded-xl bg-[#F7FCF2] border border-[#DCECC9] flex items-center justify-center">
            <QrCode className="w-14 h-14 text-[#16212E]" strokeWidth={1.6} />
          </div>
          <p className="text-[10px] font-extrabold text-[#16212E]">No App Download</p>
        </div>

        {/* Guest Mobile Phone Screen */}
        <div className="col-span-7 rounded-2xl bg-white border border-[#DCEAD0] p-3 shadow-soft space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#16212E]">Guest Checkout</span>
            <span className="text-[10px] font-bold text-[#2E9240]">+45 Loyalty Pts</span>
          </div>
          <div className="space-y-1 text-[10px] text-[#334155]">
            <div className="flex justify-between font-semibold">
              <span>1× Iced Oat Latte</span>
              <span>₹240</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>1× Almond Croissant</span>
              <span>₹210</span>
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#ECF9E6] border border-[#CBE6B8] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#1E873C]" />
              <span className="text-[10px] font-extrabold text-[#1E873C]">Paid ₹472 via UPI</span>
            </div>
            <CheckCircle2 className="w-4 h-4 text-[#2E9240]" />
          </div>
          <p className="text-[10px] text-slate-500 font-semibold">
            WhatsApp digital GST receipt sent automatically
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] font-bold text-[#3B5946] bg-white/90 border border-[#E2EFD6] rounded-xl px-3 py-1.5">
        <span>Guest CRM Profile &amp; Phone Auto-Saved</span>
        <span className="text-[#2E9240] font-extrabold">Live Order Tracker</span>
      </div>
    </div>
  );
}

/* 5. CLOUD KITCHEN MULTI-BRAND KDS + SWIGGY/ZOMATO SYNC */
function CloudKitchenKdsVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#ECF8EE] via-[#FAFEF7] to-[#FFF8E6] p-4 sm:p-5 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between pb-2.5 border-b border-[#E2EFD6]">
        <div className="flex items-center gap-2">
          <ChefHat className="w-4 h-4 text-[#2E9240]" />
          <span className="text-xs font-extrabold text-[#16212E]">
            Unified Multi-Brand Kitchen Display (KDS)
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-[#E6F9ED] text-[#1E873C] text-[10px] font-extrabold">
          Auto-Accept ON
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 my-3 flex-1">
        {[
          {
            source: "Swiggy",
            badge: "bg-orange-50 text-orange-700 border-orange-200",
            kot: "#SW-882",
            items: ["2× Dum Biryani", "1× Mirchi Salan"],
            timer: "04:12",
            otp: "OTP 4821",
          },
          {
            source: "Zomato",
            badge: "bg-amber-50 text-amber-800 border-amber-200",
            kot: "#ZM-391",
            items: ["1× Hakka Noodles", "1× Chilli Paneer"],
            timer: "02:45",
            otp: "OTP 9104",
          },
          {
            source: "Direct Web",
            badge: "bg-[#E8F7DC] text-[#1E873C] border-[#CBE6B8]",
            kot: "#DP-109",
            items: ["2× Butter Chicken", "4× Garlic Naan"],
            timer: "01:18",
            otp: "0% Fee",
          },
        ].map((card) => (
          <div
            key={card.kot}
            className="rounded-2xl bg-white border border-[#E2EFD6] p-2.5 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${card.badge}`}>
                  {card.source}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-[#B46900]">
                  <Clock className="w-2.5 h-2.5" /> {card.timer}
                </span>
              </div>
              <p className="text-[10px] font-extrabold text-[#16212E] mb-1">{card.kot}</p>
              <div className="space-y-0.5 text-[9.5px] font-semibold text-slate-600">
                {card.items.map((it) => (
                  <p key={it} className="truncate">{it}</p>
                ))}
              </div>
            </div>
            <div className="mt-2 pt-1.5 border-t border-[#EFF6E8] flex items-center justify-between text-[9px] font-extrabold">
              <span className="text-[#2E9240]">{card.otp}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#2E9240] text-white">Bump ✓</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] font-bold text-[#3B5946] bg-white/90 border border-[#E2EFD6] rounded-xl px-3 py-1.5">
        <span>1-Click Stock Toggle Syncs Swiggy &amp; Zomato Instantly</span>
        <span className="text-[#2E9240] font-extrabold">3 Stations Live</span>
      </div>
    </div>
  );
}

/* 6. MULTI-OUTLET OWNER ANALYTICS + LIVE REVENUE */
function MultiOutletAnalyticsVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#F1FAE3] via-white to-[#EAF4FF] p-4 sm:p-5 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between pb-2.5 border-b border-[#E2EFD6]">
        <div className="flex items-center gap-2">
          <Store className="w-4 h-4 text-[#2E9240]" />
          <span className="text-xs font-extrabold text-[#16212E]">
            Owner HQ · Multi-Outlet Live Sales
          </span>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F9ED] text-[#1E873C] text-[10px] font-extrabold">
          <TrendingUp className="w-3 h-3" /> +28.4% WoW
        </span>
      </div>

      <div className="grid grid-cols-12 gap-3 my-3 flex-1 items-stretch">
        {/* Branch Breakdown */}
        <div className="col-span-7 rounded-2xl bg-white border border-[#E2EFD6] p-3 flex flex-col justify-between">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Live Branch Revenue
          </p>
          <div className="space-y-2 my-2">
            {[
              { name: "Koramangala HQ", val: "₹1,48,920", pct: "92%", bar: "bg-[#2E9240]" },
              { name: "Indiranagar Bistro", val: "₹1,12,400", pct: "74%", bar: "bg-[#43B856]" },
              { name: "Anna Nagar Express", val: "₹88,650", pct: "58%", bar: "bg-[#F5B025]" },
            ].map((b) => (
              <div key={b.name} className="space-y-1">
                <div className="flex justify-between text-[10px] font-extrabold text-[#16212E]">
                  <span>{b.name}</span>
                  <span>{b.val}</span>
                </div>
                <div className="h-2 rounded-full bg-[#EFF6E8] overflow-hidden">
                  <div className={`h-full rounded-full ${b.bar}`} style={{ width: b.pct }} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] font-bold text-[#2E9240]">
            All 3 branches synced · GST Z-Report Ready
          </p>
        </div>

        {/* Mobile Alert Card */}
        <div className="col-span-5 rounded-2xl bg-[#F6FBF0] border border-[#DCECC9] p-3 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase text-[#1E873C]">
              Consolidated Today
            </span>
            <p className="text-xl font-extrabold text-[#16212E] mt-1">₹3,49,970</p>
            <p className="text-[10px] text-slate-500 font-semibold">418 Bills · 29.4% Food Cost</p>
          </div>
          <div className="p-2 rounded-xl bg-white border border-[#DCEAD0] space-y-1">
            <span className="inline-flex items-center gap-1 text-[9.5px] font-extrabold text-[#B46900]">
              <Sparkles className="w-3 h-3" /> Tally Export Ready
            </span>
            <p className="text-[9.5px] text-slate-500">
              1-click GSTR-1 &amp; day-end cash audit
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] font-bold text-[#3B5946] bg-white/90 border border-[#E2EFD6] rounded-xl px-3 py-1.5">
        <span>Central Menu Push to 50+ Outlets</span>
        <span className="text-[#2E9240] font-extrabold">Role-Based PINs</span>
      </div>
    </div>
  );
}

/* 7. RECIPE INVENTORY AUTO-DEDUCTION */
function InventoryRecipeVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[220px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#F2FAE6] via-white to-[#FFF8E6] p-4 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#16212E]">
          <Layers className="w-4 h-4 text-[#2E9240]" /> Recipe Inventory Engine
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#E8F7DC] text-[#1E873C] text-[10px] font-extrabold">
          -6.4% Food Cost
        </span>
      </div>

      <div className="space-y-2 my-3">
        {[
          { item: "Malai Paneer (Fresh)", stock: "14.2 kg", status: "Healthy", pct: "78%", color: "bg-[#38AA4C]" },
          { item: "Basmati Rice (Aged)", stock: "42.0 kg", status: "Healthy", pct: "86%", color: "bg-[#43B856]" },
          { item: "Packaging Boxes (750ml)", stock: "48 pcs", status: "Reorder Alert", pct: "22%", color: "bg-[#F5B025]" },
        ].map((r) => (
          <div key={r.item} className="bg-white rounded-xl border border-[#E4F0D9] p-2.5">
            <div className="flex justify-between text-[10.5px] font-extrabold text-[#16212E] mb-1">
              <span>{r.item}</span>
              <span className={r.status === "Reorder Alert" ? "text-[#B46900]" : "text-[#2E9240]"}>
                {r.stock} · {r.status}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#EFF6E8] overflow-hidden">
              <div className={`h-full rounded-full ${r.color}`} style={{ width: r.pct }} />
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] font-bold text-[#3B5946]">
        Auto-deducted per KOT · Instant PO generation
      </p>
    </div>
  );
}

/* 8. OFFLINE-FIRST SYNC ENGINE */
function OfflineSyncVisual({ className }: { className: string }) {
  return (
    <div
      className={`relative w-full h-full min-h-[220px] rounded-2xl overflow-hidden border border-[#DCECC9] bg-gradient-to-br from-[#EEF8EE] via-white to-[#EFEAFF] p-4 flex flex-col justify-between select-none ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#16212E]">
          <WifiOff className="w-4 h-4 text-[#D97706]" /> Offline-First POS Engine
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#FFF4D6] text-[#B46900] text-[10px] font-extrabold">
          0 Downtime
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 my-3">
        <div className="rounded-xl bg-white border border-[#E2EFD6] p-3 space-y-1">
          <Receipt className="w-4 h-4 text-[#2E9240]" />
          <p className="text-sm font-extrabold text-[#16212E]">14 Bills</p>
          <p className="text-[10px] text-slate-500 font-semibold">Printed locally during outage</p>
        </div>
        <div className="rounded-xl bg-[#ECF9E6] border border-[#CBE6B8] p-3 space-y-1">
          <CloudUpload className="w-4 h-4 text-[#1E873C]" />
          <p className="text-sm font-extrabold text-[#1E873C]">Auto-Synced</p>
          <p className="text-[10px] text-[#3B5946] font-semibold">Zero duplicate GST invoices</p>
        </div>
      </div>

      <p className="text-[10px] font-bold text-[#3B5946]">
        Local IndexedDB + Instant Cloud Reconciliation
      </p>
    </div>
  );
}
