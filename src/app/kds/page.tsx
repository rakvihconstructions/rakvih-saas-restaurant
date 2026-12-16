"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChefHat,
  Clock,
  CheckCircle2,
  Flame,
  ArrowRightCircle,
  RotateCcw,
  Volume2,
  VolumeX,
  Layers,
  AlertTriangle,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { DevicePairingGate, PairedOutletBadge } from "@/components/auth/DevicePairingGate";
import { PlanGate } from "@/components/auth/PlanGate";
import { Modal } from "@/components/ui/Modal";
import { usePos } from "@/context/PosContext";
import { BrandOutlet, KitchenStation } from "@/types/pos";

const STATIONS: ("All Stations" | KitchenStation)[] = [
  "All Stations",
  "Main Kitchen",
  "Tandoor",
  "Bar & Beverages",
  "Desserts",
];

function playKitchenChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore audio autoplay restrictions
  }
}

export default function KdsPage() {
  return (
    <PlanGate module="kds">
      <DevicePairingGate
        deviceKey="kds"
        deviceLabel="Kitchen Display System (KDS)"
        deviceSubtitle="Pair this kitchen display once to your restaurant outlet. Chefs receive live KOTs with zero daily login."
      >
        {(pairedOutlet, requestUnpair) => (
          <KdsWorkspace pairedOutlet={pairedOutlet} requestUnpair={requestUnpair} />
        )}
      </DevicePairingGate>
    </PlanGate>
  );
}

