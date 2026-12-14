"use client";

import React, { useState } from "react";
import { Activity, CheckCircle2, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface ServiceHealth {
  id: string;
  name: string;
  category: string;
  latency: string;
  uptime: string;
  enabled: boolean;
}

const INITIAL_SERVICES: ServiceHealth[] = [
  { id: "svc-1", name: "Swiggy Partner Order Webhook", category: "Aggregator", latency: "118 ms", uptime: "99.94%", enabled: true },
  { id: "svc-2", name: "Zomato Live Menu & KOT Sync", category: "Aggregator", latency: "132 ms", uptime: "99.91%", enabled: true },
  { id: "svc-3", name: "UPI & Payment Gateway Router", category: "Payments", latency: "84 ms", uptime: "99.99%", enabled: true },
  { id: "svc-4", name: "WhatsApp Digital Bill & CRM API", category: "Messaging", latency: "145 ms", uptime: "99.88%", enabled: true },
  { id: "svc-5", name: "Supabase Postgres & Realtime", category: "Core Cloud", latency: "42 ms", uptime: "99.98%", enabled: true },
  { id: "svc-6", name: "ESC/POS Thermal Cloud Print Relay", category: "Hardware", latency: "68 ms", uptime: "99.95%", enabled: true },
];

export default function SuperAdminIntegrationsPage() {
  const [services, setServices] = useState<ServiceHealth[]>(INITIAL_SERVICES);
  const [checking, setChecking] = useState(false);

  const toggleService = (id: string) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const runHealthCheck = () => {
    setChecking(true);
    setTimeout(() => setChecking(false), 700);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health & Integrations"
        description="Monitor live aggregator webhooks, payment gateways, WhatsApp billing APIs, and core cloud uptime."
        action={
          <button
            onClick={runHealthCheck}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-brand transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
            <span>{checking ? "Checking..." : "Run Health Check"}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((svc) => (
          <div
            key={svc.id}
            className="bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                  {svc.category}
                </span>
                <h3 className="text-sm font-extrabold text-ink-950 mt-0.5">{svc.name}</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                  svc.enabled ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
                }`}
              >
                {svc.enabled ? <CheckCircle2 className="w-3 h-3" /> : <Activity className="w-3 h-3" />}
                {svc.enabled ? "Online" : "Paused"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs">
              <div>
                <p className="text-gray-400 font-semibold">Latency</p>
                <p className="font-extrabold text-ink-950 mt-0.5">{svc.latency}</p>
              </div>
              <div>
                <p className="text-gray-400 font-semibold">30-Day Uptime</p>
                <p className="font-extrabold text-emerald-600 mt-0.5">{svc.uptime}</p>
              </div>
            </div>

            <button
              onClick={() => toggleService(svc.id)}
              className={`w-full py-2 rounded-xl text-xs font-bold border transition ${
                svc.enabled
                  ? "border-gray-200 text-ink-800 hover:bg-gray-50"
                  : "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {svc.enabled ? "Pause Integration" : "Enable Integration"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
