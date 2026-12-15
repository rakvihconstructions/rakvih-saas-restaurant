"use client";

import React, { useState } from "react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { PlanGate } from "@/components/auth/PlanGate";

export default function OwnerCouponsPage() {
  const { coupons, toggleCoupon, addCoupon } = usePos();
  const [expires, setExpires] = useState("");
  const [maximum, setMaximum] = useState("");
  const [perAccount, setPerAccount] = useState("");
  const [form, setForm] = useState({
    code: "",
    description: "",
    type: "percent" as "percent" | "flat",
    value: "15",
    minOrder: "500",
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    if (
      Number(form.value) <= 0 ||
      Number(form.minOrder) < 0 ||
      (form.type === "percent" && Number(form.value) > 100)
    )
      return alert("Check the discount and minimum order.");
    addCoupon({
      code: form.code.toUpperCase(),
      description: form.description || `${form.value}% off on orders`,
      type: form.type,
      value: Number(form.value) || 10,
      minOrder: Number(form.minOrder) || 500,
      active: true,
      expiresAt: expires ? new Date(expires).toISOString() : undefined,
      maxUses: maximum ? Number(maximum) : undefined,
      perAccountLimit: perAccount ? Number(perAccount) : undefined,
    });
    setForm({ code: "", description: "", type: "percent", value: "15", minOrder: "500" });
  };

  return (
    <PlanGate module="coupons">
      <div className="space-y-6">
        <PageHeader
          title="Discounts & Coupons"
          description="Create promo codes usable across POS billing and your direct Online Storefront."
        />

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
                    onClick={() => toggleCoupon(c.id)}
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
              <label className="block text-xs">
                Maximum per signed-in account
                <input
                  className="block border rounded-lg p-2 w-full"
                  type="number"
                  min="1"
                  step="1"
                  value={perAccount}
                  onChange={(e) => setPerAccount(e.target.value)}
                />
              </label>
              <button
                type="submit"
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
