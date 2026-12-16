"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  MessageCircle,
  Send,
  Sparkles,
  Store,
  AlertCircle,
  ChefHat,
  Smartphone,
  Tablet,
  Tv,
  Package,
  ArrowUpRight,
  Flag,
  X,
  Crown,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { supabaseQueries } from "@/lib/supabase/queries";
import { getOutletAccessState } from "@/lib/subscription";
import { annualFees } from "@/lib/subscriptionFees";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type PlanName = "Core POS" | "Growth Suite" | "Enterprise";
type PriorityLevel = "Low" | "Medium" | "High";

const PLAN_INCLUDED: Record<PlanName, string[]> = {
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

const ADDON_CATALOG = [
  {
    key: "KDS",
    name: "Kitchen Display System (KDS)",
    price: "₹3,000 / yr",
    icon: ChefHat,
    desc: "Station-wise digital KOT screen with live prep timers and one-tap bump.",
  },
  {
    key: "Captain App",
    name: "Captain Waiter App",
    price: "₹2,500 / yr",
    icon: Smartphone,
    desc: "Unlimited waiter devices for tableside order punching and running bills.",
  },
  {
    key: "Online Storefront",
    name: "Restaurant Website",
    price: "₹4,500 / yr",
    icon: Globe,
    desc: "Your own branded ordering & table reservation website with four themes.",
  },
  {
    key: "Self-Order Kiosk",
    name: "Self-Order Kiosk License",
    price: "₹5,000 / yr",
    icon: Tablet,
    desc: "Touchscreen QSR self-ordering with automatic token numbers.",
  },
  {
    key: "Token Display",
    name: "Token Display TV",
    price: "₹2,000 / yr",
    icon: Tv,
    desc: "Live lobby pickup screen showing preparing and ready order tokens.",
  },
  {
    key: "Inventory Pro",
    name: "Inventory & Recipes",
    price: "₹3,500 / yr",
    icon: Package,
    desc: "Ingredient stock tracking, recipe auto-deduction, purchase drafts, and wastage logs.",
  },
];

const ALL_PLANS: {
  name: PlanName;
  tagline: string;
  price: number;
  highlights: string[];
}[] = [
  {
    name: "Core POS",
    tagline: "Fast GST counter billing, table management, thermal receipts, and daily reports.",
    price: annualFees["Core POS"],
    highlights: ["POS Billing & KOT", "Table & Menu Manager", "GST & Day-End Reports"],
  },
  {
    name: "Growth Suite",
    tagline: "Adds Kitchen Display, Captain Waiter App, Token TV, Inventory & Restaurant Website.",
    price: annualFees["Growth Suite"],
    highlights: ["Everything in Core POS", "KDS + Captain + Token TV", "Website & Inventory Pro"],
  },
  {
    name: "Enterprise",
    tagline: "Full multi-channel suite including Self-Order Kiosk, Owner Mobile App & priority support.",
    price: annualFees.Enterprise,
    highlights: ["Everything in Growth", "Self-Order Kiosk", "Owner Mobile PWA & Priority SLA"],
  },
];

interface RequestDraft {
  type: "addon" | "plan";
  key: string;
  title: string;
  priceLabel: string;
}

export default function OwnerPlanAddonsPage() {
  const { currentBrandOutlet: outlet, tickets } = usePos();
  const [activeTab, setActiveTab] = useState<"addons" | "plans" | "requests">("addons");
  const [draft, setDraft] = useState<RequestDraft | null>(null);
  const [priority, setPriority] = useState<PriorityLevel>("Medium");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const planRequests = useMemo(() => {
    if (!outlet) return [];
    return tickets.filter(
      (t) =>
        t.category === "Account & Plan" &&
        (t.outletId === outlet.id || t.outletName === outlet.outletName),
    );
  }, [outlet, tickets]);

  if (!outlet) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Loading your restaurant plan details...
      </div>
    );
  }

  const access = getOutletAccessState(outlet);
  const planName = (outlet.plan || "Core POS") as PlanName;
  const includedKeys = PLAN_INCLUDED[planName] || [];
  const activeAddonKeys = outlet.addons || [];
  const openRequests = planRequests.filter((t) => t.status !== "Resolved");

  const hasOpenRequestFor = (label: string) =>
    openRequests.some((t) => t.subject.toLowerCase().includes(label.toLowerCase()));

  const openRequestModal = (item: RequestDraft) => {
    setDraft(item);
    setPriority("Medium");
    setNote("");
    setError("");
  };

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!outlet || !draft || submitting) return;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const time = new Date().toLocaleString("en-IN");
      const id = "TKT-" + crypto.randomUUID().slice(0, 12);
      const subject =
        draft.type === "addon"
          ? `Add-on Request: ${draft.title}`
          : `Plan Upgrade Request: ${draft.title}`;
      const baseText =
        draft.type === "addon"
          ? `Requesting add-on "${draft.title}" (${draft.priceLabel}) for ${outlet.brandName} — ${outlet.outletName} (Current plan: ${outlet.plan}). Priority: ${priority}.`
          : `Requesting plan upgrade to "${draft.title}" (${draft.priceLabel}) for ${outlet.brandName} — ${outlet.outletName} (Current plan: ${outlet.plan}). Priority: ${priority}.`;
      const fullMessage = note.trim() ? `${baseText}\n\nOwner note: ${note.trim()}` : baseText;

      const rows = await supabaseQueries.createSupportTicket(
        {
          id,
          outletId: outlet.id,
          outletName: outlet.outletName,
          subject,
          category: "Account & Plan",
          priority,
          status: "Open",
          createdAt: time,
          messages: [{ sender: outlet.outletName, text: fullMessage, time }],
        },
        outlet.id,
      );
      if (!Array.isArray(rows) || rows.length !== 1) {
        throw new Error("Could not submit request.");
      }
      setNotice(
        `Your ${priority} priority request for "${draft.title}" has been sent to the SaaS Admin team.`,
      );
      setDraft(null);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Could not send your request right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const priorityPillStyle = (p: PriorityLevel, selected: boolean) => {
    if (!selected) return "bg-white border-gray-200 text-gray-600 hover:bg-gray-50";
    if (p === "High") return "bg-red-50 border-red-400 text-red-700 ring-1 ring-red-200";
    if (p === "Medium") return "bg-amber-50 border-amber-400 text-amber-800 ring-1 ring-amber-200";
    return "bg-emerald-50 border-emerald-400 text-emerald-800 ring-1 ring-emerald-200";
  };

  return (
    <div className="space-y-6">
      {/* Current Subscription Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0B3624] via-[#124B32] to-[#1A633A] p-6 sm:p-7 text-white shadow-soft">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#ccf5ab]">
                <Crown className="h-3.5 w-3.5 text-[#FACC15]" />
                Active Plan
              </span>
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-extrabold text-emerald-100">
                {access.allowed
                  ? access.daysRemaining !== null
                    ? `${access.daysRemaining} days left`
                    : "Active"
                  : "Renewal Needed"}
              </span>
              {openRequests.length > 0 && (
                <span className="rounded-full bg-amber-400/25 px-3 py-1 text-[11px] font-extrabold text-amber-100">
                  {openRequests.length} pending request{openRequests.length > 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {outlet.websiteConfig?.logoUrl && (
                <img
                  src={outlet.websiteConfig.logoUrl}
                  alt={outlet.brandName}
                  className="size-11 rounded-xl bg-white object-contain p-1 shrink-0"
                />
              )}
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {outlet.plan}
                </h1>
                <p className="text-xs sm:text-sm text-emerald-100/85">
                  {outlet.brandName} ({outlet.outletName}) · Renews{" "}
                  <strong className="text-white">{outlet.renewalDate}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {(includedKeys.includes("Online Storefront") ||
              activeAddonKeys.includes("Online Storefront")) && (
              <Link
                href={`/r/${outlet.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-extrabold text-white transition"
              >
                <Globe className="h-4 w-4 text-[#ccf5ab]" />
                Live Website
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <a
              href={buildWhatsAppUrl(
                "+919840123456",
                `Hi Rakvih team, calling from ${outlet.brandName} (${outlet.outletName}). We are on ${outlet.plan} and want to discuss add-ons or a plan upgrade.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] hover:bg-[#1FB858] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Sales
            </a>
          </div>
        </div>
      </div>

      {/* Status Alerts */}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Clear 3-Tab Switcher: Add-ons | Plans | Your Requests */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-white border border-[#DCEAD5] p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("addons")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition inline-flex items-center gap-2 ${
              activeTab === "addons"
                ? "bg-[#103D2B] text-white shadow-xs"
                : "text-[#4A5C52] hover:bg-[#F4FAF0]"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Add-on Modules
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("plans")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition inline-flex items-center gap-2 ${
              activeTab === "plans"
                ? "bg-[#103D2B] text-white shadow-xs"
                : "text-[#4A5C52] hover:bg-[#F4FAF0]"
            }`}
          >
            <Layers className="w-4 h-4" />
            Plan Upgrades
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition inline-flex items-center gap-2 ${
              activeTab === "requests"
                ? "bg-[#103D2B] text-white shadow-xs"
                : "text-[#4A5C52] hover:bg-[#F4FAF0]"
            }`}
          >
            <Clock className="w-4 h-4" />
            My Requests
            {planRequests.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  activeTab === "requests"
                    ? "bg-white/20 text-white"
                    : "bg-[#ECF9E6] text-[#1E873C]"
                }`}
              >
                {planRequests.length}
              </span>
            )}
          </button>
        </div>

        <p className="text-xs text-[#64748B] font-medium">
          Every request goes straight to the SaaS Admin team with your chosen priority.
        </p>
      </div>

      {/* TAB 1: ADD-ON MODULES */}
      {activeTab === "addons" && (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ADDON_CATALOG.map((addon) => {
            const Icon = addon.icon;
            const isIncluded = includedKeys.includes(addon.key);
            const isActiveAddon = !isIncluded && activeAddonKeys.includes(addon.key);
            const isUnlocked = isIncluded || isActiveAddon;
            const pending = !isUnlocked && hasOpenRequestFor(addon.name);

            return (
              <div
                key={addon.key}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 bg-white transition ${
                  isUnlocked
                    ? "border-emerald-200 shadow-soft"
                    : "border-[#E3EFE0] shadow-soft hover:border-[#9AD489]"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isUnlocked
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#F3FAF0] text-[#1E873C]"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-[#16212E] leading-snug">
                          {addon.name}
                        </h3>
                        <p className="text-xs font-extrabold text-[#1E873C] mt-0.5">
                          {isIncluded ? "Included in Plan" : addon.price}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5A6B62]">{addon.desc}</p>
                </div>

                <div>
                  {isUnlocked ? (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 py-2.5 text-xs font-extrabold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{isIncluded ? "Included & Active" : "Active Add-on"}</span>
                    </div>
                  ) : pending ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab("requests")}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 py-2.5 text-xs font-extrabold text-amber-800 hover:bg-amber-100 transition"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>Requested — Track Status</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openRequestModal({
                          type: "addon",
                          key: addon.key,
                          title: addon.name,
                          priceLabel: addon.price,
                        })
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#39A94B] hover:brightness-105 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Request This Add-on</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 2: PLAN UPGRADES */}
      {activeTab === "plans" && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {ALL_PLANS.map((tier) => {
            const isCurrent = tier.name === planName;
            const tierRank = { "Core POS": 1, "Growth Suite": 2, Enterprise: 3 };
            const isUpgrade = tierRank[tier.name] > tierRank[planName];
            const pending = hasOpenRequestFor(tier.name);

            return (
              <div
                key={tier.name}
                className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 transition ${
                  isCurrent
                    ? "bg-[#F4FBF0] border-[#2E9240] ring-2 ring-[#2E9240]/15 shadow-soft"
                    : "bg-white border-[#E3EFE0] shadow-soft"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-[#16212E]">{tier.name}</h3>
                    {isCurrent && (
                      <span className="px-2.5 py-1 rounded-full bg-[#1E873C] text-white text-[10px] font-extrabold uppercase">
                        Current Plan
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-2xl font-extrabold text-[#16212E]">
                      ₹{tier.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-semibold text-[#64748B]"> / year + GST</span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#5A6B62]">{tier.tagline}</p>

                  <ul className="space-y-2 pt-2 border-t border-[#EDF4EA]">
                    {tier.highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-center gap-2 text-xs font-bold text-[#1A3A2A]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#2E9240] shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  {isCurrent ? (
                    <div className="w-full py-2.5 rounded-xl bg-white border border-[#C6E8B8] text-center text-xs font-extrabold text-[#1E873C]">
                      Active on {outlet.outletName}
                    </div>
                  ) : !isUpgrade ? (
                    <div className="w-full py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-center text-xs font-bold text-gray-500">
                      Included in your higher tier
                    </div>
                  ) : pending ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab("requests")}
                      className="w-full py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Upgrade Requested — View Status
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openRequestModal({
                          type: "plan",
                          key: tier.name,
                          title: tier.name,
                          priceLabel: `₹${tier.price.toLocaleString("en-IN")}/yr + GST`,
                        })
                      }
                      className="w-full py-3 rounded-xl bg-[#103D2B] hover:bg-[#19593E] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Request Upgrade to {tier.name}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 3: REQUEST HISTORY */}
      {activeTab === "requests" && (
        <section className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDF4EA] flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#16212E]">
                Your Plan &amp; Add-on Requests
              </h2>
              <p className="text-xs text-[#64748B]">
                Live status synced with the SaaS Admin team.
              </p>
            </div>
            <Link
              href="/owner/support"
              className="text-xs font-extrabold text-[#1E873C] hover:underline"
            >
              Open Full Support →
            </Link>
          </div>

          {planRequests.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Store className="w-8 h-8 text-[#8AA092] mx-auto" />
              <p className="text-sm font-extrabold text-[#16212E]">No requests yet</p>
              <p className="text-xs text-[#64748B]">
                Select any Add-on Module or Plan Upgrade to send a request with your chosen priority.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F0F5EE]">
              {planRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#16212E]">{req.subject}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          req.priority === "High"
                            ? "bg-red-100 text-red-700"
                            : req.priority === "Medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {req.priority} Priority
                      </span>
                    </div>
                    <p className="text-xs text-[#5A6B62] line-clamp-2">
                      {req.messages[0]?.text || "Submitted to SaaS Admin"}
                    </p>
                    <p className="text-[11px] text-[#8AA092]">Submitted: {req.createdAt}</p>
                  </div>

                  <span
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-extrabold ${
                      req.status === "Resolved"
                        ? "bg-emerald-100 text-emerald-700"
                        : req.status === "In Progress"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* REQUEST MODAL WITH LOW / MEDIUM / HIGH PRIORITY */}
      {draft && (
        <div className="fixed inset-0 z-50 bg-[#0B2318]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-elevated border border-[#DCEAD5] overflow-hidden">
            <div className="px-6 py-4 bg-[#F5FBF1] border-b border-[#E5EFE0] flex items-center justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                  {draft.type === "addon" ? "Add-on Activation Request" : "Plan Upgrade Request"}
                </p>
                <h3 className="text-base font-extrabold text-[#16212E] mt-0.5">{draft.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="p-1.5 rounded-full hover:bg-white text-[#5A6B62]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submitRequest} className="p-6 space-y-5">
              <div className="rounded-2xl bg-[#F8FCF5] border border-[#E3EFE0] px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-bold text-[#5A6B62]">Estimated Price</span>
                <span className="text-sm font-extrabold text-[#1E873C]">{draft.priceLabel}</span>
              </div>

              {/* Priority Selector */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
                  <Flag className="w-3.5 h-3.5 text-[#1E873C]" />
                  Request Priority
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Low", "Medium", "High"] as PriorityLevel[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setPriority(level)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition ${priorityPillStyle(
                        level,
                        priority === level,
                      )}`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#64748B]">
                  {priority === "High"
                    ? "Urgent — flagged at the top of the SaaS Admin queue."
                    : priority === "Medium"
                      ? "Standard — our onboarding team responds within business hours."
                      : "Low — schedule activation at your convenience."}
                </p>
              </div>

              {/* Optional Note */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-[#16212E] block">
                  Note for SaaS Team <span className="font-medium text-[#8AA092]">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={800}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="E.g. Please enable before Friday evening rush, or call our manager at..."
                  className="w-full rounded-2xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-xs text-[#16212E] focus:outline-none focus:border-[#2E9240] focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-extrabold text-gray-600 hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#39A94B] hover:brightness-105 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? "Sending..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
