"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  Lock,
  MessageCircle,
  Send,
  Sparkles,
  Store,
  AlertCircle,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { supabaseQueries } from "@/lib/supabase/queries";
import { getOutletAccessState } from "@/lib/subscription";
import { annualFees } from "@/lib/subscriptionFees";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type PlanName = "Core POS" | "Growth Suite" | "Enterprise";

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
    desc: "Station-wise digital KOT screen with live prep timers and one-tap bump.",
  },
  {
    key: "Captain App",
    name: "Captain Waiter App",
    price: "₹2,500 / yr",
    desc: "Unlimited waiter devices for tableside order punching and running bills.",
  },
  {
    key: "Online Storefront",
    name: "Restaurant Website",
    price: "₹4,500 / yr",
    desc: "Your own branded ordering & table reservation website with four themes.",
  },
  {
    key: "Self-Order Kiosk",
    name: "Self-Order Kiosk License",
    price: "₹5,000 / yr",
    desc: "Touchscreen QSR self-ordering with automatic token numbers.",
  },
  {
    key: "Token Display",
    name: "Token Display TV",
    price: "₹2,000 / yr",
    desc: "Live lobby pickup screen showing preparing and ready order tokens.",
  },
  {
    key: "Inventory Pro",
    name: "Inventory & Recipes",
    price: "₹3,500 / yr",
    desc: "Ingredient stock tracking, recipe auto-deduction, purchase drafts, and wastage logs.",
  },
];

const UPGRADE_TIERS: { name: PlanName; tagline: string; price: number }[] = [
  {
    name: "Growth Suite",
    tagline: "Adds KDS, Captain App, Token TV, Inventory & Recipes, and Restaurant Website.",
    price: annualFees["Growth Suite"],
  },
  {
    name: "Enterprise",
    tagline: "Full suite including Self-Order Kiosk, Owner Mobile Dashboard, and custom domain.",
    price: annualFees.Enterprise,
  },
];

