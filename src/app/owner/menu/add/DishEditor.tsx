"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { KitchenStation, MenuItem, VegType } from "@/types/pos";
import styles from "../menu.module.css";

import Link from "next/link";
import { useRouter } from "next/navigation";
type Option = { id: string; name: string; amount: string };

function Options({
  title,
  rows,
  change,
  example,
}: {
  title: string;
  rows: Option[];
  change: (rows: Option[]) => void;
  example: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        <button
          type="button"
          onClick={() => change([...rows, { id: crypto.randomUUID(), name: "", amount: "" }])}
        >
          <Plus size={16} /> Add
        </button>
      </div>
      {rows.map((row, i) => {
        const update = (patch: Partial<Option>) =>
          change(rows.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
        return (
          <div key={row.id} className="grid grid-cols-[1fr_6rem_auto] items-end gap-2">
            <label>
              Name
              <input
                required
                value={row.name}
                placeholder={example}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Extra ₹
              <input
                required
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                value={row.amount}
                onChange={(e) => update({ amount: e.target.value })}
              />
            </label>
            <button
              type="button"
              aria-label={`Remove ${title} ${i + 1}`}
              onClick={() => change(rows.filter((r) => r.id !== row.id))}
            >
              <Trash2 size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default function DishEditor({ editId }: { editId?: string }) {
  const { menuItems, currentBrandOutlet } = usePos();
  const item = menuItems.find((m) => m.id === editId);
  if (editId && !item)
    return (
      <p>
        Dish unavailable.{" "}
        <Link href="/owner/menu/list" className="underline">
          Return to menu list
        </Link>
      </p>
    );
  if (!currentBrandOutlet) return null;
  return <MenuEditor outletId={currentBrandOutlet.id} item={item} />;
}
function MenuEditor({ outletId, item }: { outletId: string; item?: MenuItem }) {
  const { categories, subcategories, menuItems, saveDish, menuSetup } = usePos();
  const router = useRouter();
  const ready = menuSetup === "ready";
  const [category, setCategory] = useState(item?.categoryId || "");
  const [child, setChild] = useState(item?.subcategoryId || "");
  const [sizes, setSizes] = useState<Option[]>(() =>
    (item?.variants || []).map((v) => ({ id: v.id, name: v.name, amount: String(v.priceDelta) })),
  );
  const [extras, setExtras] = useState<Option[]>(() =>
    (item?.addons || []).map((v) => ({ id: v.id, name: v.name, amount: String(v.price) })),
  );
  const [url, setUrl] = useState(item?.image || "");
  const [photo, setPhoto] = useState<File>();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const childrenOf = (id: string) => subcategories.filter((g) => g.parentId === id);

  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const src = URL.createObjectURL(photo);
    setPreview(src);
    return () => URL.revokeObjectURL(src);
  }, [photo]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name")).trim();
    const price = Number(data.get("price"));

    if (!name || !category || price <= 0 || !Number.isFinite(price))
      return setError("Choose a category and enter a dish name and price.");
    if (child && !childrenOf(category).some((c) => c.id === child))
      return setError("Select a matching subcategory.");
    for (const rows of [sizes, extras]) {
      const names = rows.map((r) => r.name.trim().toLowerCase());
      if (names.includes("") || new Set(names).size !== rows.length)
        return setError("Give each size and add-on a unique name.");
    }
    let image = url.trim();
    if (!photo && image && image !== item?.image && !/^https:\/\/[^\s]+$/.test(image))
      return setError("Use an HTTPS photo link.");
    setBusy(true);
    setError("");
    try {
      if (photo) {
        const bucket = getSupabaseBrowserClient().storage.from("menu-photos");
        const path = outletId + "/" + crypto.randomUUID() + "." + photo.type.split("/")[1];
        const upload = await bucket.upload(path, photo);
        if (upload.error)
          return setError("Photo upload failed. Check the menu-photos bucket or use an HTTPS link.");
        image = bucket.getPublicUrl(path).data.publicUrl;
        setUrl(image);
        setPhoto(undefined);
        if (file.current) file.current.value = "";
      }
      const latest = menuItems.find((m) => m.id === item?.id);
      if (item && !latest) return setError("This dish is no longer available. Refresh the menu.");
      await saveDish({
        id: crypto.randomUUID(),
        available: true,
        ...latest,
        outletId,
        name,
        price,
        categoryId: category,
        subcategoryId: ready ? child : undefined,
        image: image || "/themes/bistro.jpg",
        station: data.get("station") as KitchenStation,
        vegType: data.get("diet") as VegType,
        description: String(data.get("description")).trim(),
        prepTimeMins: Number(data.get("prep")),
        channelPrices: {
          swiggy: price,
          zomato: price,
          ...latest?.channelPrices,
          dineIn: price,
          takeaway: price,
        },
        variants: sizes.map((v) => ({ id: v.id, name: v.name.trim(), priceDelta: Number(v.amount) })),
        addons: extras.map((a) => ({ id: a.id, name: a.name.trim(), price: Number(a.amount) })),
      });

      router.push("/owner/menu/list");
    } catch {
      setError("Dish not saved. Check your connection and try again.");

      setBusy(false);
    }
  }
  return (
    <>
      <header className={styles.heading}>
        <h1>{item ? "Edit Menu Item" : "Add Menu Item"}</h1>
        <Link href="/owner/menu/list" className={styles.action}>
          Menu List
        </Link>
      </header>
      <form onSubmit={submit} className={styles.panel}>
        <fieldset disabled={busy || menuSetup === "error"} className="min-w-0">
          <section>
            <h3>
              <b>1</b> Choose a category
            </h3>
            <div className={styles.grid}>
              <label>
                Category
                <select
                  required
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setChild("");

                    setError("");
                  }}
                >
                  <option value="">Select a category</option>
                  {categories.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Subcategory (optional)
                <select
                  disabled={!category || !ready}
                  value={child}
                  onChange={(e) => setChild(e.target.value)}
                >
                  <option value="">{category ? "No subcategory" : "Choose a category first"}</option>
                  {childrenOf(category).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section>
            <h3>
              <b>2</b> Dish &amp; pricing
            </h3>
            <div className={styles.grid}>
              <label>
                Dish name
                <input name="name" required defaultValue={item?.name} placeholder="e.g. Mango lassi" />
              </label>
              <label>
                Price in ₹ · dine-in and takeaway
                <input
                  name="price"
                  required
                  defaultValue={item?.price}
                  type="number"
                  min="0.01"
                  max="99999999.99"
                  step="0.01"
                  placeholder="120.00"
                />
              </label>
              <label>
                Food type
                <select name="diet" defaultValue={item?.vegType}>
                  <option value="veg">Vegetarian</option>
                  <option value="non-veg">Non-vegetarian</option>
                  <option value="egg">Egg</option>
                </select>
              </label>
              <label>
                Kitchen station
                <select name="station" defaultValue={item?.station}>
                  {["Main Kitchen", "Tandoor", "Bar & Beverages", "Desserts"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Preparation time (minutes)
                <input
                  name="prep"
                  type="number"
                  min="0"
                  max="1440"
                  required
                  defaultValue={item?.prepTimeMins ?? 12}
                />
              </label>
              <label>
                Description (optional)
                <input
                  name="description"
                  defaultValue={item?.description}
                  placeholder="Ingredients or serving details"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#f6f9f2] p-4">
              {preview || (url === item?.image && url) || url.startsWith("https://") ? (
                <img src={preview || url} alt="Dish preview" className="size-24 rounded-xl object-cover" />
              ) : (
                <ImagePlus className="size-20 rounded-xl border border-dashed border-green-900/25 p-6 text-green-800" />
              )}
              <div className="min-w-0 flex-1 basis-64 space-y-3">
                {ready && (
                  <label>
                    Photo · JPG, PNG or WebP up to 3 MB
                    <input
                      ref={file}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (
                          f &&
                          (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 3145728)
                        ) {
                          e.target.value = "";
                          setPhoto(undefined);
                          setError("Choose a JPG, PNG or WebP up to 3 MB.");
                          return;
                        }
                        setPhoto(f);
                        setError("");
                      }}
                    />
                  </label>
                )}
                {!photo && (
                  <label>
                    {ready ? "Or paste a photo link" : "Photo link (optional)"}
                    <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
                  </label>
                )}
                {(photo || url) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto(undefined);
                      setUrl("");
                      if (file.current) file.current.value = "";
                    }}
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </section>
          <section>
            <h3>
              <b>3</b> Sizes &amp; add-ons <small className="font-normal">(optional)</small>
            </h3>
            <p className="text-sm text-slate-600">
              Enter only the extra charge above the dish price. Use ₹0 for a free option.
            </p>
            <div className={styles.grid}>
              <Options title="Sizes" example="Large" rows={sizes} change={setSizes} />
              <Options title="Add-ons" example="Extra cheese" rows={extras} change={setExtras} />
            </div>
          </section>
          <section>
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <button type="submit" className={styles.primary}>
                {busy ? "Saving…" : item ? "Save changes" : "Add menu item"}
              </button>
              <Link className="text-sm font-bold" href="/owner/menu/list">
                Cancel
              </Link>
            </div>
          </section>
        </fieldset>
      </form>
    </>
  );
}
