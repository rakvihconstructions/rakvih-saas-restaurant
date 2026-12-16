"use client";

import React, { useState } from "react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminAuditLogsPage() {
  const { auditLogs } = usePos();

  const [search, setSearch] = useState("");
  const [actor, setActor] = useState("");
  const actors = Array.from(new Set(auditLogs.map((log) => log.actor)));
  const visible = auditLogs.filter(
    (log) =>
      (!actor || actor === log.actor) &&
      [log.action, log.target, log.timestamp].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Audit Logs"
        description="Chronological record of provisioning, plan updates, and account status actions."
      />

      <div className="flex flex-wrap gap-2 rounded-xl border bg-white p-4">
        <input
          aria-label="Search audit logs"
          placeholder="Search action, target or time"
          className="rounded-lg border p-2 text-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by actor"
          className="rounded-lg border p-2 text-sm"
          value={actor}
          onChange={(e) => setActor(e.target.value)}
        >
          <option value="">All actors</option>
          {actors.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-soft divide-y divide-gray-100">
        {!visible.length && <p className="p-5 text-sm">No activity matches these filters.</p>}
        {visible.map((log) => (
          <div
            key={log.id}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
          >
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
