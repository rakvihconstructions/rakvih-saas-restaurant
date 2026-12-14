"use client";

import React, { useState } from "react";
import { CheckCircle2, Copy, Check, KeyRound, ShieldCheck, AlertCircle } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { DemoLead } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

type PlanOption = "Core POS" | "Growth Suite" | "Enterprise";

function parseRequestedPlan(outletCount: string): PlanOption {
  if (outletCount.startsWith("Core POS")) return "Core POS";
  if (outletCount.startsWith("Enterprise")) return "Enterprise";
  return "Growth Suite";
}

interface IssuedCredentials {
  brandName: string;
  email: string;
  plan: PlanOption;
  slug: string;
  renewalLabel: string;
}

export default function SuperAdminSalesPage() {
  const { demoLeads, brandOutlets, updateLeadStatus, toggleOnboardingStep } = usePos();

  const [reviewLead, setReviewLead] = useState<DemoLead | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption>("Growth Suite");
  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState("");
  const [issued, setIssued] = useState<IssuedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const openApproveModal = (lead: DemoLead) => {
    setReviewLead(lead);
    setSelectedPlan(parseRequestedPlan(lead.outletCount || ""));
    setApproveError("");
    setIssued(null);
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewLead) return;
    setApproving(true);
    setApproveError("");

    try {
      const res = await fetch("/api/admin/approve-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: reviewLead.id,
          brandName: reviewLead.restaurantName,
          outletName: "Main Branch",
          city: reviewLead.city || "India",
          outletType: reviewLead.outletType || "Fine Dine",
          ownerName: reviewLead.name,
          email: reviewLead.email,
          plan: selectedPlan,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setApproveError(json.error || "Could not approve this request.");
        setApproving(false);
        return;
      }

      updateLeadStatus(reviewLead.id, "Converted");
      setIssued({
        brandName: reviewLead.restaurantName,
        email: json.email,
        plan: json.plan,
        slug: json.slug,
        renewalLabel: json.renewalLabel,
      });
    } catch {
      setApproveError("Network error while approving request.");
    } finally {
      setApproving(false);
    }
  };

  const copyCredentials = () => {
    if (!issued) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = [
      `Welcome to RAKVIH Restaurant OS — ${issued.brandName}`,
      `Package: ${issued.plan} (30-Day Trial valid until ${issued.renewalLabel})`,
      `Login Portal: ${origin}/login`,
      `Owner Email ID: ${issued.email}`,
      issued.plan !== "Core POS" ? `Online Storefront: ${origin}/r/${issued.slug}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trial Requests & Onboarding"
        description="Review incoming demo/trial requests, assign their exact package, and issue verified Owner Login credentials."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink-950">
              Pending &amp; Recent Demo Requests ({demoLeads.length})
            </h2>
          </div>

          {demoLeads.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-500">
              No demo or trial requests yet. New requests submitted on your website will appear here for review.
            </div>
          ) : (
            <div className="space-y-3">
              {demoLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-4 rounded-xl border border-gray-200/80 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-extrabold text-sm text-ink-950">{lead.restaurantName}</p>
                      <span className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[10px] font-bold text-gray-600">
                        {lead.outletCount}
                      </span>
                      {lead.status === "Converted" && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                          Approved &amp; Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {lead.name} · {lead.phone} · {lead.email || "No email"}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {lead.city || "India"} ({lead.outletType}) · {lead.createdAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {lead.status !== "Converted" && (
                      <button
                        type="button"
                        onClick={() => openApproveModal(lead)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold shadow-xs transition"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Approve &amp; Issue ID</span>
                      </button>
                    )}
                    <select
                      value={lead.status}
                      onChange={(e) => updateLeadStatus(lead.id, e.target.value as DemoLead["status"])}
                      className="px-2.5 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-ink-900"
                    >
                      <option value="New">Pending Review</option>
                      <option value="Demo Scheduled">Demo Scheduled</option>
                      <option value="Onboarding">Onboarding</option>
                      <option value="Converted">Approved</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Outlet Onboarding Checklists</h2>
          {brandOutlets.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              No active restaurants yet. Approve a trial request to provision your first outlet.
            </p>
          ) : (
            <div className="space-y-4">
              {brandOutlets.map((o) => {
                const doneCount = o.onboardingSteps.filter((s) => s.done).length;
                const pct = Math.round((doneCount / Math.max(1, o.onboardingSteps.length)) * 100);
                return (
                  <div key={o.id} className="p-4 rounded-xl border border-gray-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-extrabold text-ink-950">{o.brandName}</p>
                        <p className="text-[10px] font-bold text-emerald-700">{o.plan}</p>
                      </div>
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
          )}
        </div>
      </div>

      {/* Review & Approve Modal */}
      <Modal
        open={!!reviewLead}
        onClose={() => setReviewLead(null)}
        title={issued ? "Owner invitation sent" : "Review & Approve 30-Day Trial"}
      >
        {issued ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-900 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">Account Created &amp; 30-Day Trial Active</p>
                <p className="mt-0.5">
                  A private setup link was emailed to <strong>{issued.brandName}</strong>. They will only see modules included in <strong>{issued.plan}</strong>.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs font-mono">
              <p><strong>Package:</strong> {issued.plan} (expires {issued.renewalLabel})</p>
              <p><strong>Login URL:</strong> /login</p>
              <p><strong>Owner ID:</strong> {issued.email}</p>
              {issued.plan !== "Core POS" && (
                <p><strong>Storefront:</strong> /r/{issued.slug}</p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={copyCredentials}
                className="flex-1 py-2.5 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Copied!" : "Copy workspace details"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewLead(null);
                  window.location.reload();
                }}
                className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-ink-900"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          reviewLead && (
            <form onSubmit={handleApprove} className="space-y-4">
              {approveError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{approveError}</span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1">
                <p><strong>Restaurant:</strong> {reviewLead.restaurantName}</p>
                <p><strong>Owner:</strong> {reviewLead.name} ({reviewLead.phone})</p>
                <p><strong>Owner Email ID:</strong> {reviewLead.email || "Missing — add before approving"}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Assign Package (Strictly Gates Modules)
                </label>
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value as PlanOption)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold"
                >
                  <option value="Core POS">Core POS (Owner Admin + POS Billing only)</option>
                  <option value="Growth Suite">Growth Suite (+ KDS, Captain, Token TV, QR, Inventory, Storefront)</option>
                  <option value="Enterprise">Enterprise (Full Suite + Self-Order Kiosk &amp; Owner Mobile)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={approving || !reviewLead.email}
                className="w-full py-3 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{approving ? "Approving & Creating Account..." : "Approve & Create Owner Login"}</span>
              </button>
            </form>
          )
        )}
      </Modal>
    </div>
  );
}
