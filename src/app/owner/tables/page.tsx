"use client";

import { hasModuleAccess } from "@/lib/planFeatures";
import { Pencil, Trash2, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import Link from "next/link";
import { Printer, QrCode, Download, ExternalLink, Plus, CalendarCheck, Armchair } from "lucide-react";
import { usePos } from "@/context/PosContext";

import { Modal } from "@/components/ui/Modal";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import { downloadTableQrPng, layouts, tablePdf } from "@/lib/qrCode";
import { DiningTable, TableReservation } from "@/types/pos";

export default function OwnerTablesPage() {
  const { currentBrandOutlet, tables, reservations } = usePos();
  const [dialog, setDialog] = useState<"table" | "reservation" | "delete" | "cancel" | null>(null);
  const [table, setTable] = useState<DiningTable>();
  const [booking, setBooking] = useState<TableReservation>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [area, setArea] = useState("");
  const [view, setView] = useState("Tables");
  const modal = useRef<HTMLDialogElement>(null);
  const qr = hasModuleAccess(currentBrandOutlet, "qr");
  const sections = ["Main Hall", "AC Lounge", "Rooftop Patio"];
  const visible = tables.filter((t) => !area || t.section === area);
  const db = getSupabaseBrowserClient();
  const outletId = currentBrandOutlet?.id;
  const open = (kind: NonNullable<typeof dialog>, t?: DiningTable, r?: TableReservation) => {
    setTable(t);
    setBooking(r);
    setNotice("");
    setError("");
    setDialog(kind);
  };
  useEffect(() => {
    if (dialog) modal.current?.showModal();
    else modal.current?.close();
  }, [dialog]);
  async function save(
    event?: React.FormEvent<HTMLFormElement>,
    change?: TableReservation,
    status?: TableReservation["status"],
  ) {
    event?.preventDefault();
    if (busy || !outletId) return;
    const data = event ? new FormData(event.currentTarget) : null;
    const value = (key: string) => String(data?.get(key) ?? "").trim();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let result;
      if (change || dialog === "cancel") {
        const r = change || booking!;
        result = await db
          .from("table_reservations")
          .update({ status: status || "cancelled" })
          .eq("outlet_id", outletId)
          .eq("id", r.id)
          .eq("status", r.status)
          .select("id");
      } else if (dialog === "reservation") {
        const [hour, min] = value("time").split(":");
        const details = {
          guest_name: value("guest"),
          guest_phone: value("phone"),
          party_size: Number(value("party")),
          reservation_date: value("date"),
          time_slot: (Number(hour) % 12 || 12) + ":" + min + (Number(hour) < 12 ? " AM" : " PM"),
          seating_preference: value("section"),
          special_requests: value("notes"),
        };
        if (!details.guest_name || !details.guest_phone) throw Error("Enter the guest’s name and phone.");
        if (Date.parse(value("date") + "T" + value("time") + ":00+05:30") <= Date.now())
          throw Error("Choose a future date and time.");
        result = booking
          ? await db
              .from("table_reservations")
              .update(details)
              .eq("id", booking.id)
              .eq("outlet_id", outletId)
              .eq("status", booking.status)
              .select("id")
          : await db
              .from("table_reservations")
              .insert({
                ...details,
                outlet_slug: currentBrandOutlet.slug,
                outlet_id: outletId,
                status: "confirmed",
              })
              .select("id");
      } else {
        const patch = {
          table_number: value("number"),
          section: value("section"),
          seats: Number(value("seats")),
        };
        if (dialog !== "delete" && !patch.table_number) throw Error("Enter a table name.");
        if (table) {
          const query =
            dialog === "delete" ? db.from("dining_tables").delete() : db.from("dining_tables").update(patch);
          result = await query
            .eq("outlet_id", outletId)
            .eq("id", table.id)
            .eq("status", "free")
            .is("active_order_id", null)
            .select("id");
        } else
          result = await db
            .from("dining_tables")
            .insert({ ...patch, outlet_id: outletId })
            .select("id");
      }
      if (result.error || result.data?.length !== 1)
        throw Error(result.error?.message || "This record changed. Refresh before retrying.");
      setNotice(
        change
          ? "Reservation updated."
          : dialog === "delete"
            ? "Table deleted."
            : dialog === "cancel"
              ? "Reservation cancelled."
              : dialog === "table"
                ? "Table saved."
                : "Reservation saved.",
      );
      if (dialog === "table") {
        setView("Tables");
        setArea("");
      } else if (dialog === "reservation") setView("Reservations");
      setDialog(null);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }
  const time = booking?.timeSlot.match(/^(\d+):(\d+) (AM|PM)$/);
  const initialTime = time
    ? String((Number(time[1]) % 12) + (time[3] === "PM" ? 12 : 0)).padStart(2, "0") + ":" + time[2]
    : "";
  const title =
    dialog === "delete"
      ? "Delete table"
      : dialog === "cancel"
        ? "Cancel reservation"
        : dialog === "table"
          ? table
            ? "Edit table"
            : "Add table"
          : booking
            ? "Edit reservation"
            : "Add reservation";
  const [baseUrl, setBaseUrl] = useState("");
  const [previewTable, setPreviewTable] = useState<DiningTable | null>(null);
  const [printAllOpen, setPrintAllOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin);
    }
  }, []);

  const brandName = currentBrandOutlet?.brandName || "Restaurant";
  const outletName = currentBrandOutlet?.outletName || "";
  const cleanBase = baseUrl.replace(/\/+$/, "");

  const getTableUrl = (table: DiningTable) => `${cleanBase}/table/${table.id}`;

  const card = (table: DiningTable) => ({
    url: getTableUrl(table),
    brandName,
    outletName,
    tableNumber: table.number,
    section: table.section,
  });
  const [size, setSize] = useState(1);
  const [working, setWorking] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const warning = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(cleanBase) && (
    <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
      Local preview only. Open the admin panel on your public website before downloading codes for customers.
    </p>
  );
  async function exportSheet(print: boolean) {
    const tab = print ? window.open("about:blank", "_blank") : null;
    setWorking(true);
    setPdfError("");
    try {
      const url = await tablePdf(tables.map(card), layouts[size]);
      if (tab) tab.location.replace(url);
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = outletName + "-Tables-" + layouts[size].label + ".pdf";
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch {
      tab?.close();
      setPdfError("Could not prepare the sheet. Please try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="owner-banner flex flex-wrap items-center justify-between gap-5">
        <div>
          <p>Dining room</p>
          <h1>Tables &amp; Reservations</h1>
          <div className="mt-3 text-sm text-green-100">
            {tables.filter((t) => t.status === "free").length} of {tables.length} tables free ·{" "}
            {reservations.filter((r) => r.status === "pending").length} pending reservations
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="owner-primary" onClick={() => open("table")}>
            <Plus size={17} />
            Add table
          </button>
          <button className="owner-primary" onClick={() => open("reservation")}>
            <CalendarCheck size={17} />
            Add reservation
          </button>
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="owner-tabs">
          {["Tables", "Reservations"].map((tab) => (
            <button key={tab} aria-pressed={view === tab} onClick={() => setView(tab)}>
              {tab}
            </button>
          ))}
        </nav>
        {view === "Tables" && (
          <select
            aria-label="Dining area"
            className="rounded-xl border bg-white p-3 text-sm"
            value={area}
            onChange={(e) => setArea(e.target.value)}
          >
            <option value="">All areas</option>
            {sections.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        {view === "Tables" && !qr && currentBrandOutlet && (
          <p className="text-sm text-slate-600">Table QR codes require Growth Suite, Enterprise or the QR Ordering add-on.</p>
        )}
        {view === "Tables" && qr && (
          <button className="owner-primary" disabled={!tables.length} onClick={() => setPrintAllOpen(true)}>
            <QrCode size={17} /> Download all QRs
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="text-sm font-bold text-green-800">
          {notice}
        </p>
      )}
      {error && !dialog && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {view === "Tables" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {!visible.length && <p className="rounded-2xl bg-white p-6">No tables in this area.</p>}
          {visible.map((t) => {
            const locked = !!t.activeOrderId || t.status !== "free";
            return (
              <article key={t.id} className="owner-card">
                <div className="flex items-center justify-between gap-3">
                  <Armchair className="size-12 rounded-2xl bg-[#e9f7db] p-3 text-green-800" />
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${locked ? "bg-amber-100 text-amber-900" : "bg-green-50 text-green-800"}`}
                  >
                    {t.status.replaceAll("_", " ")}
                  </span>
                </div>
                <h2 className="mt-5 break-words text-2xl font-extrabold">{t.number}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {t.section} · {t.seats} seats
                </p>
                {locked && <p className="mt-3 text-xs">Close the active bill to make changes.</p>}
                <div className="owner-actions">
                  <button disabled={locked || busy} onClick={() => open("table", t)}>
                    <Pencil size={15} /> Edit
                  </button>
                  <button disabled={locked || busy} className="danger" onClick={() => open("delete", t)}>
                    <Trash2 size={15} /> Delete
                  </button>
                  {qr && (
                    <button onClick={() => setPreviewTable(t)}>
                      <QrCode size={16} /> QR
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {!reservations.length && (
            <p className="owner-card">No reservations yet. Select Add reservation to book a table.</p>
          )}
          {reservations.map((r) => (
            <article key={r.id} className="owner-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="break-words text-lg font-bold">{r.guestName}</h2>
                <span className="rounded-full bg-green-50 px-3 py-2 text-xs font-bold capitalize">
                  {r.status}
                </span>
              </div>
              <p className="mt-3 font-bold">
                {r.date} · {r.timeSlot} · {r.partySize} guests
              </p>
              <p className="mt-2 text-sm">
                {r.guestPhone} ·{" "}
                {tables.find((t) => t.id === r.assignedTableId)?.number || r.seatingPreference}
              </p>
              <p className="mt-2 break-words text-sm text-slate-500">{r.specialRequests}</p>
              {["pending", "confirmed"].includes(r.status) && (
                <div className="owner-actions">
                  <button disabled={busy} onClick={() => open("reservation", undefined, r)}>
                    <Pencil size={15} /> Edit
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => save(undefined, r, r.status === "pending" ? "confirmed" : "seated")}
                  >
                    {r.status === "pending" ? "Confirm" : "Seat guests"}
                  </button>
                  <button disabled={busy} className="danger" onClick={() => open("cancel", undefined, r)}>
                    Cancel
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <dialog
        ref={modal}
        className="owner-dialog"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) setDialog(null);
        }}
        aria-labelledby="table-dialog-title"
      >
        {dialog && (
          <form key={dialog} onSubmit={save} className="grid gap-5">
            <div className="flex items-center justify-between gap-2">
              <h2 id="table-dialog-title" className="text-xl font-extrabold">
                {title}
              </h2>
              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={() => setDialog(null)}
                className="grid size-11 place-items-center rounded-full bg-green-50"
              >
                <X size={18} />
              </button>
            </div>
            {dialog === "table" && (
              <>
                <label>
                  Table name
                  <input
                    name="number"
                    required
                    maxLength={60}
                    defaultValue={table?.number}
                    placeholder="e.g. T-01"
                  />
                </label>
                <label>
                  Dining area
                  <select name="section" defaultValue={table?.section || area || sections[0]}>
                    {sections.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Seats
                  <input
                    name="seats"
                    type="number"
                    required
                    min={1}
                    max={100}
                    defaultValue={table?.seats ?? 4}
                  />
                </label>
              </>
            )}
            {dialog === "reservation" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    Guest name
                    <input required name="guest" defaultValue={booking?.guestName} />
                  </label>
                  <label>
                    Phone
                    <input required type="tel" name="phone" defaultValue={booking?.guestPhone} />
                  </label>
                  <label>
                    Date
                    <input required type="date" name="date" defaultValue={booking?.date} />
                  </label>
                  <label>
                    Time (IST)
                    <input required type="time" name="time" defaultValue={initialTime} />
                  </label>
                  <label>
                    Guests
                    <input
                      name="party"
                      type="number"
                      min={1}
                      max={100}
                      required
                      defaultValue={booking?.partySize ?? 2}
                    />
                  </label>
                  <label>
                    Dining area
                    <select name="section" defaultValue={booking?.seatingPreference}>
                      {["Any", ...sections].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Special requests
                  <textarea name="notes" defaultValue={booking?.specialRequests} />
                </label>
                <p className="text-xs text-slate-600">An available table is assigned for two hours.</p>
              </>
            )}
            {dialog === "delete" && (
              <p>
                Delete <strong>{table?.number}</strong> from {table?.section}? This cannot be undone.
              </p>
            )}
            {dialog === "cancel" && (
              <p>
                Cancel {booking?.guestName}’s reservation on {booking?.date} at {booking?.timeSlot}?
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                className="min-h-11 px-3 font-bold"
                disabled={busy}
                onClick={() => setDialog(null)}
              >
                Go back
              </button>
              <button
                className={"owner-primary " + (dialog === "delete" || dialog === "cancel" ? "danger" : "")}
                disabled={busy}
              >
                {busy
                  ? "Saving…"
                  : dialog === "table"
                    ? "Save table"
                    : dialog === "reservation"
                      ? "Save reservation"
                      : title}
              </button>
            </div>
          </form>
        )}
      </dialog>
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="font-bold">Receipt printers</h2>
        <p className="mt-2 text-sm text-slate-600">
          Receipts use your browser’s print dialog. Choose your installed printer and paper size. Direct
          kitchen printer and cash drawer connections have not been configured.
        </p>
      </section>

      {/* Single Table Tent Preview Modal */}
      <Modal
        open={!!previewTable}
        onClose={() => setPreviewTable(null)}
        title={previewTable ? `Table ${previewTable.number} — Scannable QR Tent` : "Table QR"}
      >
        {previewTable && (
          <div className="space-y-4 text-center">
            <div className="p-5 rounded-3xl bg-gradient-to-br from-[#ECF9DE] via-[#F9FDF5] to-[#E4F5E8] border-2 border-[#CBE7BE] space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-white text-[#1E873C] text-[10px] font-extrabold uppercase tracking-wider">
                Scan to Order
              </span>
              <div>
                <p className="text-lg font-extrabold text-[#16212E]">{brandName}</p>
                <p className="text-xs text-[#5A6B62]">{outletName}</p>
              </div>
              <div className="inline-block p-3.5 bg-white rounded-2xl border-2 border-[#2E9240] shadow-soft">
                <QrCodeSvg value={getTableUrl(previewTable)} size={196} className="max-w-full h-auto" />
              </div>
              <div>
                <span className="inline-block px-5 py-1.5 rounded-full bg-[#2E9240] text-white text-sm font-extrabold">
                  TABLE {previewTable.number}
                </span>
                <p className="text-xs text-[#5A6B62] mt-1.5">
                  {previewTable.section} · {previewTable.seats} Seats
                </p>
              </div>
            </div>

            {warning}
            <p className="text-[11px] font-mono text-[#64748B] bg-[#F7FCF4] px-3 py-2 rounded-xl border border-[#E4F0DF] break-all">
              {getTableUrl(previewTable)}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => downloadTableQrPng(card(previewTable))}
                className="py-2.5 px-4 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-brand"
              >
                <Download className="w-3.5 h-3.5" /> Download PNG
              </button>
              <Link
                href={`/table/${previewTable.id}`}
                target="_blank"
                className="py-2.5 px-4 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Test Table Menu
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* Print / Save All Table QRs Sheet Modal */}
      <Modal
        open={printAllOpen}
        onClose={() => setPrintAllOpen(false)}
        title={`Printable Table QR Sheet (${tables.length} Tables)`}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          {warning}
          <div className="grid gap-2 sm:grid-cols-3">
            {layouts.map((l, i) => (
              <button
                key={l.label}
                aria-pressed={size === i}
                onClick={() => setSize(i)}
                className="rounded-2xl border p-3 text-left text-sm aria-pressed:border-green-700 aria-pressed:bg-green-50"
              >
                <strong>
                  {l.label} · {l.cols * l.rows} per A4
                </strong>
                <br />
                {l.w} × {l.h} mm
              </button>
            ))}
          </div>
          <p className="text-sm">Print at actual size (100%) on A4. Cut along the dashed lines.</p>
          <div className="flex flex-wrap gap-3">
            <button disabled={working} className="owner-primary" onClick={() => exportSheet(false)}>
              <Download size={16} />
              {working ? "Preparing…" : "Download PDF"}
            </button>
            <button disabled={working} className="owner-primary" onClick={() => exportSheet(true)}>
              <Printer size={16} />
              Open to print
            </button>
          </div>
          {pdfError && <p role="alert">{pdfError}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto pr-1">
            {tables.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl border-2 border-[#CBE7BE] bg-white text-center space-y-2.5 break-inside-avoid"
              >
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                  {brandName}
                </p>
                <div className="inline-block max-w-full p-2 bg-white rounded-xl border border-[#2E9240]">
                  <QrCodeSvg value={getTableUrl(t)} size={128} className="max-w-full h-auto" />
                </div>
                <div>
                  <span className="inline-block px-3.5 py-1 rounded-full bg-[#2E9240] text-white text-xs font-extrabold">
                    TABLE {t.number}
                  </span>
                  <p className="text-[10px] text-[#64748B] mt-1">{t.section} · Scan to Order</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
