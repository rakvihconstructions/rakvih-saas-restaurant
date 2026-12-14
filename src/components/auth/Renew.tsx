"use client";
import { useState } from "react";
export function Renew() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      {["monthly", "annual"].map((cycle) => (
        <button
          key={cycle}
          disabled={busy}
          className="px-4 py-2 rounded-full bg-green-800 text-white text-xs font-bold"
          onClick={async () => {
            setBusy(true);
            try {
              const res = await fetch("/api/billing", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ cycle }),
              });
              const result = await res.json();
              if (result.url) location.assign(result.url);
              else alert(result.error);
            } catch {
              alert("Unable to start payment. Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Renew · {cycle}
        </button>
      ))}
    </div>
  );
}
