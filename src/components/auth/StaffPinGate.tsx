"use client";

import React, { useEffect, useState } from "react";
import { Lock, Delete, ShieldCheck, UserCheck, Store, LogOut } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StaffMember } from "@/types/pos";

interface StaffPinGateProps {
  portalKey: "pos" | "captain";
  portalTitle: string;
  allowedRoles: StaffMember["role"][];
  children: (activeStaff: StaffMember, lockTerminal: () => void) => React.ReactNode;
}

import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
export function StaffPinGate({ allowedRoles, children }: StaffPinGateProps) {
  const { authProfile: user, currentBrandOutlet: outlet, hydrated } = usePos();
  if (!hydrated || !user || !outlet) return <p className="p-6">Connecting to your workspace…</p>;
  const role = (user.role === "staff" ? user.staffRole : "Owner") as StaffMember["role"];
  if (!role || !allowedRoles.includes(role)) return <p className="p-6">This terminal is restricted.</p>;
  const lock = async () => {
    await getSupabaseBrowserClient().auth.signOut({ scope: "local" });
    window.location.replace("/login");
  };
  return (
    <>
      {children(
        {
          id: user.id,
          role,
          outletId: outlet.id,
          outlet: outlet.outletName,
          name: user.fullName,
          phone: "",
          active: true,
          permissions: [],
        },
        lock,
      )}
    </>
  );
}

export function StaffShiftBadge({
  staff,
  onLock,
  dark = false,
}: {
  staff: StaffMember;
  onLock: () => void;
  dark?: boolean;
}) {
  return (
    <button
      onClick={onLock}
      title="Lock terminal & switch staff"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
        dark
          ? "bg-white/10 border-white/15 text-white hover:bg-white/15"
          : "bg-gray-100 border-gray-200 text-ink-900 hover:bg-gray-200"
      }`}
    >
      <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
      <span className="hidden sm:inline max-w-[110px] truncate">{staff.name}</span>
      <LogOut className="w-3 h-3 opacity-60 shrink-0" />
    </button>
  );
}
