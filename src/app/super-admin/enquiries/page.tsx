"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Mail,
  Phone,
  MessageCircle,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Inbox,
  Save,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface ContactEnquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: "New" | "Contacted" | "Resolved";
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_BADGE: Record<ContactEnquiry["status"], string> = {
  New: "bg-amber-100 text-amber-800 border-amber-200",
  Contacted: "bg-sky-100 text-sky-800 border-sky-200",
  Resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

function normalizeWhatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SuperAdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ContactEnquiry["status"]>("all");
  const [selectedId, setSelectedId] = useState<string>("");
  const [notesDraft, setNotesDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/enquiries", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load enquiries.");
        return;
      }
      const list: ContactEnquiry[] = json.enquiries || [];
      setEnquiries(list);
      setSelectedId((prev) => (prev && list.some((e) => e.id === prev) ? prev : list[0]?.id || ""));
    } catch {
      setError("Network error while loading contact enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return [item.name, item.phone, item.email, item.subject, item.message]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [enquiries, search, statusFilter]);

  const selected = filtered.find((e) => e.id === selectedId) || filtered[0] || null;

  useEffect(() => {
    setNotesDraft(selected?.adminNotes || "");
    setFeedback("");
  }, [selected?.id, selected?.adminNotes]);

  const counts = useMemo(
    () => ({
      total: enquiries.length,
      newCount: enquiries.filter((e) => e.status === "New").length,
      contacted: enquiries.filter((e) => e.status === "Contacted").length,
      resolved: enquiries.filter((e) => e.status === "Resolved").length,
    }),
    [enquiries],
  );

  const updateEnquiry = async (
    id: string,
    patch: { status?: ContactEnquiry["status"]; adminNotes?: string },
    successMsg: string,
  ) => {
    if (saving) return;
    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Could not update enquiry.");
        return;
      }
      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: patch.status ?? item.status,
                adminNotes: patch.adminNotes ?? item.adminNotes,
                updatedAt: json.enquiry?.updated_at || new Date().toISOString(),
              }
            : item,
        ),
      );
      setFeedback(successMsg);
      window.dispatchEvent(new Event("rk-enquiries-updated"));
    } catch {
      setFeedback("Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contact Enquiries"
        description="View and follow up on general enquiries submitted from the Contact page."
        action={
          <button
            type="button"
            onClick={() => void loadEnquiries()}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-ink-900 shadow-sm transition hover:bg-gray-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        }
      />

      {/* Quick KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Enquiries", value: counts.total, icon: Inbox, tone: "text-brand-700 bg-brand-50" },
          { label: "New", value: counts.newCount, icon: Clock, tone: "text-amber-700 bg-amber-50" },
          { label: "Contacted", value: counts.contacted, icon: MessageCircle, tone: "text-sky-700 bg-sky-50" },
          { label: "Resolved", value: counts.resolved, icon: CheckCircle2, tone: "text-emerald-700 bg-emerald-50" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-gray-200/80 bg-white p-4 shadow-soft"
          >
            <div>
              <p className="text-xs font-semibold text-gray-500">{label}</p>
              <p className="mt-1 text-2xl font-extrabold text-ink-950 tabular-nums">{value}</p>
            </div>
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {feedback && (
        <p role="status" className="text-sm font-semibold text-brand-700">
          {feedback}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-3 lg:col-span-5">
          <div className="grid gap-2 rounded-2xl border border-gray-200/80 bg-white p-3 shadow-soft">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                aria-label="Search contact enquiries"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, email, or message..."
                className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-600"
              />
            </div>
            <select
              aria-label="Filter enquiry status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | ContactEnquiry["status"])}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold outline-none focus:border-brand-600"
            >
              <option value="all">All statuses</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-gray-200/80 bg-white p-6 text-center text-sm text-gray-500">
              Loading enquiries...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-gray-200/80 bg-white p-6 text-center text-sm text-gray-500">
              No contact enquiries found.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-0.5">
              {filtered.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-200 shadow-soft"
                        : "border-gray-200/80 bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-extrabold text-ink-950">{item.name}</span>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${STATUS_BADGE[item.status]}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-brand-700">{item.subject}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-gray-600">{item.message}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-gray-400">
                      <span>{item.phone}</span>
                      <span>{formatDateTime(item.createdAt)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="min-w-0 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-soft lg:col-span-7">
          {selected ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-700">
                    {selected.subject}
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold text-ink-950">{selected.name}</h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Submitted on {formatDateTime(selected.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-gray-500" htmlFor="enquiry-status-select">
                    Status
                  </label>
                  <select
                    id="enquiry-status-select"
                    disabled={saving}
                    value={selected.status}
                    onChange={(e) =>
                      void updateEnquiry(
                        selected.id,
                        { status: e.target.value as ContactEnquiry["status"] },
                        "Enquiry status updated.",
                      )
                    }
                    className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-ink-900 outline-none focus:border-brand-600"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>

              {/* Contact Actions */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Phone / WhatsApp
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink-950">{selected.phone}</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <a
                      href={`https://wa.me/${normalizeWhatsappNumber(selected.phone)}?text=${encodeURIComponent(
                        `Hi ${selected.name}, thank you for reaching out to Rakvih Software regarding "${selected.subject}".`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    <a
                      href={`tel:${selected.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-gray-50"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </a>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Email</p>
                  <p className="mt-1 break-all text-sm font-bold text-ink-950">{selected.email}</p>
                  <div className="mt-2.5">
                    <a
                      href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject} - Rakvih Software`)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-gray-50"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply via Email
                    </a>
                  </div>
                </div>
              </div>

              {/* Message */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Message</p>
                <div className="mt-2 whitespace-pre-wrap break-words rounded-2xl border border-gray-200/80 bg-[#F9FCF6] p-4 text-sm leading-relaxed text-ink-900">
                  {selected.message}
                </div>
              </div>

              {/* Internal Notes */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void updateEnquiry(selected.id, { adminNotes: notesDraft }, "Internal notes saved.");
                }}
                className="space-y-2 border-t border-gray-100 pt-4"
              >
                <label
                  htmlFor="enquiry-admin-notes"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-500"
                >
                  Internal Follow-up Notes
                </label>
                <textarea
                  id="enquiry-admin-notes"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Add call summary, follow-up date, or internal notes..."
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-brand-600"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving..." : "Save Notes"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex min-h-[320px] items-center justify-center text-sm text-gray-500">
              Select an enquiry from the left to view full details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
