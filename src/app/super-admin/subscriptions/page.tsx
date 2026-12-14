"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";

const ALL_ADDONS = [
  "KDS",
  "Captain App",
  "QR Ordering",
  "Online Storefront",
  "Self-Order Kiosk",
  "Token Display",
  "Swiggy/Zomato Sync",
  "Inventory Pro",
];

export default function SuperAdminSubscriptionsPage() {
  const { brandOutlets, toggleOutletAddon } = usePos();
  const dueOrOverdue = brandOutlets.filter((b) => b.paymentStatus !== "paid").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions & Add-On Modules"
        description="Enable or disable modules per outlet and track renewal status."
      />

      {dueOrOverdue > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            <strong>Expiry Alerts:</strong> {dueOrOverdue} outlet(s) have upcoming or overdue renewals.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {brandOutlets.map((o) => (
          <div key={o.id} className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-ink-950">
                  {o.brandName} — {o.outletName}
                </h2>
                <p className="text-xs text-gray-500">
                  {o.plan} · ₹{o.annualFee.toLocaleString("en-IN")}/yr · Renews {o.renewalDate}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                  o.paymentStatus === "paid"
                    ? "bg-emerald-50 text-emerald-700"
                    : o.paymentStatus === "due"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-orange-50 text-orange-800"
                }`}
              >
                {o.paymentStatus}
              </span>
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 mb-2">
                Active Modules
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_ADDONS.map((addon) => {
                  const enabled = o.addons.includes(addon);
                  return (
                    <button
                      key={addon}
                      onClick={() => toggleOutletAddon(o.id, addon)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        enabled
                          ? "bg-brand-50 border-brand-500 text-brand-700"
                          : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100"
                      }`}
                    >
                      {enabled ? "✓ " : "+ "}
                      {addon}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
