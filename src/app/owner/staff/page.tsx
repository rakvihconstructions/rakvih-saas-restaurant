"use client";

import React, { useState } from "react";
import { usePos } from "@/context/PosContext";
import { StaffMember } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";

export default function OwnerStaffPage() {
  const { staff, addStaff, toggleStaff } = usePos();
  const [form, setForm] = useState({
    name: "",
    role: "Captain" as StaffMember["role"],
    outlet: "Koramangala",
    phone: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addStaff({
      ...form,
      active: true,
      permissions:
        form.role === "Store Manager"
          ? ["Menu", "Reports", "Discounts", "Day Close"]
          : form.role === "Cashier"
            ? ["POS Billing", "KOT", "Reprint Bill"]
            : ["Captain App", "Table Orders"],
    });
    setForm({ name: "", role: "Captain", outlet: "Koramangala", phone: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Role Permissions"
        description="Manage cashiers, captains, chefs, and managers with granular outlet access."
      />

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-soft flex flex-wrap items-center gap-3"
      >
        <input
          required
          placeholder="Staff Full Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as StaffMember["role"] })}
          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
        >
          <option value="Store Manager">Store Manager</option>
          <option value="Cashier">Cashier</option>
          <option value="Captain">Captain</option>
          <option value="Head Chef">Head Chef</option>
        </select>
        <input
          placeholder="Phone (+91...)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="w-44 px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-brand"
        >
          + Add Staff
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staff.map((s) => (
          <div key={s.id} className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-soft space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-extrabold text-sm text-ink-950">{s.name}</p>
                <p className="text-xs text-brand-600 font-bold">
                  {s.role} · {s.outlet}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{s.phone}</p>
              </div>
              <button
                onClick={() => toggleStaff(s.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  s.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                }`}
              >
                {s.active ? "Active" : "Disabled"}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
              {s.permissions.map((perm) => (
                <span key={perm} className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-semibold text-gray-700">
                  {perm}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
