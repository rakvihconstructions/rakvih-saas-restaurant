"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { PackagePlus } from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { MenuItem } from "@/types/pos";
import styles from "../menu.module.css";

type Mode = "add" | "set" | "unlimited";
export default function MenuStock() {
  const { menuItems, categories, menuSetup, setMenuStock } = usePos();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<MenuItem>();
  const [mode, setMode] = useState<Mode>("add");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const missing = menuItems.some((item) => item.stockQuantity === undefined);
  const dishes = menuItems.filter(
    (m) =>
      (!category || m.categoryId === category) &&
      (!filter ||
        (filter === "sold"
          ? m.stockQuantity === 0
          : filter === "unlimited"
            ? m.stockQuantity == null
            : m.stockQuantity != null)) &&
      m.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const next =
    mode === "unlimited" ? null : Number(amount) + (mode === "add" ? (editing?.stockQuantity ?? 0) : 0);
  function open(item: MenuItem) {
    setEditing(item);
    setMode(item.stockQuantity == null ? "set" : "add");
    setAmount("");
    setError("");
    setMessage("");
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || busy) return;
    if (next !== null && (!Number.isSafeInteger(next) || next < 0 || next > 2147483647))
      return setError("Enter a valid whole number of portions.");
    setBusy(true);
    try {
      await setMenuStock(editing, next);
      setMessage(
        editing.name + " updated. " + (next === null ? "No portion limit." : next + " portions remaining."),
      );
      setEditing(undefined);
    } catch {
      setError("Could not save. Check the latest quantity and reopen this dish before trying again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className={styles.heading}>
        <h1>Menu Stock</h1>
        <Link className={styles.action} href="/owner/menu/list">
          Menu List
        </Link>
      </header>
      <div className={styles.panel}>
        <div className="bg-[#103d2b] p-5 text-white">
          <h2 className="text-lg font-bold">Portions available to sell</h2>
          <p className="mt-2 text-sm leading-6 text-green-50">
            Set a quantity for each dish. Orders use one portion per serving. At zero, the dish stops taking
            new orders. Leave a dish unlimited to skip counting.
          </p>
        </div>
        <section>
          {missing && (
            <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm">
              Run 20261216_menu_stock.sql in Supabase, then refresh to start tracking portions.
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-3">
            <input
              type="search"
              aria-label="Search dishes"
              placeholder="Search dishes"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select aria-label="Stock status" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All dishes</option>
              <option value="limited">Tracked</option>
              <option value="sold">Sold out</option>
              <option value="unlimited">Unlimited</option>
            </select>
          </div>
          {message && (
            <p role="status" className="font-bold text-green-800">
              {message}
            </p>
          )}
          {!dishes.length && <p>{menuItems.length ? "No matching dishes." : "Add a menu item first."}</p>}
          {dishes.map((m) => (
            <article key={m.id} className="space-y-4 border-t border-green-950/10 pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src={m.image || "/themes/bistro.jpg"}
                  alt=""
                  className="size-12 rounded-xl object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1 basis-36 break-words">
                  <h3 className="font-extrabold">{m.name}</h3>
                  <p className="text-xs text-slate-600">
                    {categories.find((c) => c.id === m.categoryId)?.name}
                    {!m.available && " · Disabled"}
                  </p>
                </div>
                <strong className={m.stockQuantity === 0 ? "text-amber-800" : "text-green-800"}>
                  {m.stockQuantity === undefined
                    ? "—"
                    : m.stockQuantity === null
                      ? "Unlimited"
                      : m.stockQuantity === 0
                        ? "Sold out"
                        : m.stockQuantity + " left"}
                </strong>
                <button
                  disabled={busy || missing || menuSetup === "error"}
                  aria-expanded={editing?.id === m.id}
                  onClick={() => (editing?.id === m.id ? setEditing(undefined) : open(m))}
                >
                  <PackagePlus size={16} />
                  {m.stockQuantity == null ? "Set stock" : "Adjust stock"}
                </button>
              </div>
              {editing?.id === m.id && (
                <form onSubmit={save} className="space-y-4 rounded-2xl bg-[#f3f8ee] p-4">
                  <div className={styles.grid}>
                    <label>
                      Action
                      <select
                        disabled={busy}
                        value={mode}
                        onChange={(e) => {
                          setMode(e.target.value as Mode);
                          setAmount("");
                        }}
                      >
                        {editing.stockQuantity != null && <option value="add">Add portions</option>}
                        <option value="set">Set exact quantity</option>
                        {editing.stockQuantity != null && <option value="unlimited">Stop tracking</option>}
                      </select>
                    </label>
                    {mode !== "unlimited" && (
                      <label>
                        Portions
                        <input
                          disabled={busy}
                          required
                          type="number"
                          inputMode="numeric"
                          step="1"
                          min={mode === "add" ? 1 : 0}
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                        />
                      </label>
                    )}
                  </div>
                  {next === null ? (
                    <p>New orders will no longer deduct portions.</p>
                  ) : (
                    amount && (
                      <p>
                        New quantity <strong>{next}</strong>
                      </p>
                    )
                  )}
                  {error && (
                    <p role="alert" className="text-red-700">
                      {error}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button className={styles.primary} disabled={busy || menuSetup === "error"}>
                      {busy ? "Saving…" : "Save stock"}
                    </button>
                    <button type="button" disabled={busy} onClick={() => setEditing(undefined)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
