"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Printer,
  CheckCircle2,
  QrCode,
  Download,
  ExternalLink,
  Copy,
  Check,
  Globe,
  Plus,
  Sparkles,
  CalendarCheck,
  Users,
  Clock,
  Phone,
  XCircle,
  Armchair,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import { downloadTableQrPng } from "@/lib/qrCode";
import { DiningTable } from "@/types/pos";

export default function OwnerTablesPage() {
  const { currentBrandOutlet, tables, addTable, reservations, updateReservationStatus } = usePos();
  const outletReservations = reservations.filter(
    (r) =>
      !currentBrandOutlet ||
      r.outletId === currentBrandOutlet.id ||
      r.outletSlug === currentBrandOutlet.slug
  );
  const pendingResCount = outletReservations.filter((r) => r.status === "pending").length;
  const [newTable, setNewTable] = useState({
    number: "",
    section: "Main Hall" as "Main Hall" | "AC Lounge" | "Rooftop Patio",
    seats: 4,
  });
  const [baseUrl, setBaseUrl] = useState("https://dinepulse.in");
  const [previewTable, setPreviewTable] = useState<DiningTable | null>(null);
  const [printAllOpen, setPrintAllOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const brandName = currentBrandOutlet?.brandName || "Spice Route Kitchen";
  const outletName = currentBrandOutlet?.outletName || "Koramangala Flagship";
  const cleanBase = baseUrl.replace(/\/+$/, "");

  const getTableUrl = (table: DiningTable) => `${cleanBase}/table/${table.id}`;

  const handleCopy = (table: DiningTable) => {
    navigator.clipboard?.writeText(getTableUrl(table)).catch(() => {});
    setCopiedId(table.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownloadPng = (table: DiningTable) => {
    downloadTableQrPng({
      url: getTableUrl(table),
      brandName,
      outletName,
      tableNumber: table.number,
      section: table.section,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tables, QR Codes & Printers"
        description="Manage dining tables, generate & download scannable Table QR tent cards, and configure ESC/POS station printers."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPrintAllOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save All Table QRs</span>
            </button>
          </div>
        }
      />

      {/* QR Scan Domain & Instructions Strip */}
      <div className="bg-gradient-to-r from-[#ECF9DE] via-[#F7FDF1] to-[#E6F5EC] rounded-3xl border border-[#DCEFD3] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E873C]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Scannable Table QR Ordering Active ({tables.length} Tables Ready)</span>
          </div>
          <p className="text-xs text-[#546B5D]">
            Guests point their phone camera at any table QR to browse the live menu, order straight to Kitchen KDS, call a waiter, or pay via UPI — no app download required.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-2xl border border-[#D4EBC8] shrink-0">
          <Globe className="w-4 h-4 text-[#2E9240] shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6D8276]">
              QR Base URL
            </span>
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className="text-xs font-mono font-bold text-[#16212E] focus:outline-none w-52 sm:w-64"
              placeholder="https://yourdomain.com"
            />
          </div>
        </div>
      </div>

      {/* Online Table Reservations Synced from Brand Website */}
      <div className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#2E9240]" />
              <span>Online Table Reservations ({outletReservations.length})</span>
              {pendingResCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                  {pendingResCount} Pending
                </span>
              )}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Live bookings submitted from your restaurant website (<code className="text-[11px]">/r/{currentBrandOutlet?.slug || "spice-route"}#reserve</code>) sync here instantly.
            </p>
          </div>
          {currentBrandOutlet?.slug && (
            <Link
              href={`/r/${currentBrandOutlet.slug}#reserve`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Test Booking Form
            </Link>
          )}
        </div>

        {outletReservations.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#F8FCF5] border border-dashed border-[#D4EBC8] text-center text-xs text-[#546B5D]">
            No online table reservations yet for <strong>{brandName}</strong>. Bookings placed on your website will appear here in real time.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {outletReservations.map((res) => {
              const statusBadge =
                res.status === "confirmed"
                  ? "bg-[#E7F9EC] text-[#1E873C]"
                  : res.status === "seated"
                    ? "bg-[#EFEAFF] text-[#5B3EE8]"
                    : res.status === "cancelled"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-100 text-amber-800";

              return (
                <div
                  key={res.id}
                  className="p-4 rounded-2xl border border-[#E4F0DF] bg-[#FAFDFA] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#16212E]">{res.guestName}</p>
                        <p className="text-xs text-[#546B5D] inline-flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" /> {res.guestPhone}
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${statusBadge}`}>
                        {res.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#334155]">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E4F0DF]">
                        <Users className="w-3 h-3 text-[#2E9240]" /> {res.partySize} Guests
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E4F0DF]">
                        <Clock className="w-3 h-3 text-[#2E9240]" /> {res.date} · {res.timeSlot}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#EFF8E2] text-[#1E873C]">
                        {res.seatingPreference}
                      </span>
                    </div>

                    {res.specialRequests && (
                      <p className="text-[11px] text-[#64748B] bg-white px-3 py-2 rounded-xl border border-[#EDF4EA]">
                        &ldquo;{res.specialRequests}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#EDF4EA]">
                    <span className="text-[10px] text-[#64748B]">{res.createdAt}</span>
                    <div className="flex items-center gap-1.5">
                      {res.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "confirmed")}
                          className="px-3 py-1.5 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-[11px] font-extrabold transition"
                        >
                          Confirm
                        </button>
                      )}
                      {(res.status === "pending" || res.status === "confirmed") && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "seated")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EFEAFF] hover:bg-[#E1D8FF] text-[#5B3EE8] text-[11px] font-extrabold transition"
                        >
                          <Armchair className="w-3 h-3" /> Seat
                        </button>
                      )}
                      {res.status !== "cancelled" && res.status !== "seated" && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "cancelled")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-extrabold transition"
                        >
                          <XCircle className="w-3 h-3" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Floor + Table QR Cards */}
      <div className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#2E9240]" />
              <span>Dining Floor &amp; Table QR Codes ({tables.length} Tables)</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Download individual high-res Table Tent PNGs or open any table menu to test ordering.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTable.number.trim()) return;
              addTable(newTable);
              setNewTable({ number: "", section: "Main Hall", seats: 4 });
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              placeholder="e.g. T-11"
              value={newTable.number}
              onChange={(e) => setNewTable({ ...newTable, number: e.target.value })}
              className="w-24 px-3 py-2 rounded-full border border-[#DCEAD5] bg-[#F7FCF4] text-xs font-bold focus:outline-none focus:border-[#43B856]"
            />
            <select
              value={newTable.section}
              onChange={(e) =>
                setNewTable({
                  ...newTable,
                  section: e.target.value as "Main Hall" | "AC Lounge" | "Rooftop Patio",
                })
              }
              className="px-3 py-2 rounded-full border border-[#DCEAD5] bg-white text-xs font-bold text-[#16212E]"
            >
              <option value="Main Hall">Main Hall</option>
              <option value="AC Lounge">AC Lounge</option>
              <option value="Rooftop Patio">Rooftop Patio</option>
            </select>
            <input
              type="number"
              min={1}
              max={20}
              value={newTable.seats}
              onChange={(e) => setNewTable({ ...newTable, seats: Number(e.target.value) || 4 })}
              className="w-16 px-2.5 py-2 rounded-full border border-[#DCEAD5] bg-[#F7FCF4] text-xs font-bold text-center"
              title="Seats"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold shadow-brand transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Table
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tables.map((t) => {
            const url = getTableUrl(t);
            const isCopied = copiedId === t.id;
            const statusStyle =
              t.status === "free"
                ? "bg-[#F3F8F1] text-[#4E6458]"
                : t.status === "bill_requested"
                  ? "bg-[#FFF4D6] text-[#92400E]"
                  : "bg-[#EFEAFF] text-[#5B3EE8]";

            return (
              <div
                key={t.id}
                className="p-4 rounded-3xl border border-[#E4F0DF] bg-[#FAFDFA] hover:bg-white hover:shadow-elevated transition flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-lg font-extrabold text-[#16212E]">{t.number}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${statusStyle}`}>
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {t.section} · {t.seats} Seats
                    </p>
                  </div>

                  {/* Clickable Live Scannable Mini QR */}
                  <button
                    type="button"
                    onClick={() => setPreviewTable(t)}
                    title="Click to enlarge QR code"
                    className="p-1.5 rounded-2xl bg-white border border-[#D4EBC8] hover:border-[#2E9240] shadow-xs transition shrink-0"
                  >
                    <QrCodeSvg value={url} size={64} />
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#EDF4EA]">
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(t)}
                    className="py-2 px-2.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Download QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTable(t)}
                    className="py-2 px-2.5 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition"
                  >
                    <QrCode className="w-3.5 h-3.5" /> View Tent
                  </button>
                  <Link
                    href={`/table/${t.id}`}
                    target="_blank"
                    className="py-1.5 px-2.5 rounded-full bg-white border border-[#DCEAD5] hover:bg-[#F0F9E8] text-[#2C4736] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition"
                  >
                    <ExternalLink className="w-3 h-3" /> Open Menu
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopy(t)}
                    className="py-1.5 px-2.5 rounded-full bg-white border border-[#DCEAD5] hover:bg-[#F0F9E8] text-[#2C4736] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition"
                  >
                    {isCopied ? <Check className="w-3 h-3 text-[#1E873C]" /> : <Copy className="w-3 h-3" />}
                    {isCopied ? "Copied!" : "Copy Link"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ESC/POS Station Printers */}
      <div className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#2E9240]" /> ESC/POS Station Printers
          </h2>
          <span className="px-3 py-1 rounded-full bg-[#E7F9EC] text-[#1E873C] text-xs font-extrabold">
            4/4 Printers Online
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { name: "Billing Counter Thermal 80mm", ip: "192.168.1.50", role: "Bills + Cash Drawer" },
            { name: "Main Kitchen KOT Printer", ip: "192.168.1.51", role: "Curries & Biryani KOT" },
            { name: "Tandoor Station Printer", ip: "192.168.1.52", role: "Starters & Naan KOT" },
            { name: "Bar & Beverage Printer", ip: "192.168.1.53", role: "Cold Brew & Lassi KOT" },
          ].map((pr) => (
            <div
              key={pr.name}
              className="p-4 rounded-2xl bg-[#F7FCF4] border border-[#E4F0DF] flex flex-col justify-between gap-2"
            >
              <div>
                <p className="font-extrabold text-[#16212E]">{pr.name}</p>
                <p className="text-[#64748B] mt-0.5">LAN {pr.ip}</p>
                <p className="text-[#5A6B62] font-semibold mt-1">{pr.role}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-[#1E873C] font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Online
              </span>
            </div>
          ))}
        </div>
      </div>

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
                Scan to Order &amp; Pay
              </span>
              <div>
                <p className="text-lg font-extrabold text-[#16212E]">{brandName}</p>
                <p className="text-xs text-[#5A6B62]">{outletName}</p>
              </div>
              <div className="inline-block p-3.5 bg-white rounded-2xl border-2 border-[#2E9240] shadow-soft">
                <QrCodeSvg value={getTableUrl(previewTable)} size={196} />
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

            <p className="text-[11px] font-mono text-[#64748B] bg-[#F7FCF4] px-3 py-2 rounded-xl border border-[#E4F0DF] break-all">
              {getTableUrl(previewTable)}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDownloadPng(previewTable)}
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
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F7FCF4] p-3.5 rounded-2xl border border-[#DCEFD3]">
            <p className="text-xs text-[#546B5D]">
              Click <strong>Print / Save PDF</strong> to print all {tables.length} table tent QR cards on A4 paper or save as a PDF sheet.
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold shadow-brand"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto pr-1">
            {tables.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl border-2 border-[#CBE7BE] bg-white text-center space-y-2.5 break-inside-avoid"
              >
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                  {brandName}
                </p>
                <div className="inline-block p-2 bg-white rounded-xl border border-[#2E9240]">
                  <QrCodeSvg value={getTableUrl(t)} size={128} />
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
