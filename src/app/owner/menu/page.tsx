"use client";

import React, { useState } from "react";
import { Plus, Search } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { KitchenStation, VegType } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

export default function OwnerMenuPage() {
  const { categories, menuItems, toggleMenuItemAvailability, addMenuItem } = usePos();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    categoryId: "cat-starters",
    price: "290",
    vegType: "veg" as VegType,
    station: "Main Kitchen" as KitchenStation,
    description: "",
  });

  const filtered = menuItems.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(form.price) || 250;
    addMenuItem({
      name: form.name,
      categoryId: form.categoryId,
      description: form.description || "Chef's signature preparation.",
      price: p,
      channelPrices: { dineIn: p, takeaway: p, swiggy: Math.round(p * 1.12), zomato: Math.round(p * 1.12) },
      vegType: form.vegType,
      image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
      station: form.station,
      variants: [{ id: "v-std", name: "Standard", priceDelta: 0 }],
      addons: [],
      available: true,
      prepTimeMins: 12,
    });
    setForm({ name: "", categoryId: "cat-starters", price: "290", vegType: "veg", station: "Main Kitchen", description: "" });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu & Channel Pricing"
        description="Manage dishes, variants, kitchen stations, recipes, and Dine-in / Swiggy / Zomato prices."
        action={
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-brand transition"
          >
            <Plus className="w-4 h-4" /> Add Menu Item
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-soft overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-extrabold uppercase text-gray-500 border-b border-gray-100">
                <th className="py-3 px-4">Dish</th>
                <th className="py-3 px-4">Station</th>
                <th className="py-3 px-4">Dine-In</th>
                <th className="py-3 px-4">Swiggy / Zomato</th>
                <th className="py-3 px-4">Recipe Summary</th>
                <th className="py-3 px-4 text-right">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50/50">
                  <td className="py-3 px-4 flex items-center gap-3">
                    <img src={m.image} alt={m.name} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                    <div>
                      <p className="font-extrabold text-ink-950">{m.name}</p>
                      <span className={`text-[10px] font-bold uppercase ${m.vegType === "veg" ? "text-emerald-600" : "text-amber-700"}`}>
                        ● {m.vegType}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-gray-600">{m.station}</td>
                  <td className="py-3 px-4 font-bold">₹{m.channelPrices.dineIn}</td>
                  <td className="py-3 px-4 font-semibold text-orange-700">₹{m.channelPrices.swiggy}</td>
                  <td className="py-3 px-4 text-xs text-gray-500 max-w-[220px] truncate">
                    {m.recipeSummary || "Standard recipe"}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => toggleMenuItemAvailability(m.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                        m.available
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {m.available ? "In Stock" : "Out of Stock"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Menu Dish">
        <form onSubmit={handleAdd} className="space-y-3">
          <input
            required
            placeholder="Dish Name (e.g. Truffle Mushroom Kulcha)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              required
              type="number"
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.vegType}
              onChange={(e) => setForm({ ...form, vegType: e.target.value as VegType })}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white"
            >
              <option value="veg">Veg</option>
              <option value="non-veg">Non-Veg</option>
              <option value="egg">Egg</option>
            </select>
            <select
              value={form.station}
              onChange={(e) => setForm({ ...form, station: e.target.value as KitchenStation })}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white"
            >
              <option value="Main Kitchen">Main Kitchen</option>
              <option value="Tandoor">Tandoor</option>
              <option value="Bar & Beverages">Bar &amp; Beverages</option>
              <option value="Desserts">Desserts</option>
            </select>
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-brand-600 text-white text-sm font-bold shadow-brand">
            Save Dish
          </button>
        </form>
      </Modal>
    </div>
  );
}
