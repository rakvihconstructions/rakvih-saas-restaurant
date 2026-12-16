"use client";

import { useState, type FormEvent } from "react";
import { Folder, FolderTree, Plus } from "lucide-react";
import { usePos } from "@/context/PosContext";
import styles from "./menu.module.css";

export default function GroupList({ nested = false }: { nested?: boolean }) {
  const { categories, subcategories, menuItems, saveGroup, menuSetup } = usePos();
  const [open, setOpen] = useState(false);
  const [parent, setParent] = useState("");
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const title = nested ? "Subcategories" : "Categories";
  const single = nested ? "Subcategory" : "Category";
  const Icon = nested ? FolderTree : Folder;
  const groups = nested ? subcategories : categories;
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const rows = groups.filter(
    (g) => (!filter || g.parentId === filter) && g.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const counts = new Map<string, number>();
  for (const item of menuItems) {
    const id = nested ? item.subcategoryId : item.categoryId;
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || menuSetup !== "ready") return;
    const value = name.trim();
    if (!value) return setError("Enter a name.");
    if (
      groups.some(
        (g) => (!nested || g.parentId === parent) && g.name.trim().toLowerCase() === value.toLowerCase(),
      )
    )
      return setError("This name is already in the list.");
    setSaving(true);
    setError("");
    try {
      await saveGroup(value, nested ? parent : undefined);
      setOpen(false);
      setSearch("");
      setFilter("");
      setSaved(value + " added.");
    } catch {
      setError("Could not save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className={styles.heading}>
        <h1>
          {title} ({groups.length})
        </h1>
        <button
          type="button"
          className={styles.action}
          aria-expanded={open}
          disabled={saving || menuSetup !== "ready"}
          onClick={() => {
            setOpen(!open);
            setParent(filter);
            setName("");
            setError("");
            setSaved("");
          }}
        >
          <Plus size={18} />
          Add {single}
        </button>
      </header>
      {open && (
        <form onSubmit={submit} className={styles.panel}>
          <section>
            <h2 className="text-lg font-bold">New {single.toLowerCase()}</h2>
            <div className={styles.grid}>
              {nested && (
                <label>
                  Category
                  <select
                    required
                    disabled={saving}
                    value={parent}
                    onChange={(e) => setParent(e.target.value)}
                  >
                    <option value="">Choose a category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                {single} name
                <input
                  autoFocus
                  required
                  maxLength={80}
                  disabled={saving}
                  placeholder={nested ? "e.g. Fresh juices" : "e.g. Drinks"}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            </div>
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button className={styles.primary} disabled={saving || menuSetup !== "ready"}>
                {saving ? "Saving…" : "Save " + single}
              </button>
              <button type="button" disabled={saving} onClick={() => setOpen(false)}>
                Cancel
              </button>
            </div>
          </section>
        </form>
      )}
      {saved && (
        <p role="status" className="text-sm font-bold text-green-800">
          {saved}
        </p>
      )}
      <div className={styles.panel}>
        <section>
          <div className={styles.grid}>
            <input
              type="search"
              aria-label={"Search " + title}
              placeholder={"Search " + title.toLowerCase()}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {nested && (
              <select
                aria-label="Filter by category"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {!rows.length && (
            <p className="py-6 text-center text-sm text-slate-600">
              {groups.length ? "No matching results." : "No " + title.toLowerCase() + " yet."}
            </p>
          )}
          <ul className="divide-y divide-green-950/10">
            {rows.map((g) => {
              const count = counts.get(g.id) ?? 0;
              const children = nested ? 0 : subcategories.filter((sub) => sub.parentId === g.id).length;
              return (
                <li key={g.id} className="flex items-center gap-3 py-4">
                  <Icon size={42} className="shrink-0 rounded-xl bg-[#edf7e5] p-2.5 text-green-800" />
                  <div className="min-w-0 flex-1 break-words">
                    <h2 className="font-extrabold">{g.name}</h2>
                    <p className="mt-1 text-xs text-slate-600">
                      {nested
                        ? names.get(g.parentId ?? "")
                        : children + " " + (children === 1 ? "subcategory" : "subcategories")}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#f3f7ef] px-3 py-2 text-xs font-bold">
                    {count} {count === 1 ? "item" : "items"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
