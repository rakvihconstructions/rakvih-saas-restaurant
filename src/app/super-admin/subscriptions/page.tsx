"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ActionReview, type Review } from "@/components/admin/ActionReview";
import { supabaseRest } from "@/lib/supabase/client";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Globe,
  Layers,
  Lock,
  MessageCircle,
  Power,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { BrandOutlet } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { annualFees, subscriptionAmount } from "@/lib/subscriptionFees";
import { getOutletAccessState } from "@/lib/subscription";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type PlanName = "Core POS" | "Growth Suite" | "Enterprise";

const PLAN_BASE_ADDONS: Record<PlanName, string[]> = {
  "Core POS": [],
  "Growth Suite": ["KDS", "Token Display", "Captain App", "Online Storefront", "Inventory Pro"],
  Enterprise: [
    "KDS",
    "Token Display",
    "Captain App",
    "Online Storefront",
    "Self-Order Kiosk",
    "Inventory Pro",
  ],
};

const ALL_MODULES = [
  { key: "KDS", label: "Kitchen Display (KDS)" },
  { key: "Captain App", label: "Captain Waiter App" },
  { key: "Online Storefront", label: "Restaurant Website" },
  { key: "Token Display", label: "Token Display TV" },
  { key: "Self-Order Kiosk", label: "Self-Order Kiosk" },
  { key: "Inventory Pro", label: "Inventory & Recipes" },
];

