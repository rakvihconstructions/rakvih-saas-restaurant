"use client";

import React from "react";
import Link from "next/link";
import {
  TrendingUp,
  Building2,
  Users,
  LifeBuoy,
  ArrowRight,
  AlertTriangle,
  Activity,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { canManage } from "@/lib/adminAccess";
import { usePos } from "@/context/PosContext";
import { StatCard } from "@/components/ui/StatCard";
import { PageHeader } from "@/components/ui/PageHeader";

import { readPages } from "@/lib/supabase/queries";
import { getOutletAccessState } from "@/lib/subscription";
export default function SuperAdminOverviewPage() {
  const { brandOutlets, demoLeads, tickets, authProfile } = usePos();

  const [failed, setFailed] = React.useState(false);
  const [payments, setPayments] = React.useState<{ paid_at: string; amount_paise: number }[]>([]);
  React.useEffect(() => {
    let live = true;
    readPages<(typeof payments)[number]>(
      "billing_events",
      "select=paid_at,amount_paise&order=paid_at.desc,reference.asc",
    )
      .then((rows) => {
        if (live) setPayments(rows);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, []);
  const REVENUE_SERIES = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.now() + 19800000);
    d.setUTCDate(15);
    d.setUTCMonth(d.getUTCMonth() - 5 + i);
    return {
      month: d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
      amount: payments
        .filter(
          (p) =>
            new Date(Date.parse(p.paid_at) + 19800000).toISOString().slice(0, 7) ===
            d.toISOString().slice(0, 7),
        )
        .reduce((s, p) => s + p.amount_paise / 100, 0),
    };
  });
  const peak = Math.max(1, ...REVENUE_SERIES.map((r) => r.amount));
  const activeOutlets = brandOutlets.filter(
    (b) => b.status === "active" && getOutletAccessState(b).allowed,
  ).length;
  const totalArr = brandOutlets
    .filter((b) => b.status === "active" && b.paymentStatus === "paid" && getOutletAccessState(b).allowed)
    .reduce(
      (sum, b) =>
        sum +
        (b.billingCycle === "monthly"
          ? { "Core POS": 1099, "Growth Suite": 1899, Enterprise: 2999 }[b.plan] * 12
          : b.annualFee),
      0,
    );
  const overdueCount = brandOutlets.filter((b) => b.paymentStatus !== "paid").length;
  const openTickets = tickets.filter((t) => t.status !== "Resolved").length;
  const storefrontCount = brandOutlets.filter((b) => b.addons.includes("Online Storefront")).length;

  const planCounts = [
    {
      label: "Enterprise",
      count: brandOutlets.filter((b) => b.plan === "Enterprise").length,
      color: "bg-[#2E9240]",
    },
    {
      label: "Growth Suite",
      count: brandOutlets.filter((b) => b.plan === "Growth Suite").length,
      color: "bg-[#7C5CFA]",
    },
    {
      label: "Core POS",
      count: brandOutlets.filter((b) => b.plan === "Core POS").length,
      color: "bg-[#E59D1C]",
    },
  ];

  return (
    <div className="space-y-6">
      {failed && <p role="alert">Revenue data unavailable. Reload to retry.</p>}
      <PageHeader
        title="Platform Command Center"
        description="Executive snapshot of SaaS revenue, active restaurant outlets, live storefronts, and support activity."
        action={
          authProfile?.role === "super_admin" && (
            <Link
              href="/super-admin/integrations"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E7F9EC] border border-[#BFEAC9] text-[#1E873C] text-xs font-extrabold"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>View system health</span>
            </Link>
          )
        }
      />

      {/* Primary KPIs — matching Admin Dashboard pastel icon & sparkline style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Annual Recurring Rev"
          value={`₹${totalArr.toLocaleString("en-IN")}`}
          subtext={`₹${Math.round(totalArr / 12).toLocaleString("en-IN")} monthly recurring`}
          subtextTone="positive"
          icon={TrendingUp}
          iconBg="bg-[#FFDF8E]"
          iconColor="text-[#D97706]"
          sparkColor="gold"
        />
        <StatCard
          label="Active Outlets"
          value={`${activeOutlets} / ${brandOutlets.length}`}
          subtext={`${storefrontCount} live restaurant websites`}
          subtextTone="positive"
          icon={Building2}
          iconBg="bg-[#D9F8E5]"
          iconColor="text-[#1E873C]"
          sparkColor="green"
        />
        {canManage(authProfile, "sales") && (
          <StatCard
            label="Sales Pipeline"
            value={demoLeads.length}
            subtext="Incoming website demo requests"
            subtextTone="positive"
            icon={Users}
            iconBg="bg-[#E5DCFF]"
            iconColor="text-[#6D4AFF]"
            sparkColor="lavender"
          />
        )}
        {canManage(authProfile, "tickets") && (
          <StatCard
            label="Open Support Queue"
            value={openTickets}
            subtext={`${tickets.length} total platform tickets`}
            subtextTone={openTickets > 0 ? "warning" : "neutral"}
            icon={LifeBuoy}
            iconBg="bg-[#D9F8E5]"
            iconColor="text-[#1E873C]"
            sparkColor="mint"
          />
        )}
      </div>

      {canManage(authProfile, "invoices") && overdueCount > 0 && (
        <div className="p-4 rounded-3xl bg-[#FFF6DE] border border-[#F6D57E] flex flex-wrap items-center justify-between gap-3 text-sm text-[#78350F]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
            <span>
              <strong>Billing Attention Required:</strong> {overdueCount} outlet(s) have due or overdue
              renewal invoices.
            </span>
          </div>
          <Link href="/super-admin/invoices" className="text-xs font-extrabold text-[#92400E] underline">
            Open Invoices &amp; Billing →
          </Link>
        </div>
      )}

      {/* Revenue Chart + Plan Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#16212E]">SaaS Revenue Trajectory</h2>
              <p className="text-xs text-[#64748B]">Subscription payments received</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E7F9EC] text-[#1E873C] text-xs font-extrabold">
              ₹{REVENUE_SERIES.reduce((n, r) => n + r.amount, 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {REVENUE_SERIES.map((bar) => (
              <div key={bar.month} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="w-full max-w-[44px] bg-[#F2F8EE] rounded-2xl h-full flex items-end overflow-hidden">
                  <div
                    title={`₹${bar.amount}`}
                    style={{ height: `${(bar.amount / peak) * 100}%` }}
                    className="w-full rounded-2xl bg-gradient-to-t from-[#268B3C] to-[#7CD85E] transition-all duration-500"
                  />
                </div>
                <span className="text-xs font-bold text-[#64748B]">{bar.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-[#16212E]">Plan Distribution</h2>
            <div className="space-y-3">
              {planCounts.map((p) => {
                const pct = Math.round((p.count / Math.max(1, brandOutlets.length)) * 100);
                return (
                  <div key={p.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#16212E]">{p.label}</span>
                      <span className="text-[#64748B]">
                        {p.count} outlet(s) · {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F2F8EE] overflow-hidden">
                      <div className={`h-full rounded-full ${p.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7FCF4] border border-[#E4F0DF] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#5A6B62] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#2E9240]" /> Active Storefronts
              </span>
              <strong className="text-[#16212E]">{storefrontCount} Live</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5A6B62] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1EA84B]" /> Swiggy/Zomato API
              </span>
              <strong className="text-[#1E873C]">Healthy</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Outlets + Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#16212E]">Recent Provisioned Outlets</h2>
            {canManage(authProfile, "outlets") && (
              <Link
                href="/super-admin/outlets"
                className="text-xs font-extrabold text-[#1E873C] inline-flex items-center gap-1"
              >
                Manage All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
          <div className="divide-y divide-[#F0F6ED]">
            {brandOutlets
              .slice(-4)
              .reverse()
              .map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-extrabold text-[#16212E]">{o.brandName}</p>
                    <p className="text-xs text-[#64748B]">
                      {o.outletName} · {o.city} · <span className="font-mono">/r/{o.slug}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full bg-[#ECF9E6] text-xs font-extrabold text-[#1E873C]">
                      {o.plan}
                    </span>
                    <p className="text-[11px] text-[#7C8E84] mt-0.5 uppercase">{o.status}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {canManage(authProfile, "sales") && (
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#16212E]">Latest Demo Leads</h2>
              <Link
                href="/super-admin/sales"
                className="text-xs font-extrabold text-[#1E873C] inline-flex items-center gap-1"
              >
                Open Pipeline <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="space-y-3">
              {demoLeads.slice(0, 4).map((lead) => (
                <div key={lead.id} className="p-3.5 rounded-2xl bg-[#F7FCF4] border border-[#E4F0DF]">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-extrabold text-[#16212E]">{lead.restaurantName}</p>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DCEAD5] text-[10px] font-extrabold text-[#1E873C]">
                      {lead.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {lead.name} · {lead.city || "India"} · {lead.outletCount}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
