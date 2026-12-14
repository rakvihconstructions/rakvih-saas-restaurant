"use client";

import React, { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { PlanGate } from "@/components/auth/PlanGate";

export default function OwnerInventoryPage() {
  const { inventory, wastage, adjustInventory, addWastage } = usePos();
  const [newWastage, setNewWastage] = useState({
    itemName: "Malai Paneer (Fresh)",
    quantity: "0.5",
    unit: "kg",
    reason: "Expired batch",
    costImpact: "190",
  });

  return (
    <PlanGate module="inventory">
    <div className="space-y-6">
      <PageHeader
        title="Inventory, Recipes & Wastage"
        description="Track raw material stock, restock from vendors, and monitor kitchen wastage."
      />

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
                      Vendor: {inv.vendorName} · ₹{inv.costPerUnit}/{inv.unit} · Min: {inv.minThreshold} {inv.unit}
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
              addWastage({
                itemName: newWastage.itemName,
                quantity: Number(newWastage.quantity) || 0.5,
                unit: newWastage.unit,
                reason: newWastage.reason,
                costImpact: Number(newWastage.costImpact) || 150,
              });
            }}
            className="space-y-2.5 p-3.5 rounded-xl bg-gray-50 border border-gray-200/70"
          >
            <input
              value={newWastage.itemName}
              onChange={(e) => setNewWastage({ ...newWastage, itemName: e.target.value })}
              placeholder="Ingredient name"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newWastage.quantity}
                onChange={(e) => setNewWastage({ ...newWastage, quantity: e.target.value })}
                placeholder="Qty"
                className="px-3 py-2 rounded-lg border border-gray-200 text-xs bg-white"
              />
              <input
                value={newWastage.reason}
                onChange={(e) => setNewWastage({ ...newWastage, reason: e.target.value })}
                placeholder="Reason"
                className="px-3 py-2 rounded-lg border border-gray-200 text-xs bg-white"
              />
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-brand-600 text-white text-xs font-bold">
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
