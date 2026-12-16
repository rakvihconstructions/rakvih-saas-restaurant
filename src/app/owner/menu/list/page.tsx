"use client";
import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { MenuItem } from "@/types/pos";
import styles from "../menu.module.css";
export default function MenuList() {
  const { categories, subcategories, menuItems, toggleMenuItemAvailability, menuSetup } = usePos();
  const [busy, setBusy] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [subfilter, setSubfilter] = useState("");
  const groups = [...categories, ...subcategories];
  const groupLabel = (id?: string) => groups.find((g) => g.id === id)?.name;
  const childrenOf = (id: string) => subcategories.filter((g) => g.parentId === id);
  const dishes = menuItems.filter(
    (m) =>
      (!status || m.available === (status === "enabled")) &&
      (!filter || filter === m.categoryId) &&
      (!subfilter || subfilter === m.subcategoryId) &&
      [m.name, groupLabel(m.categoryId), groupLabel(m.subcategoryId)]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  async function toggle(m: MenuItem) {
    setBusy(true);
    setAvailabilityError("");
    try {
      await toggleMenuItemAvailability(m.id);
    } catch {
      setAvailabilityError("Could not update availability. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className={styles.heading}>
        <h1>Menu List ({dishes.length})</h1>
        <Link className={styles.action} href="/owner/menu/add">
          <Plus size={16} />
          Add Menu Item
        </Link>
      </header>
      <div id="menu-list" className={styles.panel}>
        <section>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <input
              type="search"
              aria-label="Search menu"
              placeholder="Search dishes or categories"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter category"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setSubfilter("");
              }}
            >
              <option value="">All categories</option>
              {categories.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter subcategory"
              disabled={!filter}
              value={subfilter}
              onChange={(e) => setSubfilter(e.target.value)}
            >
              <option value="">All subcategories</option>
              {childrenOf(filter).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter availability"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="enabled">Enabled</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          {availabilityError && (
            <p role="alert" className="text-red-700">
              {availabilityError}
            </p>
          )}
          {!dishes.length && (
            <p className="py-5 text-center text-slate-500">
              {menuItems.length ? "No matching dishes." : "Select Add Menu Item to create your first dish."}
            </p>
          )}
          {dishes.map((m) => (
            <article
              key={m.id}
              className="flex flex-wrap items-center gap-3 border-t border-green-950/10 pt-4"
            >
              <img
                src={m.image || "/themes/bistro.jpg"}
                loading="lazy"
                alt=""
                className="size-14 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1 basis-40 break-words">
                <h4 className="font-bold">{m.name}</h4>
                <p className="text-sm text-slate-600">
                  {[groupLabel(m.categoryId) || "Unassigned", groupLabel(m.subcategoryId)]
                    .filter(Boolean)
                    .join(" / ")}
                </p>
                <p className="text-xs text-slate-500">
                  {m.vegType} · {m.station}
                </p>
              </div>
              {m.stockQuantity === 0 && (
                <Link className="text-xs font-bold text-amber-800 underline" href="/owner/menu/stock">
                  Sold out
                </Link>
              )}
              <strong>
                ₹
                {m.price.toLocaleString("en-IN", {
                  minimumFractionDigits: Number.isInteger(m.price) ? 0 : 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
              <button
                type="button"
                role="switch"
                aria-checked={m.available}
                aria-label={m.name + " enabled"}
                title={m.available ? "Disable item" : "Enable item"}
                className={styles.toggle}
                disabled={busy || menuSetup === "error"}
                onClick={() => toggle(m)}
              >
                <span aria-hidden="true" />
                {m.available ? "Enabled" : "Disabled"}
              </button>

              <Link
                href={"/owner/menu/add?edit=" + encodeURIComponent(m.id)}
                className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-bold text-green-800"
              >
                <Pencil size={15} /> Edit
              </Link>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
