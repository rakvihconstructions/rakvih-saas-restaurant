"use client";

import React from "react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminAuditLogsPage() {
  const { auditLogs } = usePos();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Audit Logs"
        description="Chronological record of provisioning, plan updates, and account status actions."
      />

      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-soft divide-y divide-gray-100">
        {auditLogs.map((log) => (
          <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div>
              <p className="font-extrabold text-ink-950">{log.action}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Actor: <strong>{log.actor}</strong> · Target: {log.target}
              </p>
            </div>
            <span className="text-xs font-semibold text-gray-400">{log.timestamp}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
