"use client";
import React, { useState, useEffect } from "react";
import { usePos } from "@/context/PosContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PageHeader } from "@/components/ui/PageHeader";
import { hasModuleAccess } from "@/lib/planFeatures";
type Row = Record<string, any>;
export default function Operations() {
  const { currentBrandOutlet: outlet, orders, inventory, menuItems, authProfile } = usePos();
  const [tab, setTab] = useState("Payments");
  const [rows, setRows] = useState<Record<string, Row[]>>({});
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const db = getSupabaseBrowserClient();
  async function refresh() {
    if (!outlet) return;
    const names = [
      "order_tenders",
      "order_refunds",
      "day_closings",
      "suppliers",
      "purchase_orders",
      "menu_recipes",
      "stock_movements",
    ];
    const values = await Promise.all(
      names.map(async (name) => {
        const data: Row[] = [];
        let error = null;
        for (let offset = 0; ; offset += 500) {
          let query = db
            .from(name)
            .select("*")
            .eq("outlet_id", outlet!.id)
            .range(offset, offset + 499);
          query =
            name === "menu_recipes"
              ? query.order("menu_item_id").order("inventory_item_id")
              : query.order("id");
          const result = await query;
          if (result.error) {
            error = result.error;
            break;
          }
          data.push(...(result.data || []));
          if ((result.data || []).length < 500) break;
        }
        if (error)
          throw Error("Operational records could not be loaded. Check the database migration and access.");
        return [name, data || []];
      }),
    );
    setRows(Object.fromEntries(values));
  }
  useEffect(() => {
    void refresh().catch((e) => setMessage(e.message));
  }, [outlet?.id]);
  async function submit(
    e: React.FormEvent<HTMLFormElement>,
    work: (f: FormData) => PromiseLike<{ error: unknown }>,
  ) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      const result = await work(new FormData(form));
      if (result.error) throw result.error;
      await refresh();
      window.dispatchEvent(new Event("rk-refresh"));
      form.reset();
      setMessage("Saved successfully.");
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : String((e as Row)?.message || "Could not save. Check details and try again."),
      );
    } finally {
      setBusy(false);
    }
  }
  const input = "block w-full rounded-xl border border-slate-200 p-3 mt-1 text-sm";
  const button = "rounded-full bg-green-800 px-5 py-3 font-bold text-white disabled:opacity-50";
  const panel = "rounded-2xl bg-white border border-slate-200 p-5 space-y-4";
  const field = (name: string, label: string, type = "text", required = true) => (
    <label className="block text-sm font-semibold">
      {label}
      <input
        className={input}
        name={name}
        type={type}
        required={required}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
      />
    </label>
  );
  const select = (name: string, label: string, options: Array<[string, string]>) => (
    <label className="block text-sm font-semibold">
      {label}
      <select required className={input} name={name}>
        <option value="">Choose…</option>
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
  const modes: Array<[string, string]> = [
    ["Cash", "Cash"],
    ["UPI", "UPI"],
    ["Card", "Card"],
  ];
  const billLabel = (o: (typeof orders)[number]) => o.orderNumber + " · ₹" + o.total;
  const remaining = (o: (typeof orders)[number]) =>
    o.total -
    (rows.order_refunds || []).filter((r) => r.order_id === o.id).reduce((n, r) => n + Number(r.amount), 0);
  const log = (name: string, columns: string[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr>
            {columns.map((c) => (
              <th className="p-2" key={c}>
                {c.replaceAll("_", " ")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(rows[name] || []).map((r, i) => (
            <tr key={r.id || i} className="border-t">
              {columns.map((c) => (
                <td key={c} className="p-2">
                  {String(r[c] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows[name]?.length && <p className="p-3 text-sm text-slate-500">No records yet.</p>}
    </div>
  );
  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurant Operations"
        description="Record payments, reconcile cash, receive purchases and maintain recipes."
      />
      <nav className="flex flex-wrap gap-2">
        {[
          "Payments",
          ...(authProfile?.role === "owner"
            ? [
                "Refunds",
                "Day closing",
                "Local Counter",
                ...(hasModuleAccess(outlet, "inventory") ? ["Suppliers", "Purchases", "Recipes"] : []),
              ]
            : []),
        ].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={tab === t ? button : "rounded-full border px-5 py-3 bg-white"}
          >
            {t}
          </button>
        ))}
      </nav>
      {message && (
        <p role="status" className="rounded-xl border bg-white p-4">
          {message}
        </p>
      )}
      {tab === "Local Counter" && authProfile?.role === "owner" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Windows local counter</h2>
          <p>
            Use the counter service on the restaurant Wi-Fi during an internet outage. Refresh its catalog
            before a shift. Export completed sales from the local counter and import them here when internet
            returns.
          </p>
          <button
            className={button}
            onClick={async () => {
              const { data, error } = await db
                .from("dining_tables")
                .select("id,outlet_id,table_number,section,seats")
                .eq("outlet_id", outlet!.id);
              if (error) {
                setMessage("Could not load tables.");
                return;
              }
              const value = {
                outlet,
                menuItems,
                tables: (data || []).map((t) => ({
                  id: t.id,
                  outletId: t.outlet_id,
                  number: t.table_number,
                  section: t.section,
                  seats: t.seats,
                })),
              };
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(value)], { type: "application/json" }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "counter-catalog.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Download counter catalog
          </button>
          <label className="block text-sm font-semibold">
            Import completed local sales
            <input
              className={input}
              type="file"
              accept=".json"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setBusy(true);
                setMessage("");
                const receipts: Array<{ id: string; receipt: Row }> = [];
                try {
                  const tickets = JSON.parse(await file.text());
                  if (!Array.isArray(tickets) || tickets.length > 1000)
                    throw Error("Choose a local sales export containing up to 1,000 bills.");
                  for (const ticket of tickets) {
                    if (
                      ticket.outletId !== outlet!.id ||
                      ticket.paymentStatus !== "paid" ||
                      ticket.kotStatus !== "bumped"
                    )
                      throw Error("Only paid and completed sales from this outlet can be imported.");
                    const response = await fetch("/api/orders", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ ...ticket, localCompleted: true }),
                    });
                    const receipt = await response.json();
                    if (!response.ok) throw Error(receipt.error || "A bill was not imported.");
                    receipts.push({ id: ticket.id, receipt });
                  }
                  setMessage(
                    "Imported " +
                      receipts.length +
                      " bills. Upload the downloaded receipt report to the local counter to confirm reconciliation.",
                  );
                  window.dispatchEvent(new Event("rk-refresh"));
                } catch (error) {
                  setMessage(
                    (error as Error).message +
                      " Successfully imported bills are included in the receipt report. Keep the original local export for retry.",
                  );
                } finally {
                  if (receipts.length) {
                    const url = URL.createObjectURL(
                      new Blob([JSON.stringify(receipts)], { type: "application/json" }),
                    );
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "cloud-receipts.json";
                    a.click();
                    URL.revokeObjectURL(url);
                  }
                  setBusy(false);
                  e.target.value = "";
                }
              }}
            />
          </label>
          <p className="text-sm">
            Imports recalculate prices and tax using the current cloud catalog. If totals changed, the import
            stops for reconciliation. Keep the local receipt and database backup until every bill is
            confirmed.
          </p>
        </section>
      )}
      {tab === "Payments" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Settle a bill with two payment methods</h2>
          <p className="text-sm">
            Confirm both payments before recording them. The two amounts must equal the bill total. Discounts
            remain as saved on the bill.
          </p>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) =>
              submit(e, (f) => {
                const o = orders.find((o) => o.id === f.get("ticket"))!;
                return db.rpc("settle_split", {
                  ticket: o.id,
                  expected: o.subtotal,
                  discount_value: o.discountAmount,
                  tenders: [
                    { mode: f.get("mode1"), amount: Number(f.get("amount1")) },
                    { mode: f.get("mode2"), amount: Number(f.get("amount2")) },
                  ],
                });
              })
            }
          >
            {select(
              "ticket",
              "Pending bill",
              orders
                .filter((o) => o.paymentStatus === "pending" && o.status !== "cancelled" && !o.offlineQueued)
                .map((o) => [o.id, billLabel(o)]),
            )}
            {select("mode1", "First payment method", modes)}
            {field("amount1", "First amount", "number")}
            {select("mode2", "Second payment method", modes)}
            {field("amount2", "Second amount", "number")}
            <button className={button} disabled={busy}>
              Record both payments
            </button>
          </form>
          {log("order_tenders", ["order_id", "mode", "amount", "posted_at"])}
        </section>
      )}
      {tab === "Refunds" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Record an issued refund</h2>
          <p className="text-sm">
            Issue the refund through the original provider or return cash first. Record its unique reference
            here. This form does not transfer money.
          </p>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) =>
              submit(e, (f) =>
                db.rpc("record_refund", {
                  ticket: f.get("ticket"),
                  refund_amount: Number(f.get("amount")),
                  refund_mode: f.get("mode"),
                  payment_reference: f.get("reference"),
                  why: f.get("reason"),
                }),
              )
            }
          >
            {select(
              "ticket",
              "Paid bill and refundable balance",
              orders
                .filter((o) => o.paymentStatus === "paid" && remaining(o) > 0)
                .map((o) => [o.id, o.orderNumber + " · ₹" + remaining(o)]),
            )}
            {field("amount", "Refund amount", "number")}
            {select("mode", "Refund method", modes)}
            {field("reference", "Unique refund reference")}
            {field("reason", "Reason")}
            <button className={button} disabled={busy}>
              Record issued refund
            </button>
          </form>
          {log("order_refunds", ["order_id", "amount", "mode", "reference", "reason", "created_at"])}
        </section>
      )}
      {tab === "Day closing" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Close a business day</h2>
          <p className="text-sm">
            Dates use India time. Settle or cancel pending orders first. Count the cash from sales after cash
            refunds. Opening float and unrelated cash movements are excluded. A saved closing is a snapshot.
            Later transactions remain visible in the payment ledger.
          </p>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) =>
              submit(e, (f) =>
                db.rpc("close_business_day", {
                  day: f.get("day"),
                  cash_count: Number(f.get("cash")),
                  note: f.get("notes"),
                }),
              )
            }
          >
            {field("day", "Business date", "date")}
            {field("cash", "Counted sales cash", "number")}
            {field("notes", "Notes", "text", false)}
            <button className={button} disabled={busy}>
              Save closing
            </button>
          </form>
          {log("day_closings", [
            "business_date",
            "gross",
            "refunds",
            "expected_cash",
            "counted_cash",
            "variance",
            "closed_at",
          ])}
        </section>
      )}
      {tab === "Suppliers" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Add supplier</h2>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) =>
              submit(e, (f) =>
                db.from("suppliers").insert({
                  outlet_id: outlet!.id,
                  name: f.get("name"),
                  phone: f.get("phone"),
                  email: f.get("email"),
                }),
              )
            }
          >
            {field("name", "Supplier name")}
            {field("phone", "Phone", "text", false)}
            {field("email", "Email", "email", false)}
            <button className={button} disabled={busy}>
              Save supplier
            </button>
          </form>
          {log("suppliers", ["name", "phone", "email", "active"])}
        </section>
      )}
      {tab === "Purchases" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Purchase order</h2>
          <p className="text-sm">
            Quantity uses the ingredient's stock unit. Save a draft, then receive it once goods arrive.
            Reusing the same reference and details safely retries receipt.
          </p>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) =>
              submit(e, (f) =>
                db.rpc("receive_purchase", {
                  supplier: f.get("supplier"),
                  invoice: f.get("reference"),
                  purchase_lines: [
                    { item: f.get("item"), quantity: Number(f.get("quantity")), cost: Number(f.get("cost")) },
                  ],
                  receive_now: f.get("receive") === "on",
                }),
              )
            }
          >
            {select(
              "supplier",
              "Supplier",
              (rows.suppliers || []).filter((r) => r.active).map((r) => [r.id, r.name]),
            )}
            {field("reference", "Unique purchase reference")}
            {select(
              "item",
              "Ingredient",
              inventory.map((i) => [i.id, i.name + " (" + i.unit + ")"]),
            )}
            {field("quantity", "Quantity", "number")}
            {field("cost", "Unit cost", "number")}
            <label className="text-sm">
              <input type="checkbox" name="receive" /> Goods received, add to stock
            </label>
            <button className={button} disabled={busy}>
              Save purchase
            </button>
          </form>
          {(rows.purchase_orders || [])
            .filter((p) => p.status === "draft")
            .map((p) => (
              <button
                key={p.id}
                disabled={busy}
                className={button}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const { error } = await db.rpc("receive_purchase", {
                      supplier: p.supplier_id,
                      invoice: p.reference,
                      purchase_lines: p.lines,
                      receive_now: true,
                    });
                    if (error) throw error;
                    await refresh();
                    window.dispatchEvent(new Event("rk-refresh"));
                    setMessage("Goods received.");
                  } catch (e) {
                    setMessage((e as Row).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Receive {p.reference}
              </button>
            ))}
          {log("purchase_orders", ["reference", "status", "amount", "received_at"])}
        </section>
      )}
      {tab === "Recipes" && (
        <section className={panel}>
          <h2 className="text-xl font-bold">Dish ingredients</h2>
          <p className="text-sm">
            Use the inventory item's stock unit for quantity per dish. Ingredients are reserved when the order
            is saved. Variants and add-ons currently use the same base recipe.
          </p>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) =>
              submit(e, (f) =>
                db.from("menu_recipes").upsert({
                  outlet_id: outlet!.id,
                  menu_item_id: f.get("menu"),
                  inventory_item_id: f.get("item"),
                  quantity: Number(f.get("quantity")),
                }),
              )
            }
          >
            {select(
              "menu",
              "Dish",
              menuItems.map((m) => [m.id, m.name]),
            )}
            {select(
              "item",
              "Ingredient",
              inventory.map((i) => [i.id, i.name + " (" + i.unit + ")"]),
            )}
            {field("quantity", "Quantity per dish", "number")}
            <button className={button} disabled={busy}>
              Save recipe ingredient
            </button>
          </form>
          {log("menu_recipes", ["menu_item_id", "inventory_item_id", "quantity"])}
          {log("stock_movements", ["inventory_item_id", "quantity", "source", "created_at"])}
        </section>
      )}
    </div>
  );
}
