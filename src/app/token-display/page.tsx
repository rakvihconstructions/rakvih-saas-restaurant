"use client";

import React, { useState } from "react";
import { Volume2, VolumeX, Bike, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { DevicePairingGate, PairedOutletBadge } from "@/components/auth/DevicePairingGate";
import { PlanGate } from "@/components/auth/PlanGate";
import { usePos } from "@/context/PosContext";
import { BrandOutlet } from "@/types/pos";

export default function TokenDisplayPage() {
  return (
    <PlanGate module="token">
      <DevicePairingGate
        deviceKey="token"
        deviceLabel="Token & Rider Display TV"
        deviceSubtitle="Pair this lobby TV screen once to your restaurant outlet. Runs unattended all day with live token announcements."
      >
        {(pairedOutlet, requestUnpair) => (
          <TokenDisplayWorkspace pairedOutlet={pairedOutlet} requestUnpair={requestUnpair} />
        )}
      </DevicePairingGate>
    </PlanGate>
  );
}

function TokenDisplayWorkspace({
  pairedOutlet,
  requestUnpair,
}: {
  pairedOutlet: BrandOutlet;
  requestUnpair: () => void;
}) {
  const { orders, verifyRiderOtp } = usePos();
  const [soundOn, setSoundOn] = useState(true);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpFeedback, setOtpFeedback] = useState<string | null>(null);

  const preparingTokens = orders.filter(
    (o) => (o.kotStatus === "pending" || o.kotStatus === "preparing") && o.status !== "cancelled"
  );
  const readyTokens = orders.filter((o) => o.kotStatus === "ready" && o.status !== "cancelled");
  const riderOrders = orders.filter(
    (o) => (o.channel === "Swiggy" || o.channel === "Zomato") && !o.riderCheckedIn && o.status !== "cancelled"
  );

  const handleOtpCheck = (orderId: string) => {
    const code = otpInputs[orderId] || "";
    const ok = verifyRiderOtp(orderId, code);
    setOtpFeedback(
      ok ? "✓ Rider OTP Verified! Order marked Out for Delivery." : "Incorrect 4-digit OTP. Check hint on card."
    );
    setTimeout(() => setOtpFeedback(null), 3500);
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-white flex flex-col">
      <AppTopbar
        title={`${pairedOutlet.brandName} Token TV`}
        subtitle={pairedOutlet.outletName}
        badge="TV SCREEN"
        dark
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundOn((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-gray-400" />}
              <span className="hidden sm:inline">{soundOn ? "Chime On" : "Muted"}</span>
            </button>
            <PairedOutletBadge outlet={pairedOutlet} onUnpair={requestUnpair} />
          </div>
        }
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 rounded-3xl bg-white/5 border border-white/10 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Clock className="w-6 h-6 text-amber-400" />
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-amber-300">PREPARING</h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold">
              {preparingTokens.length}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
            {preparingTokens.map((o) => (
              <div key={o.id} className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold text-white">#{o.tokenNumber}</p>
                <p className="text-[11px] font-bold text-amber-300 mt-1 uppercase">{o.channel}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-emerald-500/20">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-emerald-400" />
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-emerald-300">
                READY FOR PICKUP
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/25 text-emerald-200 text-xs font-extrabold">
              {readyTokens.length}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {readyTokens.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl bg-emerald-500 text-ink-950 p-5 text-center shadow-elevated"
              >
                <p className="text-4xl sm:text-5xl font-extrabold">#{o.tokenNumber}</p>
                <p className="text-xs font-extrabold uppercase mt-1 opacity-80">
                  {o.tableNumber ? `Table ${o.tableNumber}` : `${o.channel} · ${o.customerName}`}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-3 rounded-3xl bg-white/5 border border-white/10 p-5 flex flex-col space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Bike className="w-5 h-5 text-orange-400" />
            <div>
              <h2 className="text-base font-extrabold">Rider OTP Check-In</h2>
              <p className="text-[11px] text-gray-400">Swiggy / Zomato dispatch verification</p>
            </div>
          </div>

          {otpFeedback && (
            <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{otpFeedback}</span>
            </div>
          )}

          {riderOrders.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">No pending Swiggy/Zomato pickups.</p>
          ) : (
            <div className="space-y-3">
              {riderOrders.map((o) => (
                <div key={o.id} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 text-[10px] font-extrabold uppercase">
                      {o.channel}
                    </span>
                    <span className="text-sm font-extrabold">#{o.tokenNumber}</span>
                  </div>
                  <p className="text-xs text-gray-300">
                    {o.orderNumber} · {o.customerName}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    Demo OTP Hint: <strong className="text-white">{o.riderOtp}</strong>
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      value={otpInputs[o.id] || ""}
                      onChange={(e) => setOtpInputs({ ...otpInputs, [o.id]: e.target.value })}
                      placeholder="4-digit OTP"
                      maxLength={4}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white font-mono"
                    />
                    <button
                      onClick={() => handleOtpCheck(o.id)}
                      className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
