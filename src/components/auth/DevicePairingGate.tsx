"use client";

import React, { useEffect, useState } from "react";
import { Monitor, CheckCircle2, Store, Lock, Unlink, KeyRound } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Modal } from "@/components/ui/Modal";
import { BrandOutlet } from "@/types/pos";

interface DevicePairingGateProps {
  deviceKey: "kds" | "kiosk" | "token";
  deviceLabel: string;
  deviceSubtitle: string;
  requireManagerPinOnExit?: boolean;
  children: (pairedOutlet: BrandOutlet, requestUnpair: () => void) => React.ReactNode;
}

export function DevicePairingGate({
  deviceKey,
  deviceLabel,
  deviceSubtitle,
  requireManagerPinOnExit = false,
  children,
}: DevicePairingGateProps) {
  const { brandOutlets, staff, setActiveBrandId, hydrated } = usePos();
  const storageKey = `dinepulse_paired_${deviceKey}_v1`;

  const [pairedOutletId, setPairedOutletId] = useState<string | null>(null);
  const [checkedStorage, setCheckedStorage] = useState(false);
  const [slugInput, setSlugInput] = useState("");
  const [error, setError] = useState("");

  // Manager exit modal (used on Kiosk so guests can't exit kiosk mode)
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [exitCode, setExitCode] = useState("");
  const [exitError, setExitError] = useState("");

  const managerStaff =
    staff.find((s) => s.active && (s.role === "Store Manager" || s.role === "Owner")) || staff[0];
  const managerExitCode = (managerStaff?.phone.replace(/\D/g, "").slice(-4) || "0000").padStart(4, "0");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setPairedOutletId(saved);
        setActiveBrandId(saved);
      }
    } catch {
      // ignore
    }
    setCheckedStorage(true);
  }, [storageKey, setActiveBrandId]);

  const pairedOutlet = brandOutlets.find((b) => b.id === pairedOutletId) || null;

  const pairToOutlet = (outlet: BrandOutlet) => {
    setPairedOutletId(outlet.id);
    setActiveBrandId(outlet.id);
    setError("");
    setSlugInput("");
    try {
      localStorage.setItem(storageKey, outlet.id);
    } catch {
      // ignore
    }
  };

  const unpairDevice = () => {
    setPairedOutletId(null);
    setExitModalOpen(false);
    setExitCode("");
    setExitError("");
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const requestUnpair = () => {
    if (requireManagerPinOnExit) {
      setExitCode("");
      setExitError("");
      setExitModalOpen(true);
    } else {
      unpairDevice();
    }
  };

  const handlePairSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = slugInput.trim().toLowerCase();
    const matched = brandOutlets.find(
      (b) =>
        b.slug.toLowerCase() === cleaned ||
        `${b.slug.toLowerCase()}-hq` === cleaned ||
        b.brandName.toLowerCase() === cleaned
    );
    if (!matched) {
      setError("No registered restaurant matched that Outlet Slug. Select one from the list below.");
      return;
    }
    pairToOutlet(matched);
  };

  const handleVerifyExit = (e: React.FormEvent) => {
    e.preventDefault();
    if (exitCode.trim() === managerExitCode) {
      unpairDevice();
    } else {
      setExitError("Incorrect Manager Exit PIN.");
    }
  };

  if (!hydrated || !checkedStorage) {
    return (
      <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-white text-sm font-bold">
        Checking device pairing...
      </div>
    );
  }

  if (pairedOutlet) {
    return (
      <>
        {children(pairedOutlet, requestUnpair)}

        <Modal
          open={exitModalOpen}
          onClose={() => setExitModalOpen(false)}
          title="Manager Exit — Unpair Kiosk"
        >
          <form onSubmit={handleVerifyExit} className="space-y-4 text-ink-950">
            <p className="text-xs text-gray-600">
              Enter the 4-digit Store Manager PIN to unlock kiosk mode or switch restaurant outlets.
              <span className="block mt-1 font-bold text-gray-500">
                Demo Manager ({managerStaff?.name || "Manager"}) PIN:{" "}
                <span className="font-mono text-ink-950">{managerExitCode}</span>
              </span>
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={exitCode}
              onChange={(e) => {
                setExitError("");
                setExitCode(e.target.value.replace(/\D/g, ""));
              }}
              placeholder="Enter 4-digit PIN"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-center text-lg font-mono font-extrabold tracking-widest"
            />
            {exitError && <p className="text-xs font-bold text-amber-700">{exitError}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-brand"
            >
              <Lock className="w-4 h-4" /> Unlock &amp; Switch Outlet
            </button>
          </form>
        </Modal>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B14] text-white flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between pb-4 border-b border-white/10">
        <BrandLogo size="sm" variant="dark" />
        <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
          One-Time Device Setup
        </span>
      </div>

      <div className="max-w-4xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Pairing Code Form */}
        <div className="lg:col-span-6 bg-[#111827] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-elevated space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-brand-600/20 border border-brand-500/40 text-brand-400 flex items-center justify-center">
            <Monitor className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-brand-400">
              {deviceLabel}
            </p>
            <h1 className="text-2xl font-extrabold">Pair Screen to Restaurant</h1>
            <p className="text-xs text-gray-400 leading-relaxed">{deviceSubtitle}</p>
          </div>

          <form onSubmit={handlePairSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-gray-400 mb-1.5">
                Outlet Slug or Pairing Key
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={slugInput}
                  onChange={(e) => {
                    setError("");
                    setSlugInput(e.target.value);
                  }}
                  placeholder="e.g. spice-route or chai-and-toast"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-extrabold shadow-brand transition"
            >
              Pair Device &amp; Launch Screen
            </button>
          </form>
        </div>

        {/* Right: One-Click Registered Outlets */}
        <div className="lg:col-span-6 space-y-3.5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Registered Outlets
            </p>
            <h2 className="text-lg font-extrabold mt-0.5">Quick-Pair This Screen</h2>
            <p className="text-xs text-gray-400">
              Once paired, this screen stays locked to that restaurant&apos;s menu and live orders with no daily login.
            </p>
          </div>

          <div className="space-y-2.5">
            {brandOutlets.map((outlet) => (
              <button
                key={outlet.id}
                type="button"
                onClick={() => pairToOutlet(outlet)}
                className="w-full text-left p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500/50 transition flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Store className="w-4 h-4 text-brand-400 shrink-0" />
                    <span className="truncate">{outlet.brandName}</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {outlet.outletName} · {outlet.city}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-mono font-bold text-amber-300 shrink-0">
                  {outlet.slug}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-gray-500">
        Zero daily login required after pairing · Syncs live across tabs &amp; stations
      </p>
    </div>
  );
}

export function PairedOutletBadge({
  outlet,
  onUnpair,
  label = "Switch Outlet",
}: {
  outlet: BrandOutlet;
  onUnpair: () => void;
  label?: string;
}) {
  return (
    <button
      onClick={onUnpair}
      title={label}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition"
    >
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      <span className="hidden md:inline max-w-[130px] truncate">{outlet.brandName}</span>
      <Unlink className="w-3 h-3 opacity-70 shrink-0" />
    </button>
  );
}
