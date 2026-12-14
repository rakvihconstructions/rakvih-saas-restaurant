"use client";

import React from "react";
import Link from "next/link";
import { Lock, ArrowUpRight, LayoutGrid, Sparkles, ShieldAlert } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { hasModuleAccess, MODULE_META, PlanModuleId } from "@/lib/planFeatures";

interface PlanGateProps {
  module: PlanModuleId;
  children: React.ReactNode;
}

export function PlanGate({ module, children }: PlanGateProps) {
  const { currentBrandOutlet, hydrated } = usePos();

  if (!hydrated) {
    return <>{children}</>;
  }

  if (hasModuleAccess(currentBrandOutlet, module)) {
    return <>{children}</>;
  }

  const meta = MODULE_META[module];
  const isSuspended = currentBrandOutlet?.status === "suspended";

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-gray-200 shadow-elevated p-6 sm:p-8 text-center space-y-5">
        <div
          className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
            isSuspended
              ? "bg-red-50 text-red-600 border border-red-200"
              : "bg-amber-50 text-amber-600 border border-amber-200"
          }`}
        >
          {isSuspended ? <ShieldAlert className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 text-[11px] font-extrabold uppercase tracking-wider text-gray-600">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {isSuspended
                ? "Workspace Suspended"
                : `Requires ${meta.requiredPlanLabel}`}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-ink-950">
            {isSuspended
              ? `${currentBrandOutlet?.brandName} is Suspended`
              : `${meta.title} is Locked`}
          </h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            {isSuspended
              ? "Your outlet subscription is currently suspended. Contact DinePulse Support or settle your renewal invoice to restore portal access."
              : `${meta.description} Your current subscription for ${
                  currentBrandOutlet?.brandName || "this outlet"
                } is on the ${currentBrandOutlet?.plan || "Core POS"} plan.`}
          </p>
        </div>

        {!isSuspended && currentBrandOutlet && (
          <div className="rounded-2xl bg-gray-50 border border-gray-200/80 p-4 text-left text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-semibold">Active Outlet</span>
              <span className="font-extrabold text-ink-950">
                {currentBrandOutlet.brandName} ({currentBrandOutlet.outletName})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-semibold">Current Plan</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-gray-200 font-extrabold text-ink-900">
                {currentBrandOutlet.plan}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-semibold">Unlock With</span>
              <span className="font-extrabold text-brand-700">{meta.requiredPlanLabel}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            href="/portal"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-ink-900 text-xs sm:text-sm font-bold transition"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Back to Portal Hub</span>
          </Link>
          <Link
            href="/contact"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-extrabold shadow-brand transition"
          >
            <span>Request Plan Upgrade</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
