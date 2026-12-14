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

import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
export function DevicePairingGate({ children }: DevicePairingGateProps) {
  const { hydrated, currentBrandOutlet, authProfile } = usePos();
  if (!hydrated || !currentBrandOutlet || !authProfile)
    return <p className="p-6">Connecting to your restaurant…</p>;
  return (
    <>
      {children(currentBrandOutlet, async () => {
        await getSupabaseBrowserClient().auth.signOut({ scope: "local" });
        window.location.replace("/login");
      })}
    </>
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
