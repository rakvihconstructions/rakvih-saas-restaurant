"use client";

import React, { useState } from "react";
import { Plus, Search } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { KitchenStation, VegType, MenuItem } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { supabaseQueries } from "@/lib/supabase/queries";
import { Modal } from "@/components/ui/Modal";

export default function OwnerMenuPage() {
  const { categories, menuItems, toggleMenuItemAvailability, currentBrandOutlet } = usePos();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const initial = {
    name: "",
    categoryId: "cat-starters",
    price: "",
    vegType: "veg" as VegType,
    station: "Main Kitchen" as KitchenStation,
    description: "",
    image: "",
  };
  const [form, setForm] = useState(initial);
  const [sizes, setSizes] = useState("");
  const [extras, setExtras] = useState("");
  const [editing, setEditing] = useState<MenuItem>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const openEditor = (m?: MenuItem) => {
    setSizes((m?.variants || []).map((v) => v.name + "=" + v.priceDelta).join("\n"));
    setExtras((m?.addons || []).map((a) => a.name + "=" + a.price).join("\n"));
    setEditing(m);
    setError("");
    setForm(
      m
        ? {
            name: m.name,
            categoryId: m.categoryId,
            price: String(m.price),
            vegType: m.vegType,
            station: m.station,
            description: m.description,
            image: m.image,
          }
        : initial,
    );
    setShowAdd(true);
  };
  const filtered = menuItems.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()));
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !currentBrandOutlet) return;
    const price = Number(form.price);
    if (!form.name.trim() || price <= 0 || !Number.isFinite(price))
      return setError("Enter a dish name and positive price.");
    const url = form.image.trim();
    if (url && !/^https:\/\/[^\s]+$/.test(url) && !/^\/themes\/[a-z-]+\.jpg$/.test(url))
      return setError("Use an HTTPS link for the dish photo.");
    const parse = (text: string) =>
      text
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const at = l.lastIndexOf("=");
          const name = l.slice(0, at).trim(),
            price = Number(l.slice(at + 1));
          if (at < 1 || !name || !Number.isFinite(price) || price < 0)
            throw Error("Use one option per line as Name=Price, with a non-negative amount.");
          return { id: crypto.randomUUID(), name, price };
        });
    let variants, addons;
    try {
      variants = parse(sizes).map((v) => ({ id: v.id, name: v.name, priceDelta: v.price }));
      addons = parse(extras);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await supabaseQueries.insertMenuItem({
        id: crypto.randomUUID(),
        available: true,
        prepTimeMins: 12,
        ...editing,
        ...form,
        variants,
        addons,
        outletId: currentBrandOutlet.id,
        name: form.name.trim(),
        price,
        image: url || "/themes/bistro.jpg",
        channelPrices: {
          swiggy: price,
          zomato: price,
          ...editing?.channelPrices,
          dineIn: price,
          takeaway: price,
        },
      });
      if (!Array.isArray(result) || result.length !== 1) throw Error();
      window.dispatchEvent(new Event("rk-refresh"));
      setShowAdd(false);
    } catch {
      setError("Could not save the dish. Check your connection and access.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu & Channel Pricing"
        description="Set prices, upload photo links and control which dishes are available for guests."
        action={
          <button
            onClick={() => openEditor()}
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
                <th className="py-3 px-4">Takeaway</th>
                <th className="py-3 px-4">Menu</th>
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
                      <span
                        className={`text-[10px] font-bold uppercase ${m.vegType === "veg" ? "text-emerald-600" : "text-amber-700"}`}
                      >
                        ● {m.vegType}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-gray-600">{m.station}</td>
                  <td className="py-3 px-4 font-bold">₹{m.channelPrices.dineIn}</td>
                  <td className="py-3 px-4 font-semibold text-orange-700">₹{m.channelPrices.takeaway}</td>
                  <td className="py-3 px-4 text-xs text-gray-500 max-w-[220px] truncate">
                    <button className="font-bold text-green-800" onClick={() => openEditor(m)}>
                      Edit dish
                    </button>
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

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title={editing ? "Edit dish" : "Add New Menu Dish"}
      >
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
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              min="0.01"
              max="999999"
              step="0.01"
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
          <textarea
            aria-label="Description"
            placeholder="Ingredients and description"
            maxLength={500}
            className="w-full px-3 py-2 rounded-xl border"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <input
            aria-label="Photo URL"
            placeholder="Dish photo URL (https://…)"
            className="w-full px-3 py-2 rounded-xl border"
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
          />
          <label className="block text-sm">
            Sizes and additional price
            <textarea
              className="block w-full rounded-xl border p-3"
              placeholder={"Regular=0\nLarge=60"}
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            Add-ons and price
            <textarea
              className="block w-full rounded-xl border p-3"
              placeholder={"Extra cheese=30"}
              value={extras}
              onChange={(e) => setExtras(e.target.value)}
            />
          </label>
          {error && (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <button
            disabled={saving}
            type="submit"
            className="w-full py-3 rounded-xl bg-brand-600 text-white text-sm font-bold shadow-brand"
          >
            Save Dish
          </button>
        </form>
      </Modal>
    </div>
  );
}