export default function SuperAdminSubscriptionsPage() {
  const { brandOutlets, authProfile } = usePos();
  const [review, setReview] = useState<Review | null>(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "attention" | "suspended">("all");
  const [planFilter, setPlanFilter] = useState<"all" | PlanName>("all");

  // Record renewal / payment modal
  const [renewOutlet, setRenewOutlet] = useState<BrandOutlet | null>(null);
  const [renewCycle, setRenewCycle] = useState<"annual" | "monthly">("annual");
  const [renewRef, setRenewRef] = useState("");
  const [renewSaving, setRenewSaving] = useState(false);
  const [renewError, setRenewError] = useState("");

  const activeOutlets = brandOutlets.filter((o) => {
    const access = getOutletAccessState(o);
    return o.status === "active" && access.allowed;
  });

  const attentionOutlets = brandOutlets.filter((o) => {
    const access = getOutletAccessState(o);
    return (
      o.paymentStatus !== "paid" ||
      !access.allowed ||
      (access.daysRemaining !== null && access.daysRemaining <= 15)
    );
  });

  const suspendedOutlets = brandOutlets.filter((o) => o.status === "suspended");

  const totalArr = activeOutlets.reduce((sum, o) => sum + (Number(o.annualFee) || 0), 0);

  const matchingOutlets = brandOutlets.filter((o) => {
    const access = getOutletAccessState(o);
    const matchesSearch = [o.brandName, o.outletName, o.ownerEmail, o.city, o.slug]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase().trim());
    if (!matchesSearch) return false;
    if (planFilter !== "all" && o.plan !== planFilter) return false;
    if (statusFilter === "active") return o.status === "active" && access.allowed;
    if (statusFilter === "suspended") return o.status === "suspended";
    if (statusFilter === "attention") {
      return (
        o.paymentStatus !== "paid" ||
        !access.allowed ||
        (access.daysRemaining !== null && access.daysRemaining <= 15)
      );
    }
    return true;
  });

  const openRenewModal = (outlet: BrandOutlet) => {
    setRenewOutlet(outlet);
    setRenewCycle(outlet.billingCycle === "monthly" ? "monthly" : "annual");
    setRenewRef("");
    setRenewError("");
  };

  const handleRecordRenewal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewOutlet || renewSaving) return;
    if (renewRef.trim().length < 5) {
      setRenewError("Enter a valid payment reference (minimum 5 characters).");
      return;
    }
    setRenewSaving(true);
    setRenewError("");
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outletId: renewOutlet.id,
          cycle: renewCycle,
          reference: renewRef.trim(),
          manual: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRenewError(json.error || "Could not record renewal.");
        return;
      }
      setNotice(
        `Payment recorded for ${renewOutlet.brandName} (${renewOutlet.outletName}). Subscription extended.`,
      );
      setRenewOutlet(null);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setRenewError("Network error while recording payment.");
    } finally {
      setRenewSaving(false);
    }
  };

  const handleChangePlan = (outlet: BrandOutlet, nextPlan: PlanName) => {
    if (nextPlan === outlet.plan) return;
    const nextFee = annualFees[nextPlan];
    const nextAddons = Array.from(new Set([...PLAN_BASE_ADDONS[nextPlan], ...outlet.addons]));

    setReview({
      title: "Confirm plan tier change",
      summary:
        "This immediately updates the restaurant's active plan tier, annual base fee, and unlocked portals across POS, KDS, Captain, Kiosk, and Storefront.",
      details: [
        ["Outlet", `${outlet.brandName} · ${outlet.outletName}`],
        ["Plan change", `${outlet.plan} → ${nextPlan}`],
        ["New base fee", `₹${nextFee.toLocaleString("en-IN")}/year + GST`],
        ["Unlocked modules", nextAddons.length ? nextAddons.join(", ") : "Core POS & Owner Admin"],
      ],
      action: `Switch to ${nextPlan}`,
      run: async () => {
        const result = await supabaseRest<unknown[]>("brand_outlets", {
          method: "PATCH",
          query: new URLSearchParams({ id: "eq." + outlet.id }).toString(),
          body: {
            plan: nextPlan,
            annual_fee: nextFee,
            addons: nextAddons,
          },
        });
        if (result?.length !== 1) throw Error("Could not update plan. Refresh and try again.");
        await supabaseRest("audit_logs", {
          method: "POST",
          body: {
            id: crypto.randomUUID(),
            actor: authProfile?.email || "Super Admin",
            action: `Changed plan to ${nextPlan}`,
            target: `${outlet.brandName} · ${outlet.outletName}`,
            timestamp_label: new Date().toLocaleString("en-IN"),
          },
        }).catch(() => null);
        setNotice(`${outlet.brandName} switched to ${nextPlan}.`);
        window.dispatchEvent(new Event("rk-refresh"));
      },
    });
  };

  const handleToggleAccess = (outlet: BrandOutlet) => {
    const suspend = outlet.status !== "suspended";
    const nextStatus = suspend ? "suspended" : outlet.subscriptionEndsAt ? "active" : "trial";
    setReview({
      title: suspend ? "Suspend outlet access" : "Restore outlet access",
      summary: suspend
        ? "Suspending immediately locks POS billing, kitchen screens, staff apps, and the restaurant website."
        : "Restoring unlocks all apps and website access as long as the subscription date is valid.",
      details: [
        ["Outlet", `${outlet.brandName} · ${outlet.outletName}`],
        ["Status", `${outlet.status} → ${nextStatus}`],
      ],
      action: suspend ? "Suspend access" : "Restore access",
      danger: suspend,
      run: async () => {
        const result=await fetch("/api/admin/outlet-access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:outlet.id,previous:outlet.status,status:nextStatus})});
        if(!result.ok)throw Error("Could not update access status. Refresh and retry.");
        setNotice(`${outlet.brandName} access ${suspend ? "suspended" : "restored"}.`);
        window.dispatchEvent(new Event("rk-refresh"));
      },
    });
  };

  const renewAmountRupees = renewOutlet
    ? Math.round(subscriptionAmount(renewOutlet.plan, renewOutlet.annualFee, renewCycle) / 100)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions & Portal Access Control"
        description="Manage live paid plans, unlock or lock individual modules per outlet, record renewals, and send WhatsApp reminders."
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-soft">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
            Active Paid Outlets
          </p>
          <p className="mt-2 text-3xl font-extrabold text-ink-950">{activeOutlets.length}</p>
          <p className="mt-1 text-xs text-emerald-700 font-semibold">
            of {brandOutlets.length} total outlets
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-soft">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
            Active Annual Base Value
          </p>
          <p className="mt-2 text-3xl font-extrabold text-ink-950">
            ₹{totalArr.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-gray-500">Excluding 18% GST &amp; add-ons</p>
        </div>

        <div className="rounded-2xl bg-white border border-amber-200/80 p-5 shadow-soft">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
            Renewals / Attention
          </p>
          <p className="mt-2 text-3xl font-extrabold text-amber-900">{attentionOutlets.length}</p>
          <p className="mt-1 text-xs text-amber-700">Expiring ≤ 15 days or unpaid</p>
        </div>

        <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-soft">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
            Suspended Outlets
          </p>
          <p className="mt-2 text-3xl font-extrabold text-ink-950">{suspendedOutlets.length}</p>
          <p className="mt-1 text-xs text-gray-500">Blocked from POS &amp; website</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white border border-gray-200/80 p-4 shadow-soft">
        <input
          className="flex-1 min-w-[220px] rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#1E873C]"
          aria-label="Search subscriptions"
          placeholder="Search restaurant, branch, city, or owner email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All"],
              ["active", "Active"],
              ["attention", "Expiring / Due"],
              ["suspended", "Suspended"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold transition ${
                statusFilter === val
                  ? "bg-[#103821] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter by plan"
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value as "all" | PlanName)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-ink-900"
        >
          <option value="all">All Plans</option>
          <option value="Core POS">Core POS</option>
          <option value="Growth Suite">Growth Suite</option>
          <option value="Enterprise">Enterprise</option>
        </select>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {attentionOutlets.length > 0 && statusFilter === "all" && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-sm text-amber-900">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              <strong>Action Needed:</strong> {attentionOutlets.length} outlet(s) are expired, unpaid, or
              renewing within 15 days.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter("attention")}
            className="shrink-0 rounded-xl bg-amber-900 px-3 py-1.5 text-xs font-extrabold text-white"
          >
            View due
          </button>
        </div>
      )}

      {!matchingOutlets.length && (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          No restaurant subscriptions match your filters.
        </div>
      )}

      {/* Outlet Subscription & Access Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {matchingOutlets.map((o) => {
          const access = getOutletAccessState(o);
          const includedModules = PLAN_BASE_ADDONS[o.plan as PlanName] || [];
          const payableInclGst = Math.round(
            subscriptionAmount(o.plan, o.annualFee, o.billingCycle || "annual") / 100,
          );
          const renewalReminderText = [
            `Hi ${o.brandName} team,`,
            ``,
            `This is a reminder for your Rakvih POS *${o.plan}* (${o.billingCycle || "annual"}) subscription for *${o.outletName}*.`,
            `• Renewal Date: ${o.renewalDate}`,
            `• Amount (incl. 18% GST): ₹${payableInclGst.toLocaleString("en-IN")}`,
            ``,
            `Please reply once payment is completed so we can extend your access immediately.`,
          ].join("\n");

          return (
            <div
              key={o.id}
              className="bg-white rounded-2xl border border-gray-200/80 shadow-soft overflow-hidden flex flex-col justify-between"
            >
              {/* Header */}
              <div className="p-5 border-b border-gray-100 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EDF7E7] text-[#1E873C]">
                    <Store className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-extrabold text-base text-ink-950">
                        {o.brandName} — {o.outletName}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          o.status === "suspended"
                            ? "bg-red-50 text-red-700"
                            : !access.allowed
                              ? "bg-orange-50 text-orange-800"
                              : access.daysRemaining !== null && access.daysRemaining <= 15
                                ? "bg-amber-50 text-amber-800"
                                : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {o.status === "suspended"
                          ? "Suspended"
                          : !access.allowed
                            ? "Expired"
                            : access.daysRemaining !== null
                              ? `Active · ${access.daysRemaining}d left`
                              : "Active"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {o.ownerEmail || "No owner email"} · {o.city}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm font-extrabold text-ink-950">
                    ₹{payableInclGst.toLocaleString("en-IN")}
                    <span className="text-[11px] font-semibold text-gray-400">
                      /{o.billingCycle === "monthly" ? "mo" : "yr"} incl. GST
                    </span>
                  </p>
                  <p className="text-[11px] text-gray-500">Valid until {o.renewalDate}</p>
                </div>
              </div>

              {/* Plan Switcher & Live Module Access Matrix */}
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 border border-gray-200/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                    <Layers className="h-4 w-4 text-[#1E873C]" />
                    <span>Subscription Tier</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(["Core POS", "Growth Suite", "Enterprise"] as PlanName[]).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => handleChangePlan(o, tier)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                          o.plan === tier
                            ? "bg-[#103821] text-white"
                            : "bg-white border border-gray-200 text-gray-600 hover:border-green-400"
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                      Live Portal &amp; Module Access
                    </p>
                    <span className="text-[11px] font-semibold text-gray-400">
                      Core POS &amp; Owner Admin always included
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ALL_MODULES.map((mod) => {
                      const inBasePlan = includedModules.includes(mod.key);
                      const enabled = inBasePlan || o.addons.includes(mod.key);
                      return (
                        <button
                          key={mod.key}
                          type="button"
                          disabled={inBasePlan}
                          onClick={() => {
                            if (inBasePlan) return;
                            const next = o.addons.includes(mod.key)
                              ? o.addons.filter((a) => a !== mod.key)
                              : [...o.addons, mod.key];
                            setReview({
                              title: "Review module access change",
                              summary:
                                "This immediately enables or disables this add-on portal for the restaurant owner and staff.",
                              details: [
                                ["Outlet", `${o.brandName} · ${o.outletName}`],
                                ["Plan", o.plan],
                                ["Module", mod.label],
                                ["Change", enabled ? "Enabled → Disabled" : "Disabled → Enabled"],
                              ],
                              action: enabled ? "Disable module" : "Enable module",
                              danger: enabled,
                              run: async () => {
                                const result = await supabaseRest<unknown[]>("brand_outlets", {
                                  method: "PATCH",
                                  query: new URLSearchParams({
                                    id: "eq." + o.id,
                                  }).toString(),
                                  body: { addons: next },
                                });
                                if (result?.length !== 1)
                                  throw Error("The outlet changed. Refresh and review again.");
                                setNotice(`${mod.label} ${enabled ? "disabled" : "enabled"} for ${o.brandName}.`);
                                window.dispatchEvent(new Event("rk-refresh"));
                              },
                            });
                          }}
                          className={`flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border text-left transition ${
                            inBasePlan
                              ? "bg-emerald-50/70 border-emerald-200 text-emerald-900 cursor-default"
                              : enabled
                                ? "bg-brand-50 border-brand-500 text-brand-800 hover:bg-brand-100"
                                : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100"
                          }`}
                        >
                          <span className="truncate">{mod.label}</span>
                          {inBasePlan ? (
                            <Lock className="h-3 w-3 shrink-0 text-emerald-600" />
                          ) : enabled ? (
                            <Sparkles className="h-3 w-3 shrink-0 text-brand-600" />
                          ) : (
                            <span className="text-[10px] font-extrabold">+</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="px-5 py-3.5 bg-gray-50/80 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openRenewModal(o)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold transition"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Record Payment / Renew</span>
                  </button>
                  <a
                    href={buildWhatsAppUrl(o.websiteConfig?.contactPhone, renewalReminderText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-extrabold transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp Reminder</span>
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  {(includedModules.includes("Online Storefront") || o.addons.includes("Online Storefront")) && (
                    <Link
                      href={`/r/${o.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:border-green-400"
                    >
                      <Globe className="h-3.5 w-3.5 text-green-700" />
                      <span>Site</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleAccess(o)}
                    className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-extrabold border transition ${
                      o.status === "suspended"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                        : "bg-white border-red-200 text-red-700 hover:bg-red-50"
                    }`}
                  >
                    {o.status === "suspended" ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Restore</span>
                      </>
                    ) : (
                      <>
                        <Power className="h-3.5 w-3.5" />
                        <span>Suspend</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Record Payment / Renew Modal */}
      <Modal
        open={!!renewOutlet}
        onClose={() => setRenewOutlet(null)}
        title="Record Paid Renewal"
      >
        {renewOutlet && (
          <form onSubmit={handleRecordRenewal} className="space-y-4">
            {renewError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {renewError}
              </div>
            )}
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1">
              <p>
                <strong>Outlet:</strong> {renewOutlet.brandName} — {renewOutlet.outletName}
              </p>
              <p>
                <strong>Current Plan:</strong> {renewOutlet.plan} (Valid until {renewOutlet.renewalDate})
              </p>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Renewal Cycle</label>
              <select
                value={renewCycle}
                onChange={(e) => setRenewCycle(e.target.value as "annual" | "monthly")}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold"
              >
                <option value="annual">Annual (12 months)</option>
                <option value="monthly">Monthly (1 month)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Verified Payment Reference (UPI / UTR / Razorpay ID)
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={renewRef}
                onChange={(e) => setRenewRef(e.target.value)}
                placeholder="e.g. UPI-435198201234"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-mono"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Payable amount (incl. 18% GST):{" "}
                <strong className="text-ink-950">₹{renewAmountRupees.toLocaleString("en-IN")}</strong>
              </p>
            </div>
            <button
              type="submit"
              disabled={renewSaving || renewRef.trim().length < 5}
              className="w-full py-3 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{renewSaving ? "Recording Payment..." : "Confirm Payment & Extend Access"}</span>
            </button>
          </form>
        )}
      </Modal>

      <ActionReview review={review} close={() => setReview(null)} />
    </div>
  );
}
