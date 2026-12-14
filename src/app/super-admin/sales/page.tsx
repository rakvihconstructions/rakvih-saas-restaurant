"use client";

import React from "react";
import { usePos } from "@/context/PosContext";
import { DemoLead } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminSalesPage() {
  const { demoLeads, brandOutlets, updateLeadStatus, toggleOnboardingStep } = usePos();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Leads & Onboarding"
        description="Manage incoming website demo requests and track outlet go-live checklists."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Website Demo Leads ({demoLeads.length})</h2>
          <div className="space-y-3">
            {demoLeads.map((lead) => (
              <div
                key={lead.id}
                className="p-4 rounded-xl border border-gray-200/80 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-sm text-ink-950">{lead.restaurantName}</p>
                    <span className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[10px] font-bold text-gray-600">
                      {lead.outletCount}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {lead.name} · {lead.phone} · {lead.city || "India"} ({lead.outletType})
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{lead.createdAt}</p>
                </div>
                <select
                  value={lead.status}
                  onChange={(e) => updateLeadStatus(lead.id, e.target.value as DemoLead["status"])}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-ink-900"
                >
                  <option value="New">New Lead</option>
                  <option value="Demo Scheduled">Demo Scheduled</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="Converted">Converted</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Outlet Onboarding Checklists</h2>
          <div className="space-y-4">
            {brandOutlets.map((o) => {
              const doneCount = o.onboardingSteps.filter((s) => s.done).length;
              const pct = Math.round((doneCount / o.onboardingSteps.length) * 100);
              return (
                <div key={o.id} className="p-4 rounded-xl border border-gray-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold text-ink-950">{o.brandName}</p>
                    <span className="text-xs font-bold text-brand-600">{pct}% Ready</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="space-y-1.5 pt-1">
                    {o.onboardingSteps.map((step, idx) => (
                      <label key={step.label} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={step.done}
                          onChange={() => toggleOnboardingStep(o.id, idx)}
                          className="rounded border-gray-300 text-brand-600"
                        />
                        <span className={step.done ? "line-through text-gray-400" : "font-medium"}>
                          {step.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