export default function OwnerPlanAddonsPage() {
  const { currentBrandOutlet: outlet, tickets } = usePos();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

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

  const openRequests = tickets.filter(
    (t) =>
      t.status !== "Resolved" &&
      t.category === "Account & Plan" &&
      (t.outletId === outlet.id || t.outletName === outlet.outletName),
  );

  const hasOpenRequestFor = (label: string) =>
    openRequests.some((t) => t.subject.toLowerCase().includes(label.toLowerCase()));

  async function requestUpgradeOrAddon(key: string, subject: string, message: string) {
    if (!outlet || busyKey) return;
    setBusyKey(key);
    setError("");
    setNotice("");
    try {
      const time = new Date().toLocaleString("en-IN");
      const id = "TKT-" + crypto.randomUUID().slice(0, 12);
      const rows = await supabaseQueries.createSupportTicket(
        {
          id,
          outletId: outlet.id,
          outletName: outlet.outletName,
          subject,
          category: "Account & Plan",
          priority: "High",
          status: "Open",
          createdAt: time,
          messages: [{ sender: outlet.outletName, text: message, time }],
        },
        outlet.id,
      );
      if (!Array.isArray(rows) || rows.length !== 1) throw Error("Could not submit request.");
      setNotice(`Request sent: "${subject}". Our team will contact you to activate it.`);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Could not send your request right now. Please try again.");
    } finally {
      setBusyKey(null);
    }
  }

  const upgradeOptions =
    planName === "Core POS"
      ? UPGRADE_TIERS
      : planName === "Growth Suite"
        ? UPGRADE_TIERS.filter((t) => t.name === "Enterprise")
        : [];

  return (
    <div className="space-y-6">
      {/* Current Plan Banner */}
      <div className="rounded-3xl bg-[#0b3624] p-6 sm:p-8 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#ccf5ab]">
              <Store className="h-3.5 w-3.5" />
              Active Subscription
            </span>
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold text-emerald-200">
              {access.allowed
                ? access.daysRemaining !== null
                  ? `${access.daysRemaining} days remaining`
                  : "Active"
                : "Renewal Needed"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {outlet.plan} · {outlet.brandName} ({outlet.outletName})
          </h1>
          <p className="text-sm text-emerald-100/85">
            Billing cycle: <strong className="text-white capitalize">{outlet.billingCycle || "annual"}</strong> ·
            Valid until <strong className="text-white">{outlet.renewalDate}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {includedKeys.includes("Online Storefront") || activeAddonKeys.includes("Online Storefront") ? (
            <Link
              href={`/r/${outlet.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-extrabold text-white transition"
            >
              <Globe className="h-4 w-4 text-[#ccf5ab]" />
              View Website
            </Link>
          ) : null}
          <a
            href={buildWhatsAppUrl(
              "+919840123456",
              `Hi Rakvih team, I am calling from ${outlet.brandName} (${outlet.outletName}). We are on ${outlet.plan} and would like to discuss add-ons or a plan upgrade.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] hover:bg-[#1FB858] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Sales Team
          </a>
        </div>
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

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add-on Modules Catalog */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-ink-950">Add-on Modules</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              See which modules are active on your outlet and request new ones anytime.
            </p>
          </div>
          <Link href="/owner/support" className="text-xs font-extrabold text-[#1E873C] hover:underline">
            View all requests in Support →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ADDON_CATALOG.map((addon) => {
            const isIncluded = includedKeys.includes(addon.key);
            const isActiveAddon = !isIncluded && activeAddonKeys.includes(addon.key);
            const isUnlocked = isIncluded || isActiveAddon;
            const pending = !isUnlocked && hasOpenRequestFor(addon.name);

            return (
              <div
                key={addon.key}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                  isUnlocked
                    ? "bg-white border-emerald-200/90 shadow-soft"
                    : "bg-white border-gray-200/80 shadow-soft"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-ink-950">{addon.name}</h3>
                    {isIncluded ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Included
                      </span>
                    ) : isActiveAddon ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-extrabold text-brand-700">
                        <Sparkles className="h-3 w-3" /> Active Add-on
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-extrabold text-ink-900">
                        {addon.price}
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-gray-600">{addon.desc}</p>
                </div>

                <div>
                  {isUnlocked ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Unlocked in your workspace</span>
                    </div>
                  ) : pending ? (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-extrabold text-amber-800 w-full justify-center">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Requested — Pending Approval</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey === addon.key}
                      onClick={() =>
                        requestUpgradeOrAddon(
                          addon.key,
                          `Add-on Request: ${addon.name}`,
                          `Hi Rakvih team, we would like to enable the "${addon.name}" (${addon.price}) add-on for ${outlet.brandName} — ${outlet.outletName} (Current plan: ${outlet.plan}). Please share payment details and activate it.`,
                        )
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{busyKey === addon.key ? "Sending Request..." : "Request Add-on"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Upgrade Plan Tier */}
      {upgradeOptions.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#1E873C]" />
            <h2 className="text-xl font-extrabold text-ink-950">Upgrade Your Plan</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upgradeOptions.map((tier) => {
              const pending = hasOpenRequestFor(`Upgrade to ${tier.name}`);
              return (
                <div
                  key={tier.name}
                  className="rounded-2xl border border-green-900/15 bg-[#F6FBF0] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-ink-950">{tier.name}</h3>
                      <span className="text-sm font-extrabold text-[#1E873C]">
                        ₹{tier.price.toLocaleString("en-IN")}/yr + GST
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{tier.tagline}</p>
                  </div>

                  {pending ? (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-extrabold text-amber-800 justify-center">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Upgrade Requested — Pending Team Follow-up</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey === tier.name}
                      onClick={() =>
                        requestUpgradeOrAddon(
                          tier.name,
                          `Plan Upgrade Request: Upgrade to ${tier.name}`,
                          `Hi Rakvih team, we would like to upgrade ${outlet.brandName} — ${outlet.outletName} from ${outlet.plan} to ${tier.name} (₹${tier.price.toLocaleString("en-IN")}/yr + GST). Please contact us with upgrade details.`,
                        )
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-[#103821] hover:bg-[#1a5232] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>
                        {busyKey === tier.name ? "Sending Request..." : `Request Upgrade to ${tier.name}`}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
