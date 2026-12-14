"use client";

import React, { useState } from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminSettingsPage() {
  const [defaultGst, setDefaultGst] = useState("5% GST (2.5% CGST + 2.5% SGST)");
  const [autoSuspend, setAutoSuspend] = useState(true);
  const [graceDays, setGraceDays] = useState("7");
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        description="Configure global GST defaults, subscription grace windows, and integration toggles."
      />

      <div className="max-w-2xl bg-white rounded-2xl border border-gray-200/80 shadow-soft p-6 space-y-5">
        <div className="flex items-center gap-2 text-ink-950 font-extrabold">
          <ShieldCheck className="w-5 h-5 text-brand-600" />
          <h2>Tax &amp; Subscription Rules</h2>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5">Default Restaurant GST Rule</label>
            <select
              value={defaultGst}
              onChange={(e) => setDefaultGst(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
            >
              <option>5% GST (2.5% CGST + 2.5% SGST)</option>
              <option>18% GST (9% CGST + 9% SGST)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1.5">Renewal Grace Period (Days)</label>
            <input
              type="number"
              value={graceDays}
              onChange={(e) => setGraceDays(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>

          <label className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-200/70 cursor-pointer">
            <div>
              <p className="text-xs font-extrabold text-ink-950">Auto-Suspend Expired Outlets</p>
              <p className="text-[11px] text-gray-500">Automatically lock POS access after grace period ends</p>
            </div>
            <input
              type="checkbox"
              checked={autoSuspend}
              onChange={(e) => setAutoSuspend(e.target.checked)}
              className="rounded text-brand-600"
            />
          </label>

          <button
            onClick={() => {
              setSaved(true);
              setTimeout(() => setSaved(false), 2500);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 shadow-brand"
          >
            {saved && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            <span>{saved ? "Saved Settings" : "Save Changes"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
