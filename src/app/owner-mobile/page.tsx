"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  TrendingUp,
  Store,
  AlertTriangle,
  Receipt,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  Maximize2,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { PlanGate } from "@/components/auth/PlanGate";
import { usePos } from "@/context/PosContext";
import { OUTLETS } from "@/data/seedData";

export default function OwnerMobileAppPage() {
  return (
    <PlanGate module="owner_mobile">
      <OwnerMobileWorkspace />
    </PlanGate>
  );
}

function OwnerMobileWorkspace() {
  const { orders, ownerAlerts, tables,currentBrandOutlet } = usePos();
  const [phoneFrame, setPhoneFrame] = useState(true);
  const [activeTab, setActiveTab] = useState<"live" | "outlets" | "alerts" | "zreport">("live");

  const validOrders = orders.filter((o) => o.status !== "cancelled" && o.paymentStatus==="paid" && new Date(o.createdAt).toDateString()===new Date().toDateString());
  const liveSales = validOrders.reduce((s, o) => s + o.total, 0);
  const dine=validOrders.filter(o=>o.type==="dine-in").reduce((n,o)=>n+o.total,0);
  const share=liveSales?Math.round(dine/liveSales*100):0;
  const cash=validOrders.filter(o=>o.paymentMode==="Cash").reduce((n,o)=>n+o.total,0);
  const occupied = tables.filter((t) => t.status !== "free").length;
  const cancelledCount = orders.filter((o) => o.status === "cancelled").length;

  const content = (
    <div className="bg-gray-50 min-h-[680px] flex flex-col justify-between">
      <div>
        {/* Mobile App Header */}
        <div className="bg-gradient-to-br from-[#237432] via-[#2E9240] to-[#43B856] text-white px-5 pt-5 pb-6 rounded-b-3xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">Owner Mobile PWA</p>
              <h1 className="text-lg font-extrabold">{currentBrandOutlet?.brandName}</h1>
            </div>
            <div className="relative p-2 rounded-xl bg-white/10">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand-600 text-[10px] font-extrabold flex items-center justify-center">
                {ownerAlerts.length}
              </span>
            </div>
          </div>

          <div className="bg-white/10 border border-white/10 rounded-2xl p-4">
            <p className="text-xs text-gray-300 font-semibold">Live Consolidated Sales (3 Outlets)</p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-3xl font-extrabold">
                ₹{(liveSales).toLocaleString("en-IN")}
              </p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                <TrendingUp className="w-3 h-3" /> Paid
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10 text-center">
              <div>
                <p className="text-[10px] text-gray-400 uppercase font-bold">Orders</p>
                <p className="text-sm font-extrabold">{validOrders.length}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 uppercase font-bold">Tables</p>
                <p className="text-sm font-extrabold">{occupied}/{tables.length}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 uppercase font-bold">Voids</p>
                <p className="text-sm font-extrabold text-amber-400">{cancelledCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {activeTab === "live" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-soft">
                  <p className="text-[11px] font-bold text-gray-500">Dine-In Share</p>
                  <p className="text-lg font-extrabold text-ink-950 mt-0.5">{share}%</p>
                  <p className="text-[11px] text-emerald-600 font-semibold">₹{dine} today</p>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-soft">
                  <p className="text-[11px] font-bold text-gray-500">Online + Direct</p>
                  <p className="text-lg font-extrabold text-ink-950 mt-0.5">{liveSales?100-share:0}%</p>
                  <p className="text-[11px] text-brand-600 font-semibold">₹{liveSales-dine} today</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-soft space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">Recent Live Alerts</h2>
                  <button onClick={() => setActiveTab("alerts")} className="text-xs font-bold text-brand-600">
                    See all
                  </button>
                </div>
                {ownerAlerts.slice(0, 3).map((a) => (
                  <div key={a.id} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-gray-50">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        a.severity === "critical" ? "text-amber-600" : "text-emerald-600"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-ink-950 truncate">{a.title}</p>
                      <p className="text-[11px] text-gray-500">{a.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === "outlets" && (
            <div className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">Outlet-Wise Numbers</h2>
              {[{id:currentBrandOutlet?.id,name:currentBrandOutlet?.outletName,todaySales:liveSales,orders:validOrders.length}].map((o) => (
                <div key={o.id} className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-soft space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-extrabold text-ink-950">{o.name}</p>
                    <span className="text-sm font-extrabold text-brand-600">
                      ₹{o.todaySales.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">{o.orders} orders completed today · Online</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "alerts" && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">All Real-Time Alerts</h2>
              {ownerAlerts.map((a) => (
                <div key={a.id} className="bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-soft">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold text-ink-950">{a.title}</p>
                    <span className="text-[10px] font-semibold text-gray-400">{a.time}</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{a.detail}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "zreport" && (
            <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-soft space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-ink-950">Day-End Z-Report Summary</h2>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="flex justify-between"><span>Gross Sales</span><strong>₹{(liveSales).toLocaleString("en-IN")}</strong></div>
                <div className="flex justify-between"><span>Non-cash and split</span><strong>₹{liveSales-cash}</strong></div>
                <div className="flex justify-between"><span>Cash in Drawer</span><strong>₹{cash}</strong></div>
                <div className="flex justify-between"><span>Total Discounts</span><strong className="text-amber-600">-₹{validOrders.reduce((n,o)=>n+o.discountAmount,0)}</strong></div>
                <div className="flex justify-between"><span>GST collected</span><strong>₹{validOrders.reduce((n,o)=>n+o.cgst+o.sgst,0).toFixed(2)}</strong></div>
              </div>
              <Link
                href="/owner"
                className="mt-3 w-full py-2.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-center font-extrabold flex items-center justify-center gap-1.5 shadow-brand"
              >
                Open Full Owner Portal <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Mobile Tab Bar */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 px-2 py-2 grid grid-cols-4 gap-1">
        {[
          { id: "live", label: "Live", icon: TrendingUp },
          { id: "outlets", label: "Outlets", icon: Store },
          { id: "alerts", label: "Alerts", icon: Bell },
          { id: "zreport", label: "Z-Report", icon: Receipt },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-bold transition ${
                active ? "text-brand-600 bg-brand-50" : "text-gray-500"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <AppTopbar
        title={
          currentBrandOutlet
            ? `${currentBrandOutlet.brandName} Mobile`
            : "Owner Mobile App"
        }
        subtitle={currentBrandOutlet?.outletName || "Owner PWA"}
        logoUrl={currentBrandOutlet?.websiteConfig?.logoUrl}
        badge="MOBILE"
        rightSlot={
          <button
            onClick={() => setPhoneFrame((v) => !v)}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-ink-900"
          >
            {phoneFrame ? <Maximize2 className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
            <span>{phoneFrame ? "Full Width" : "Phone Preview"}</span>
          </button>
        }
      />

      <main className="py-0 md:py-8 px-0 md:px-4 flex justify-center">
        {phoneFrame ? (
          <div className="w-full md:max-w-[410px] md:rounded-[40px] md:border-[10px] md:border-ink-950 md:shadow-elevated overflow-hidden bg-gray-50">
            {content}
          </div>
        ) : (
          <div className="w-full max-w-2xl rounded-3xl overflow-hidden shadow-elevated border border-gray-200">
            {content}
          </div>
        )}
      </main>
    </div>
  );
}
