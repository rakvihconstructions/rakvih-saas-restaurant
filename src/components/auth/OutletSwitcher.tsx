"use client";
import { useEffect, useState } from "react";
type Choice = { id: string; current: boolean; label: string; enabled: boolean };
export function OutletSwitcher() {
  const [choices, set] = useState<Choice[]>([]);
  useEffect(() => {
    fetch("/api/owner/outlets", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then(set)
      .catch(() => set([]));
  }, []);
  if (choices.length < 2) return null;
  return (
    <label className="block text-xs font-bold my-2">
      Active outlet
      <select
        className="w-full bg-white text-gray-900 border rounded-lg p-2 mt-1"
        value={choices.find((c) => c.current)?.id || ""}
        onChange={async (e) => {
          if (!confirm("Switch this account across all terminals? Finish any open orders first.")) return;
          const r = await fetch("/api/owner/outlets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: e.target.value }),
          });
          if (r.ok) location.replace("/owner");
          else alert("Unable to change outlet.");
        }}
      >
        {choices.map((o) => (
          <option key={o.id} value={o.id} disabled={!o.enabled}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
