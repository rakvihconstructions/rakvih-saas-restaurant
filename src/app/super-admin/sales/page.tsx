"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  MessageCircle,
  Send,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { DemoLead } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { annualFees, subscriptionAmount } from "@/lib/subscriptionFees";
import {
  buildActivationWhatsAppMessage,
  buildDemoMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

type PlanOption = "Core POS" | "Growth Suite" | "Enterprise";
type BillingCycle = "annual" | "monthly";

function parseRequestedPlan(outletCount: string): PlanOption {
  if (outletCount.startsWith("Core POS")) return "Core POS";
  if (outletCount.startsWith("Enterprise")) return "Enterprise";
  return "Growth Suite";
}

function parseRequestedCycle(outletCount: string): BillingCycle {
  return outletCount.toLowerCase().includes("monthly") ? "monthly" : "annual";
}

interface IssuedCredentials {
  brandName: string;
  phone: string;
  email: string;
  plan: PlanOption;
  cycle: BillingCycle;
  slug: string;
  renewalLabel: string;
  setupLink: string;
  isResend?: boolean;
}

export default function SuperAdminSalesPage() {
  const { demoLeads, brandOutlets, updateLeadStatus, toggleOnboardingStep } = usePos();

  const [reviewLead, setReviewLead] = useState<DemoLead | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption>("Growth Suite");
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>("annual");
  const [paymentRef, setPaymentRef] = useState("");
  const [approving, setApproving] = useState(false);
  const [resendingLeadId, setResendingLeadId] = useState<string | null>(null);
  const [approveError, setApproveError] = useState("");
  const [issued, setIssued] = useState<IssuedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const openApproveModal = (lead: DemoLead) => {
    setReviewLead(lead);
    setSelectedPlan(parseRequestedPlan(lead.outletCount || ""));
    setSelectedCycle(parseRequestedCycle(lead.outletCount || ""));
    setPaymentRef("");
    setApproveError("");
    setIssued(null);
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewLead || approving || reviewLead.status === "Converted") return;
    if (paymentRef.trim().length < 5) {
      setApproveError("Enter the verified payment reference (UPI / UTR / Razorpay ID, min 5 characters).");
      return;
    }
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
          cycle: selectedCycle,
          paymentRef: paymentRef.trim(),
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setApproveError(json.error || "Could not activate this paid plan.");
        setApproving(false);
        return;
      }

      window.dispatchEvent(new Event("rk-refresh"));
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setIssued({
        brandName: reviewLead.restaurantName,
        phone: reviewLead.phone || "",
        email: json.email,
        plan: json.plan,
        cycle: json.cycle || selectedCycle,
        slug: json.slug,
        renewalLabel: json.renewalLabel,
        setupLink: json.setupLink || `${origin}/login`,
      });
    } catch {
      setApproveError("Network error while activating plan.");
    } finally {
      setApproving(false);
    }
  };

  const handleResendLink = async (lead: DemoLead) => {
    if (!lead.email || resendingLeadId) return;
    setResendingLeadId(lead.id);
    setApproveError("");
    try {
      const res = await fetch("/api/admin/resend-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: lead.email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReviewLead(lead);
        setIssued(null);
        setApproveError(json.error || "Could not generate a fresh link.");
        return;
      }
      const matchedOutlet = brandOutlets.find(
        (o) => o.ownerEmail?.toLowerCase() === lead.email?.toLowerCase(),
      );
      setReviewLead(lead);
      setIssued({
        brandName: matchedOutlet?.brandName || lead.restaurantName,
        phone: lead.phone || "",
        email: json.email,
        plan: (matchedOutlet?.plan as PlanOption) || parseRequestedPlan(lead.outletCount || ""),
        cycle: (matchedOutlet?.billingCycle as BillingCycle) || parseRequestedCycle(lead.outletCount || ""),
        slug: matchedOutlet?.slug || "",
        renewalLabel: matchedOutlet?.renewalDate || "",
        setupLink: json.setupLink,
        isResend: true,
      });
    } catch {
      setReviewLead(lead);
      setIssued(null);
      setApproveError("Network error while generating a fresh link.");
    } finally {
      setResendingLeadId(null);
    }
  };

  const getWhatsAppShareDetails = (cred: IssuedCredentials) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const loginUrl = `${origin}/login`;
    const storefrontUrl =
      cred.plan !== "Core POS" && cred.slug ? `${origin}/r/${cred.slug}` : undefined;
    const message = buildActivationWhatsAppMessage({
      brandName: cred.brandName,
      plan: cred.plan,
      cycle: cred.cycle,
      renewalLabel: cred.renewalLabel,
      email: cred.email,
      setupLink: cred.setupLink,
      loginUrl,
      storefrontUrl,
      isResend: cred.isResend,
    });
    return {
      message,
      whatsappUrl: buildWhatsAppUrl(cred.phone, message),
    };
  };

  const copyCredentials = async () => {
    if (!issued) return;
    const { message } = getWhatsAppShareDetails(issued);
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      setApproveError("Clipboard unavailable. Select the owner details and copy them manually.");
      return;
    }
    setApproveError("");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const payableRupees = Math.round(
    subscriptionAmount(selectedPlan, annualFees[selectedPlan], selectedCycle) / 100,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Demo Requests & Paid Onboarding"
        description="Contact leads on WhatsApp, show a live demo, and activate their paid plan with a one-click WhatsApp setup link."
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
              No demo requests yet. New requests submitted on your website will appear here so you can
              contact them on WhatsApp and schedule a live demo.
            </div>
          ) : (
            <div className="space-y-3">
              {demoLeads.map((lead) => {
                const demoWaUrl = buildWhatsAppUrl(
                  lead.phone,
                  buildDemoMessage({
                    name: lead.name,
                    restaurantName: lead.restaurantName,
                    plan: parseRequestedPlan(lead.outletCount || ""),
                  }),
                );

                return (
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
                            Paid &amp; Active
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

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {lead.status !== "Converted" ? (
                        <>
                          <a
                            href={demoWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (lead.status === "New") {
                                updateLeadStatus(lead.id, "Demo Scheduled");
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-extrabold shadow-xs transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Demo</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => openApproveModal(lead)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold shadow-xs transition"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Activate Plan</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={!lead.email || resendingLeadId === lead.id}
                          onClick={() => handleResendLink(lead)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-extrabold shadow-xs transition disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {resendingLeadId === lead.id ? "Generating..." : "Resend Link (WhatsApp)"}
                          </span>
                        </button>
                      )}
                      <select
                        disabled={lead.status === "Converted"}
                        aria-label={`Pipeline status for ${lead.restaurantName}`}
                        value={lead.status}
                        onChange={(e) => updateLeadStatus(lead.id, e.target.value as DemoLead["status"])}
                        className="px-2.5 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-ink-900"
                      >
                        <option value="New">Pending Review</option>
                        <option value="Demo Scheduled">Demo Scheduled</option>
                        <option value="Onboarding">Onboarding</option>
                        {lead.status === "Converted" && <option value="Converted">Paid &amp; Active</option>}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Outlet Onboarding Checklists</h2>
          {brandOutlets.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              No active restaurants yet. Activate a paid plan after your live demo to provision the outlet.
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
                      <div
                        className="h-full bg-brand-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="space-y-1.5 pt-1">
                      {o.onboardingSteps.map((step, idx) => (
                        <label
                          key={step.label}
                          className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer"
                        >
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

      {/* Activate Paid Plan / Send Link via WhatsApp Modal */}
      <Modal
        open={!!reviewLead}
        onClose={() => setReviewLead(null)}
        title={
          issued
            ? issued.isResend
              ? "Resend Setup Link on WhatsApp"
              : "Paid Plan Active — Send Link on WhatsApp"
            : "Activate Paid Subscription"
        }
      >
        {issued && approveError && (
          <p role="alert" className="text-sm text-red-800 mb-3">
            {approveError}
          </p>
        )}
        {issued ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-900 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">
                  {issued.isResend ? "Fresh Setup Link Ready" : "Paid Subscription Activated"}
                </p>
                <p className="mt-0.5">
                  Send the setup link below directly to <strong>{issued.brandName}</strong> on WhatsApp
                  so the owner can set their password and log in immediately.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs font-mono break-all">
              <p>
                <strong>Package:</strong> {issued.plan} ({issued.cycle === "monthly" ? "Monthly" : "Annual"}
                {issued.renewalLabel ? ` · valid until ${issued.renewalLabel}` : ""})
              </p>
              <p>
                <strong>Owner Email:</strong> {issued.email}
              </p>
              <p>
                <strong>Setup Link:</strong> {issued.setupLink}
              </p>
              {issued.plan !== "Core POS" && issued.slug && (
                <p>
                  <strong>Storefront:</strong> /r/{issued.slug}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={getWhatsAppShareDetails(issued).whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send via WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={copyCredentials}
                className="py-2.5 px-4 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Copied!" : "Copy Message"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewLead(null);
                  if (!issued.isResend) window.location.reload();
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
                <p>
                  <strong>Restaurant:</strong> {reviewLead.restaurantName}
                </p>
                <p>
                  <strong>Owner:</strong> {reviewLead.name} ({reviewLead.phone})
                </p>
                <p>
                  <strong>Owner Email:</strong> {reviewLead.email || "Missing — add before activating"}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Paid Package</label>
                  <select
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value as PlanOption)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold"
                  >
                    <option value="Core POS">Core POS (Admin + POS Billing)</option>
                    <option value="Growth Suite">Growth Suite (+ KDS, Captain, Website)</option>
                    <option value="Enterprise">Enterprise (Full Suite + Kiosk)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Billing Cycle</label>
                  <select
                    value={selectedCycle}
                    onChange={(e) => setSelectedCycle(e.target.value as BillingCycle)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold"
                  >
                    <option value="annual">Annual (12 months)</option>
                    <option value="monthly">Monthly (1 month)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Verified Payment Reference (UPI / UTR / Razorpay ID)
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. UPI-435198201234 or pay_Pz91xAbc"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-mono"
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  Amount received (incl. 18% GST):{" "}
                  <strong className="text-ink-950">₹{payableRupees.toLocaleString("en-IN")}</strong> · No
                  free trial is created.
                </p>
              </div>

              <button
                type="submit"
                disabled={approving || !reviewLead.email || paymentRef.trim().length < 5}
                className="w-full py-3 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {approving ? "Activating Paid Plan..." : "Activate Paid Plan & Generate WhatsApp Link"}
                </span>
              </button>
            </form>
          )
        )}
      </Modal>
    </div>
  );
}
