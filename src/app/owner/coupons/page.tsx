"use client";

import React, { useState } from "react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { PlanGate } from "@/components/auth/PlanGate";

export default function OwnerCouponsPage() {
  const { coupons, toggleCoupon, addCoupon } = usePos();
  const [expires, setExpires] = useState("");
  const [maximum, setMaximum] = useState("");

  const [form, setForm] = useState({
    code: "",
    description: "",
    type: "percent" as "percent" | "flat",
    value: "15",
    minOrder: "500",
  });

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    if (
      Number(form.value) <= 0 ||
      Number(form.minOrder) < 0 ||
      (form.type === "percent" && Number(form.value) > 100)
    )
      return alert("Check the discount and minimum order.");
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await addCoupon({
        code: form.code.trim().toUpperCase(),
        description:
          form.description ||
          (form.type === "flat" ? "₹" + form.value + " off on orders" : form.value + "% off on orders"),
        type: form.type,
        value: Number(form.value),
        minOrder: Number(form.minOrder),
        active: true,
        expiresAt: expires ? new Date(expires).toISOString() : undefined,
        maxUses: maximum ? Number(maximum) : undefined,
      });
      setForm({ code: "", description: "", type: "percent", value: "15", minOrder: "500" });
      setExpires("");
      setMaximum("");
      setMessage("Coupon saved.");
    } catch {
      setMessage("Coupon was not saved. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PlanGate module="coupons">
      <div className="space-y-6">
        <PageHeader title="Discounts & Coupons" description="Create promo codes for new POS bills." />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-lg bg-brand-50 text-brand-700 font-extrabold text-sm tracking-wide">
                    {c.code}
                  </span>
                  <button
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setMessage("");
                      try {
                        await toggleCoupon(c.id);
                      } catch {
                        setMessage("Could not update coupon.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      c.active ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {c.active ? "Active" : "Paused"}
                  </button>
                </div>
                <p className="text-sm font-semibold text-ink-900">{c.description}</p>
                <p className="text-xs text-gray-500">
                  Min order ₹{c.minOrder} · Redeemed {c.usageCount} times
                </p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-4 h-fit">
            <h2 className="text-base font-extrabold text-ink-950">Create Promo Code</h2>
            {message && <p role="status">{message}</p>}
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                required
                placeholder="Code (e.g. FESTIVE15)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm uppercase"
              />
              <input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
              <select
                aria-label="Discount type"
                className="rounded-xl border p-3 w-full"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as "flat" | "percent" })}
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat amount (₹)</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Value"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <input
                  type="number"
                  placeholder="Min Order ₹"
                  value={form.minOrder}
                  onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <label className="block text-xs">
                Expires at
                <input
                  className="block border rounded-lg p-2 w-full"
                  type="datetime-local"
                  value={expires}
                  onChange={(e) => setExpires(e.target.value)}
                />
              </label>
              <label className="block text-xs">
                Maximum redemptions
                <input
                  className="block border rounded-lg p-2 w-full"
                  type="number"
                  min="1"
                  step="1"
                  value={maximum}
                  onChange={(e) => setMaximum(e.target.value)}
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold shadow-brand"
              >
                Launch Coupon
              </button>
            </form>
          </div>
        </div>
      </div>
    </PlanGate>
  );
}
