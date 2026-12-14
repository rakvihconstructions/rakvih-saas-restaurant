"use client";

import React, { useState } from "react";
import { Activity, CheckCircle2, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminIntegrationsPage() {
  const [services, setServices] = useState<Array<{ name: string; detail: string; status: string }>>([]);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const runHealthCheck = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/admin/health", { cache: "no-store" });
      if (!res.ok) throw Error();
      setServices(await res.json());
      setFailed(false);
    } catch {
      setServices([]);
      setFailed(true);
    } finally {
      setChecking(false);
    }
  };
  React.useEffect(() => {
    void runHealthCheck();
  }, []);
  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health & Integrations"
        description="Check database connectivity and local gateway configuration. Provider availability is verified separately."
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
        {failed && <p role="alert">Service checks failed. Verify your connection and access.</p>}
        {services.map((svc) => (
          <div
            key={svc.name}
            className="bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                  Service
                </span>
                <h3 className="text-sm font-extrabold text-ink-950 mt-0.5">{svc.name}</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                  ["Configured", "Connected"].includes(svc.status)
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {["Configured", "Connected"].includes(svc.status) ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <Activity className="w-3 h-3" />
                )}
                {svc.status}
              </span>
            </div>

            <p className="text-sm text-slate-600">{svc.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
