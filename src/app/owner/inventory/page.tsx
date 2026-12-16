"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import React, { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { PlanGate } from "@/components/auth/PlanGate";

export default function OwnerInventoryPage() {
  const { inventory, wastage, currentBrandOutlet } = usePos();
  const [item, setItem] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  async function adjustInventory(id: string, delta: number, why?: string) {
    if (saving || !id) return;
    setSaving(true);
    setError("");
    try {
      const { error } = await getSupabaseBrowserClient().rpc("adjust_ingredient", {
        item: id,
        delta,
        reason: why ?? null,
      });
      if (error) throw error;
      if (why) {
        setQuantity("");
        setReason("");
      }
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Adjustment failed. Check available stock and quantity.");
    } finally {
      setSaving(false);
    }
  }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function saveIngredient(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || !currentBrandOutlet) return;
    const form = e.currentTarget,
      data = new FormData(form);
    const name = String(data.get("name") || "").trim(),
      unit = String(data.get("unit") || "").trim();
    const current_stock = Number(data.get("stock")),
      cost_per_unit = Number(data.get("cost")),
      min_threshold = Number(data.get("minimum"));
    if (
      !name ||
      !unit ||
      [current_stock, cost_per_unit, min_threshold].some((n) => !Number.isFinite(n) || n < 0)
    ) {
      setError("Check ingredient details and enter non-negative amounts.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data: rows, error } = await getSupabaseBrowserClient()
        .from("inventory_items")
        .insert({
          outlet_id: currentBrandOutlet.id,
          name,
          unit,
          current_stock,
          cost_per_unit,
          min_threshold,
          category: String(data.get("category") || "Ingredients"),
          vendor_name: String(data.get("vendor") || ""),
        })
        .select("id");
      if (error || rows?.length !== 1) throw Error(error?.message || "Ingredient was not saved");
      form.reset();
      window.dispatchEvent(new Event("rk-refresh"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save ingredient");
    } finally {
      setSaving(false);
    }
  }
  return (
    <PlanGate module="inventory">
      <div className="space-y-6">
        <PageHeader
          title="Inventory, Recipes & Wastage"
          description="Track raw material stock, restock from vendors, and monitor kitchen wastage."
        />

        <form onSubmit={saveIngredient} className="rounded-2xl border bg-white p-5 space-y-3">
          <h2 className="font-bold">Add ingredient</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ["name", "Ingredient", "text"],
              ["unit", "Unit, e.g. kg", "text"],
              ["category", "Category", "text"],
              ["vendor", "Supplier name", "text"],
              ["stock", "Opening stock", "number"],
              ["minimum", "Low-stock threshold", "number"],
              ["cost", "Cost per unit", "number"],
            ].map(([name, label, type]) => (
              <label className="text-xs font-semibold" key={name}>
                {label}
                <input
                  name={name}
                  type={type}
                  min={type === "number" ? 0 : undefined}
                  step={type === "number" ? "0.01" : undefined}
                  required={name !== "vendor" && name !== "category"}
                  className="block w-full rounded-xl border p-2 mt-1"
                />
              </label>
            ))}
          </div>
          <button disabled={saving} className="rounded-full bg-green-700 text-white px-5 py-2">
            {saving ? "Saving…" : "Add ingredient"}
          </button>
          {error && (
            <p role="alert" className="text-red-700 text-sm">
              {error}
            </p>
          )}
        </form>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
            <h2 className="text-base font-extrabold text-ink-950">Raw Material Stock &amp; Vendors</h2>
            <div className="space-y-2.5">
              {inventory.map((inv) => {
                const low = inv.currentStock <= inv.minThreshold;
                return (
                  <div
                    key={inv.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      low ? "bg-amber-50/70 border-amber-200" : "bg-[#F9FCF6] border-[#E4F0DA]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-sm text-ink-950">{inv.name}</p>
                        {low && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            <AlertTriangle className="w-3 h-3" /> LOW STOCK
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Vendor: {inv.vendorName} · ₹{inv.costPerUnit}/{inv.unit} · Min: {inv.minThreshold}{" "}
                        {inv.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-ink-950 min-w-[70px] text-right">
                        {inv.currentStock} {inv.unit}
                      </span>
                      <button
                        onClick={() => adjustInventory(inv.id, -1)}
                        className="w-8 h-8 rounded-lg bg-white border border-gray-200 font-bold hover:bg-gray-100"
                      >
                        -
                      </button>
                      <button
                        onClick={() => adjustInventory(inv.id, 5)}
                        className="px-3 h-8 rounded-lg bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
                      >
                        +5 Restock
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 space-y-4">
            <h2 className="text-base font-extrabold text-ink-950">Kitchen Wastage Log</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (Number(quantity) > 0 && reason.trim())
                  void adjustInventory(item, -Number(quantity), reason.trim());
              }}
              className="space-y-3 p-4 rounded-xl bg-gray-50"
            >
              <select
                required
                value={item}
                onChange={(e) => setItem(e.target.value)}
                aria-label="Wasted ingredient"
                className="w-full border rounded p-2"
              >
                <option value="">Choose ingredient</option>
                {inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.currentStock} {i.unit})
                  </option>
                ))}
              </select>
              <input
                required
                className="w-full border rounded p-2"
                type="number"
                min="0.01"
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Quantity to deduct"
              />
              <input
                required
                className="w-full border rounded p-2"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason"
              />
              <button
                disabled={saving}
                type="submit"
                className="w-full py-2 rounded-lg bg-brand-600 text-white text-xs font-bold"
              >
                Log Wastage
              </button>
            </form>

            <div className="space-y-2">
              {wastage.map((w) => (
                <div key={w.id} className="p-3 rounded-xl border border-gray-100 text-xs">
                  <div className="flex justify-between font-bold text-ink-950">
                    <span>{w.itemName}</span>
                    <span className="text-amber-700">-₹{w.costImpact}</span>
                  </div>
                  <p className="text-gray-500">
                    {w.quantity} {w.unit} · {w.reason} · {w.date}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PlanGate>
  );
}
