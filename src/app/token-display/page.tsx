"use client";

import React, { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { mapOrder } from "@/lib/supabase/queries";
import { Volume2, VolumeX, Clock, Sparkles } from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { DevicePairingGate, PairedOutletBadge } from "@/components/auth/DevicePairingGate";
import { PlanGate } from "@/components/auth/PlanGate";

import { BrandOutlet } from "@/types/pos";

export default function TokenDisplayPage() {
  return (
    <PlanGate module="token">
      <DevicePairingGate
        deviceKey="token"
        deviceLabel="Token Display TV"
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
  const [orders, setOrders] = useState<ReturnType<typeof mapOrder>[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const [error, setError] = useState(false);
  const audio = React.useRef<AudioContext | null>(null);
  React.useEffect(() => {
    let stopped = false;
    let ready = new Set<string>();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      const result = await getSupabaseBrowserClient().rpc("display_queue");
      if (stopped) return;
      const next: typeof orders = (result.data || []).map(mapOrder);
      const ids = new Set(next.filter((o) => o.kotStatus === "ready").map((o) => o.id));
      const ctx = audio.current;
      if (ctx?.state === "running" && Array.from(ids).some((id) => !ready.has(id))) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.frequency.value = 740;
        gain.gain.setValueAtTime(0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      }
      ready = ids;
      setError(!!result.error);
      setOrders(next);
      timer = setTimeout(refresh, 4000);
    };
    void refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
      void audio.current?.close();
      audio.current = null;
    };
  }, [pairedOutlet.id]);
  const toggleChime = async () => {
    const ctx = (audio.current ??= new AudioContext());
    if (soundOn) await ctx.suspend();
    else await ctx.resume();
    setSoundOn(ctx.state === "running");
  };
  const preparingTokens = orders.filter(
    (o) => (o.kotStatus === "pending" || o.kotStatus === "preparing") && o.status !== "cancelled",
  );
  const readyTokens = orders.filter((o) => o.kotStatus === "ready" && o.status !== "cancelled");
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
              onClick={toggleChime}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-gray-400" />
              )}
              <span className="hidden sm:inline">{soundOn ? "Chime On" : "Muted"}</span>
            </button>
            <PairedOutletBadge outlet={pairedOutlet} onUnpair={requestUnpair} />
          </div>
        }
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-3xl bg-white/5 border border-white/10 p-5 sm:p-6 flex flex-col">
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
              <div
                key={o.id}
                className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-center"
              >
                <p className="text-3xl sm:text-4xl font-extrabold text-white">#{o.tokenNumber}</p>
                <p className="text-[11px] font-bold text-amber-300 mt-1 uppercase">{o.channel}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 p-5 sm:p-6 flex flex-col">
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
                  {o.tableNumber ? `Table ${o.tableNumber}` : o.channel}
                </p>
              </div>
            ))}
          </div>
        </section>

        {error && <p role="alert">Queue unavailable. Check your connection.</p>}
      </main>
    </div>
  );
}
