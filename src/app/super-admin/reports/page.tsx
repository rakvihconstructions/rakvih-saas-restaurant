"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { supabaseRest } from "@/lib/supabase/client";

type BillingEvent = {
  reference: string;
  outlet_id: string;
  paid_at: string;
  cycle: string;
  amount_paise: number;
};
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const day = (value: string) => new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const cell = (value: string | number) => {
  const text = String(value);
  return '"' + (/^[=+\-@\t\r]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
};

export default function SuperAdminReports() {
  const { brandOutlets } = usePos();
  const [events, setEvents] = useState<BillingEvent[]>([]);
  const [from, setFrom] = useState("");
  const [through, setThrough] = useState("");
  const [outlet, setOutlet] = useState("");
  const [cycle, setCycle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const all: BillingEvent[] = [];
      for (let offset = 0; ; offset += 500) {
        const rows = await supabaseRest<BillingEvent[]>("billing_events", {
          query: `select=reference,outlet_id,paid_at,cycle,amount_paise&order=paid_at.desc,reference.asc&limit=500&offset=${offset}`,
        });
        if (!rows) throw Error();
        all.push(...rows);
        if (rows.length < 500) break;
      }
      setEvents(all);
      setPage(0);
    } catch {
      setError("Billing records could not be loaded. Try refreshing the report.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const names = new Map(brandOutlets.map((o) => [o.id, `${o.brandName} · ${o.outletName}`]));
  const filtered = events.filter(
    (e) =>
      (!from || day(e.paid_at) >= from) &&
      (!through || day(e.paid_at) <= through) &&
      (!outlet || e.outlet_id === outlet) &&
      (!cycle || e.cycle === cycle),
  );
  const amount = filtered.reduce((sum, e) => sum + e.amount_paise, 0);
  const pageSize = 25;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const displayPage = Math.min(page, pages - 1);

  function exportCsv() {
    const rows = [
      ["Payment date (IST)", "Outlet", "Cycle", "Reference", "Amount INR"],
      ...filtered.map((e) => [
        day(e.paid_at),
        names.get(e.outlet_id) || e.outlet_id,
        e.cycle,
        e.reference,
        (e.amount_paise / 100).toFixed(2),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "rakvih-subscription-payments.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Reports"
        description="Review recorded subscription payments by date, outlet and billing cycle."
        action={
          <button
            type="button"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-bold"
            onClick={() => void load()}
          >
            <RefreshCw className="h-4 w-4" /> {loading ? "Loading…" : "Refresh report"}
          </button>
        }
      />
      <div className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-semibold">
          From date
          <input
            type="date"
            className="mt-1 block w-full rounded-xl border p-2"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label className="text-sm font-semibold">
          Through date
          <input
            type="date"
            min={from || undefined}
            className="mt-1 block w-full rounded-xl border p-2"
            value={through}
            onChange={(e) => {
              setThrough(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label className="text-sm font-semibold">
          Outlet
          <select
            className="mt-1 block w-full rounded-xl border p-2"
            value={outlet}
            onChange={(e) => {
              setOutlet(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All outlets</option>
            {Array.from(names, ([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Billing cycle
          <select
            className="mt-1 block w-full rounded-xl border p-2"
            value={cycle}
            onChange={(e) => {
              setCycle(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All cycles</option>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      {loading && (
        <p role="status" className="text-sm text-gray-600">
          Loading subscription payments…
        </p>
      )}
      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Recorded revenue", money.format(amount / 100)],
              ["Payments", String(filtered.length)],
              ["Outlets with payments", String(new Set(filtered.map((e) => e.outlet_id)).size)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border bg-white p-5 shadow-soft">
                <p className="text-xs font-bold text-gray-600">{label}</p>
                <p className="mt-2 text-2xl font-extrabold text-ink-950">{value}</p>
              </div>
            ))}
          </div>
          <section className="overflow-hidden rounded-2xl border bg-white shadow-soft">
            <div className="flex flex-wrap justify-between gap-2 p-5">
              <h2 className="font-extrabold">Subscription payments</h2>
              <button
                type="button"
                disabled={!filtered.length}
                onClick={exportCsv}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            </div>
            {filtered.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-600">
                      <tr>
                        {["Paid date (IST)", "Outlet", "Cycle", "Reference", "Amount"].map((label) => (
                          <th key={label} scope="col" className="px-5 py-3">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(displayPage * pageSize, (displayPage + 1) * pageSize).map((e) => (
                        <tr key={e.reference} className="border-t">
                          <td className="px-5 py-3">{day(e.paid_at)}</td>
                          <td className="px-5 py-3 font-semibold">{names.get(e.outlet_id) || e.outlet_id}</td>
                          <td className="px-5 py-3 capitalize">{e.cycle}</td>
                          <td className="px-5 py-3">{e.reference}</td>
                          <td className="px-5 py-3 font-bold">{money.format(e.amount_paise / 100)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pages > 1 && (
                  <div className="flex items-center justify-end gap-3 border-t p-4 text-sm">
                    <button
                      type="button"
                      disabled={displayPage === 0}
                      onClick={() => setPage(displayPage - 1)}
                    >
                      Previous
                    </button>
                    <span>
                      Page {displayPage + 1} of {pages}
                    </span>
                    <button
                      type="button"
                      disabled={displayPage + 1 >= pages}
                      onClick={() => setPage(displayPage + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="border-t p-5 text-sm text-gray-600">No recorded payments match these filters.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