function KdsWorkspace({
  pairedOutlet,
  requestUnpair,
}: {
  pairedOutlet: BrandOutlet;
  requestUnpair: () => void;
}) {
  const { orders, updateKotStatus, recallKot, toggleOrderItemPrepared } = usePos();
  const [station, setStation] = useState<"All Stations" | KitchenStation>("All Stations");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "preparing" | "ready">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "dine-in" | "delivery" | "takeaway">("all");
  const [showAllDay, setShowAllDay] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [recallModalOpen, setRecallModalOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const prevCountRef = useRef<number>(0);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const allActiveKots = useMemo(
    () => orders.filter((o) => o.status !== "cancelled" && o.kotStatus !== "bumped"),
    [orders]
  );

  useEffect(() => {
    if (prevCountRef.current > 0 && allActiveKots.length > prevCountRef.current && soundEnabled) {
      playKitchenChime();
    }
    prevCountRef.current = allActiveKots.length;
  }, [allActiveKots.length, soundEnabled]);

  const bumpedKots = useMemo(
    () => orders.filter((o) => o.status !== "cancelled" && o.kotStatus === "bumped").slice(0, 10),
    [orders]
  );

  const activeKots = useMemo(() => {
    return allActiveKots.filter((o) => {
      if (station !== "All Stations" && !o.items.some((i) => i.station === station)) return false;
      if (statusFilter !== "all" && o.kotStatus !== statusFilter) return false;
      if (typeFilter !== "all" && o.type !== typeFilter) return false;
      return true;
    });
  }, [allActiveKots, station, statusFilter, typeFilter]);

  const allDayCounts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; station: string }>();
    for (const order of activeKots) {
      for (const it of order.items) {
        if (it.prepared) continue;
        if (station !== "All Stations" && it.station !== station) continue;
        const existing = map.get(it.name);
        if (existing) {
          existing.qty += it.quantity;
        } else {
          map.set(it.name, { name: it.name, qty: it.quantity, station: it.station });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [activeKots, station]);

  const pendingCount = allActiveKots.filter((o) => o.kotStatus === "pending").length;
  const cookingCount = allActiveKots.filter((o) => o.kotStatus === "preparing").length;
  const readyCount = allActiveKots.filter((o) => o.kotStatus === "ready").length;
  const overdueCount = allActiveKots.filter((o) => Math.floor((now - o.createdAt) / 60000) >= 15).length;

  return (
    <div className="min-h-screen bg-[#F7FCF4] text-[#16212E] flex flex-col">
      <AppTopbar
        title={`${pairedOutlet.brandName} KDS`}
        subtitle={`${pairedOutlet.outletName} · Live KOT Expo`}
        logoUrl={pairedOutlet.websiteConfig?.logoUrl}
        badge={`${allActiveKots.length} LIVE`}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAllDay((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${
                showAllDay
                  ? "bg-[#ECF9E6] border-[#B6E2A5] text-[#1E873C]"
                  : "bg-white border-[#DCEAD5] text-[#5A6B62]"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">All-Day Count</span>
            </button>
            <button
              onClick={() => setRecallModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#F0F9E8] border border-[#DCEAD5] text-xs font-extrabold text-[#2C4736] transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Recall ({bumpedKots.length})</span>
            </button>
            <button
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? "Mute KOT chime" : "Enable KOT chime"}
              className={`p-2 rounded-full border transition ${
                soundEnabled
                  ? "bg-[#E7F9EC] border-[#A7E6BA] text-[#1E873C]"
                  : "bg-white border-[#DCEAD5] text-[#7C8E84]"
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <PairedOutletBadge outlet={pairedOutlet} onUnpair={requestUnpair} />
          </div>
        }
      />

      {/* Station + Status + Metrics Bar */}
      <div className="border-b border-[#E3EFDC] bg-white/90 backdrop-blur px-4 py-3.5 space-y-3">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Station Tabs */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {STATIONS.map((st) => {
              const count =
                st === "All Stations"
                  ? allActiveKots.length
                  : allActiveKots.filter((o) => o.items.some((i) => i.station === st)).length;
              return (
                <button
                  key={st}
                  onClick={() => setStation(st)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition flex items-center gap-1.5 ${
                    station === st
                      ? "bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white shadow-brand"
                      : "bg-[#F0F9E8] text-[#247634] hover:bg-[#E2F4D5]"
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      station === st ? "bg-white/25 text-white" : "bg-white text-[#1E873C]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live Kitchen KPIs */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span className="px-3 py-1.5 rounded-full bg-[#F3EEFF] text-[#5B3EE8]">New: {pendingCount}</span>
            <span className="px-3 py-1.5 rounded-full bg-[#FFF4D6] text-[#92400E]">Cooking: {cookingCount}</span>
            <span className="px-3 py-1.5 rounded-full bg-[#E7F9EC] text-[#1E873C]">Ready: {readyCount}</span>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F59E0B] text-white animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5" /> Priority: {overdueCount}
              </span>
            )}
          </div>
        </div>

        {/* Secondary Filters */}
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "pending", "preparing", "ready"] as const).map((sf) => (
              <button
                key={sf}
                onClick={() => setStatusFilter(sf)}
                className={`px-3 py-1 rounded-full font-bold capitalize transition ${
                  statusFilter === sf
                    ? "bg-[#1A3A2A] text-white"
                    : "bg-[#F3F8F1] text-[#5A6B62] hover:bg-[#E6F2E0]"
                }`}
              >
                {sf === "all" ? "All Status" : sf}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "dine-in", "delivery", "takeaway"] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTypeFilter(tf)}
                className={`px-3 py-1 rounded-full font-bold capitalize transition ${
                  typeFilter === tf
                    ? "bg-[#1A3A2A] text-white"
                    : "bg-[#F3F8F1] text-[#5A6B62] hover:bg-[#E6F2E0]"
                }`}
              >
                {tf === "all" ? "All Channels" : tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* All-Day Batch Summary Strip */}
      {showAllDay && allDayCounts.length > 0 && (
        <div className="border-b border-[#E3EFDC] bg-[#ECF9E6]/70 px-4 py-2.5">
          <div className="max-w-[1600px] mx-auto flex items-center gap-2.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E873C] shrink-0">
              All-Day Pending:
            </span>
            {allDayCounts.map((item) => (
              <span
                key={item.name}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#D4EBC8] text-xs font-bold text-[#16212E] whitespace-nowrap shrink-0 shadow-xs"
              >
                <span className="text-[#1E873C] font-extrabold">{item.qty}×</span>
                <span>{item.name}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* KOT Cards Grid */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6">
        {activeKots.length === 0 ? (
          <div className="py-24 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#E7F9EC] text-[#1E873C] flex items-center justify-center mx-auto">
              <ChefHat className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-extrabold text-[#16212E]">All Kitchen Orders Cleared!</h2>
            <p className="text-sm text-[#64748B]">
              New KOTs from POS, Captain, QR, Storefront, or Kiosk will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {activeKots.map((order) => {
              const elapsedMins = Math.max(1, Math.floor((now - order.createdAt) / 60000));
              const isOverdue = elapsedMins >= 15;
              const timerColor = isOverdue
                ? "bg-[#F59E0B] text-white"
                : elapsedMins >= 10
                  ? "bg-[#FEF3C7] text-[#92400E]"
                  : "bg-[#E7F9EC] text-[#1E873C]";

              const headerBg =
                order.kotStatus === "ready"
                  ? "bg-[#E7F9EC]"
                  : order.kotStatus === "preparing"
                    ? "bg-[#FFF6DE]"
                    : "bg-[#F3EEFF]";

              const visibleItems =
                station === "All Stations"
                  ? order.items
                  : order.items.filter((i) => i.station === station);

              const doneCount = visibleItems.filter((i) => i.prepared).length;
              const pct = Math.round((doneCount / Math.max(1, visibleItems.length)) * 100);

              return (
                <div
                  key={order.id}
                  className={`rounded-3xl border overflow-hidden flex flex-col justify-between bg-white shadow-soft transition ${
                    order.kotStatus === "ready"
                      ? "border-[#7EDB9B] ring-1 ring-[#7EDB9B]/50"
                      : isOverdue
                        ? "border-[#F59E0B] ring-1 ring-[#F59E0B]/40"
                        : "border-[#E4F0DF]"
                  }`}
                >
                  <div>
                    {/* Ticket Header */}
                    <div className={`p-4 border-b border-[#EDF4EA] ${headerBg} space-y-2.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-extrabold text-[#16212E]">#{order.tokenNumber}</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-[10px] font-extrabold uppercase text-[#247634]">
                              {order.channel}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A6B62] font-semibold mt-0.5">
                            {order.tableNumber ? `Table ${order.tableNumber}` : order.type.toUpperCase()} ·{" "}
                            {order.orderNumber}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold ${timerColor}`}
                        >
                          <Clock className="w-3.5 h-3.5" /> {elapsedMins}m
                        </span>
                      </div>

                      {/* Prep Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-[#5A6B62]">
                          <span>Items Prepared</span>
                          <span>
                            {doneCount}/{visibleItems.length} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
                          <div
                            className="h-full bg-[#2E9240] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="p-4 space-y-2">
                      {visibleItems.map((it) => (
                        <button
                          key={it.id}
                          onClick={() => toggleOrderItemPrepared(order.id, it.id)}
                          className={`w-full text-left p-2.5 rounded-2xl border transition flex items-start justify-between gap-2 ${
                            it.prepared
                              ? "bg-[#E7F9EC] border-[#A7E6BA] line-through text-[#1E873C]"
                              : "bg-[#F9FCF7] border-[#E8F2E4] hover:bg-[#F0F9E8] text-[#16212E]"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-extrabold flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  it.vegType === "veg" ? "bg-[#1EA84B]" : "bg-[#C47D0E]"
                                }`}
                              />
                              <span className="text-[#1E873C]">{it.quantity}×</span>
                              <span>{it.name}</span>
                            </p>
                            {(it.variantName || it.addonNames?.length) && (
                              <p className="text-[11px] text-[#5B3EE8] font-semibold mt-0.5">
                                {[it.variantName, ...(it.addonNames || [])].filter(Boolean).join(" · ")}
                              </p>
                            )}
                            {it.notes && (
                              <p className="text-xs text-[#92400E] font-bold mt-1 bg-[#FFF4D6] px-2 py-0.5 rounded-lg inline-block">
                                Note: {it.notes}
                              </p>
                            )}
                            <p className="text-[10px] text-[#7C8E84] mt-1">{it.station}</p>
                          </div>
                          {it.prepared && <CheckCircle2 className="w-4 h-4 text-[#1EA84B] shrink-0 mt-0.5" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="p-3.5 border-t border-[#EDF4EA] bg-[#FAFDFA]">
                    {order.kotStatus === "pending" && (
                      <button
                        onClick={() => updateKotStatus(order.id, "preparing")}
                        className="w-full py-2.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <Flame className="w-4 h-4" /> Start Preparing
                      </button>
                    )}
                    {order.kotStatus === "preparing" && (
                      <button
                        onClick={() => updateKotStatus(order.id, "ready")}
                        className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Mark Ready (Push to Token TV)
                      </button>
                    )}
                    {order.kotStatus === "ready" && (
                      <button
                        onClick={() => updateKotStatus(order.id, "bumped")}
                        className="w-full py-2.5 rounded-full bg-[#EFEAFF] hover:bg-[#6D4AFF] text-[#5B3EE8] hover:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <ArrowRightCircle className="w-4 h-4" /> Bump / Handed Over
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Recall Recently Bumped Tickets Modal */}
      <Modal open={recallModalOpen} onClose={() => setRecallModalOpen(false)} title="Recall Bumped KOTs">
        <div className="space-y-3">
          {bumpedKots.length === 0 ? (
            <p className="text-sm text-[#64748B] text-center py-6">No bumped KOT tickets to recall.</p>
          ) : (
            bumpedKots.map((o) => (
              <div
                key={o.id}
                className="p-3.5 rounded-2xl bg-[#F7FCF4] border border-[#DCEAD5] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#16212E]">
                    Token #{o.tokenNumber} · {o.tableNumber ? `Table ${o.tableNumber}` : o.channel}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                  </p>
                </div>
                <button
                  onClick={() => {
                    recallKot(o.id);
                    setRecallModalOpen(false);
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold shrink-0"
                >
                  Recall
                </button>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
