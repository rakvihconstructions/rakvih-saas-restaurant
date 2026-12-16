"use client";
import { useState } from "react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";

export default function Customers() {
  const { customers, orders, currentBrandOutlet } = usePos();
  const [search, setSearch] = useState(""),
    [selected, setSelected] = useState("");
  const rows = customers.filter(
    (c) =>
      c.outletId === currentBrandOutlet?.id &&
      [c.name, c.phone, c.email].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  const customer = rows.find((c) => c.id === selected);
  const history = customer
    ? orders.filter(
        (o) =>
          o.customerPhone?.replace(/\D/g, "").slice(-10) === customer.phone.replace(/\D/g, "").slice(-10),
      )
    : [];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Customer details entered in POS and their recorded bill history."
      />
      <input
        aria-label="Search customers"
        className="w-full max-w-md rounded-xl border bg-white p-3"
        placeholder="Search by name, phone or email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border bg-white">
          {rows.length ? (
            rows.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                className={
                  "block w-full border-b p-5 text-left transition hover:bg-green-50 " +
                  (selected === c.id ? "bg-green-50" : "")
                }
              >
                <strong>{c.name}</strong>
                <p className="mt-2 text-sm text-slate-600">
                  {c.phone}
                  {c.email && " · " + c.email}
                </p>
              </button>
            ))
          ) : (
            <p className="p-6 text-sm text-slate-600">Customers added through POS will appear here.</p>
          )}
        </section>
        <section className="rounded-2xl border bg-white p-6">
          <h2 className="text-xl font-bold">
            {customer ? customer.name + " · Bill history" : "Customer bill history"}
          </h2>
          {!customer && (
            <p className="mt-4 text-sm text-slate-600">Choose a customer to review their bills.</p>
          )}
          {customer && !history.length && (
            <p className="mt-4 text-sm">No bills are recorded for this customer.</p>
          )}
          {history.map((o) => (
            <article className="mt-4 flex flex-wrap justify-between gap-3 border-t pt-4 text-sm" key={o.id}>
              <div>
                <strong>{o.orderNumber}</strong>
                <p className="mt-1 text-slate-600">
                  {new Date(o.createdAt).toLocaleDateString("en-IN")} · {o.paymentStatus}
                </p>
              </div>
              <strong>₹{o.total}</strong>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
