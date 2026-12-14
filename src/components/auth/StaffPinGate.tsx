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

function getStaffCode(member: StaffMember) {
  const digits = member.phone.replace(/\D/g, "");
  return digits.slice(-4).padStart(4, "0");
}

export function StaffPinGate({
  portalKey,
  portalTitle,
  allowedRoles,
  children,
}: StaffPinGateProps) {
  const { staff, brandOutlets, currentBrandOutlet, setActiveBrandId, hydrated } = usePos();
  const storageKey = `dinepulse_shift_${portalKey}_v1`;

  const [activeStaffId, setActiveStaffId] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState("");
  const [error, setError] = useState("");
  const [checkedStorage, setCheckedStorage] = useState(false);

  const eligibleStaff = staff.filter(
    (s) => s.active && (allowedRoles.includes(s.role) || s.role === "Owner" || s.role === "Store Manager")
  );

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) setActiveStaffId(saved);
    } catch {
      // ignore
    }
    setCheckedStorage(true);
  }, [storageKey]);

  const activeStaff = eligibleStaff.find((s) => s.id === activeStaffId) || null;

  const unlockWithStaff = (member: StaffMember) => {
    setActiveStaffId(member.id);
    setEnteredCode("");
    setError("");
    try {
      sessionStorage.setItem(storageKey, member.id);
    } catch {
      // ignore
    }
  };

  const lockTerminal = () => {
    setActiveStaffId(null);
    setEnteredCode("");
    setError("");
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const verifyCode = (code: string) => {
    const matched = eligibleStaff.find((m) => getStaffCode(m) === code);
    if (matched) {
      unlockWithStaff(matched);
    } else {
      setError("Code didn't match an active staff shift. Tap a staff card or try again.");
      setEnteredCode("");
    }
  };

  const handleDigit = (digit: string) => {
    setError("");
    if (enteredCode.length >= 4) return;
    const next = enteredCode + digit;
    setEnteredCode(next);
    if (next.length === 4) {
      verifyCode(next);
    }
  };

  const handleBackspace = () => {
    setError("");
    setEnteredCode((prev) => prev.slice(0, -1));
  };

  if (!hydrated || !checkedStorage) {
    return (
      <div className="min-h-screen bg-[#090D16] flex items-center justify-center text-white text-sm font-bold">
        Loading terminal...
      </div>
    );
  }

  if (activeStaff) {
    return <>{children(activeStaff, lockTerminal)}</>;
  }

  return (
    <div className="min-h-screen bg-[#090D16] text-white flex flex-col justify-between p-4 sm:p-6">
      {/* Top Outlet Bar */}
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <BrandLogo size="sm" variant="dark" />
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5">
          <Store className="w-4 h-4 text-brand-400 shrink-0" />
          <span className="text-xs text-gray-400 font-semibold">Paired Outlet:</span>
          <select
            value={currentBrandOutlet?.id || "bo-1"}
            onChange={(e) => setActiveBrandId(e.target.value)}
            className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer"
          >
            {brandOutlets.map((b) => (
              <option key={b.id} value={b.id} className="bg-ink-950 text-white">
                {b.brandName} — {b.outletName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Lock Screen */}
      <div className="max-w-5xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Keypad */}
        <div className="lg:col-span-6 bg-[#111827] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-elevated space-y-6">
          <div className="text-center space-y-1.5">
            <div className="w-12 h-12 rounded-2xl bg-brand-600/20 border border-brand-500/40 text-brand-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-brand-400">
              {portalTitle}
            </p>
            <h1 className="text-2xl font-extrabold">Enter 4-Digit Staff PIN</h1>
            <p className="text-xs text-gray-400">
              Every bill, KOT, and void is tracked to the signed-in shift operator.
            </p>
          </div>

          {/* PIN Dots */}
          <div className="flex items-center justify-center gap-3.5 py-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center text-xl font-extrabold transition ${
                  enteredCode.length > idx
                    ? "border-brand-500 bg-brand-600/20 text-white"
                    : "border-white/15 bg-white/5 text-gray-600"
                }`}
              >
                {enteredCode.length > idx ? "●" : ""}
              </div>
            ))}
          </div>

          {error && (
            <p className="text-center text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Touchscreen Numpad */}
          <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleDigit(num)}
                className="h-14 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xl font-extrabold transition"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setEnteredCode("");
                setError("");
              }}
              className="h-14 rounded-2xl bg-white/5 hover:bg-white/10 text-xs font-extrabold text-gray-400 border border-white/10"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit("0")}
              className="h-14 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xl font-extrabold transition"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="h-14 rounded-2xl bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 flex items-center justify-center"
              aria-label="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right: Active Shift Staff Directory (Quick-Tap for Demo) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> Shift Roster — {currentBrandOutlet?.brandName}
            </span>
            <h2 className="text-xl font-extrabold">Authorized Shift Operators</h2>
            <p className="text-xs text-gray-400">
              Enter the 4-digit shift PIN (last 4 digits of staff mobile) on the keypad, or tap any operator below for instant shift unlock.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {eligibleStaff.map((member) => {
              const code = getStaffCode(member);
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => unlockWithStaff(member)}
                  className="text-left p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500/50 transition space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                      <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      {member.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-brand-600/20 text-brand-300 font-mono text-xs font-extrabold">
                      {code}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-400">
                    <span className="font-bold text-gray-300">{member.role}</span>
                    <span>Tap to unlock →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-gray-500">
        Shift audit logging enabled · Switch outlets anytime from the top bar
      </p>
    </div>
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
