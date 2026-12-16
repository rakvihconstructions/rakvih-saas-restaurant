"use client";

import React, { useState } from "react";
import { BrandReview } from "./BrandReview";
import { Send } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { SupportTicket } from "@/types/pos";
import { supabaseRest } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminTicketsPage() {
  const { tickets, authProfile, brandOutlets } = usePos();
  const [selectedId, setSelectedId] = useState(tickets[0]?.id || "");
  const [replyText, setReplyText] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [status, setStatus] = useState("all");
  const [brandingOnly,setBrandingOnly]=useState(false);
  const [search, setSearch] = useState("");
  const results = tickets.filter(
    (t) =>
      (!brandingOnly || t.category.startsWith("Website ")) &&
      (status === "all" || t.status === status) &&
      [t.subject, t.outletName, t.id].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selected = results.find((t) => t.id === selectedId) || results[0];

  React.useEffect(()=>{setReplyText("");},[selected?.id]);
  const outlet = brandOutlets.find((b) => b.id === selected?.outletId);
  const branding =
    selected && ["Website logo", "Website theme", "Website theme and logo"].includes(selected.category);
  async function saveTicket(
    ticket: SupportTicket,
    patch: Record<string, unknown>,
    expected: Record<string, string>,
    success: string,
  ) {
    if (saving) return;
    setSaving(true);
    setFeedback("");
    try {
      const result = await supabaseRest<unknown[]>("support_tickets", {
        method: "PATCH",
        query: new URLSearchParams({ id: "eq." + ticket.id, ...expected }).toString(),
        body: patch,
      });
      if (result?.length !== 1) throw Error();
      if ("messages" in patch) setReplyText("");
      setFeedback(success);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setFeedback("The ticket could not be saved. Refresh and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Ticket Queue"
        description="Respond to restaurant partner hardware, billing, and website branding requests."
      />

      {feedback && (
        <p role="status" className="text-sm font-semibold text-gray-700">
          {feedback}
        </p>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="grid gap-2 rounded-xl border bg-white p-3">
            <input
              aria-label="Search support tickets"
              placeholder="Search by ticket or restaurant"
              className="rounded-lg border p-2 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter ticket status"
              className="rounded-lg border p-2 text-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option>Open</option>
              <option>In Progress</option>
              <option>Resolved</option>
            </select>
            <label className="flex min-h-11 items-center gap-2 text-sm font-bold text-green-900">
              <input type="checkbox" checked={brandingOnly} onChange={e=>setBrandingOnly(e.target.checked)}/> Theme &amp; logo requests only
            </label>
          </div>
          {!results.length && (
            <p className="rounded-xl border bg-white p-4 text-sm">No tickets match these filters.</p>
          )}
          {results.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setSelectedId(t.id);
                setReplyText("");
              }}
              className={`w-full text-left p-4 rounded-2xl border transition ${
                selected?.id === t.id
                  ? "bg-white border-brand-500 ring-1 ring-brand-200 shadow-soft"
                  : "bg-white border-gray-200/80 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-extrabold text-brand-600">{t.id}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    t.status === "Resolved"
                      ? "bg-emerald-100 text-emerald-700"
                      : t.status === "In Progress"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {t.status}
                </span>
              </div>
              <p className="text-sm font-extrabold text-ink-950">{t.subject}</p>
              <p className="text-xs text-gray-500 mt-1">
                {t.outletName} · {t.category} · {t.priority}
              </p>
            </button>
          ))}
        </div>

        <div className="min-w-0 lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 flex flex-col justify-between min-h-[440px]">
          {selected ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
                  <div>
                    <p className="text-xs font-bold text-gray-400">
                      {selected.id} · {selected.outletName}
                    </p>
                    <h2 className="text-lg font-extrabold text-ink-950">{selected.subject}</h2>
                  </div>
                  <select
                    aria-label="Update ticket status"
                    disabled={saving || (branding && selected.status === "Resolved")}
                    value={selected.status}
                    onChange={(e) =>
                      void saveTicket(
                        selected,
                        { status: e.target.value },
                        { status: "eq." + selected.status },
                        "Ticket status updated.",
                      )
                    }
                    className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                <div className="py-4 space-y-3 max-h-[300px] overflow-y-auto">
                  {selected.messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl text-sm ${
                        m.sender.includes("DinePulse")
                          ? "bg-brand-50 border border-brand-100 ml-6"
                          : "bg-gray-50 border border-gray-200/70 mr-6"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-500 mb-1">
                        <span>{m.sender}</span>
                        <span>{m.time}</span>
                      </div>
                      <p className="break-words whitespace-pre-wrap text-ink-900">{m.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {branding && outlet && selected.status !== "Resolved" && (
                <BrandReview
                  key={selected.id}
                  ticket={selected}
                  outlet={outlet}
                  done={() => {
                    setFeedback("Website updated and request resolved.");
                    window.dispatchEvent(new Event("rk-refresh"));
                  }}
                />
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!replyText.trim()) return;
                  void saveTicket(
                    selected,
                    {
                      messages: [
                        ...selected.messages,
                        {
                          sender: authProfile?.fullName || "Rakvih Support",
                          text: replyText.trim(),
                          time: new Date().toLocaleString("en-IN"),
                        },
                      ],
                    },
                    { messages: "eq." + JSON.stringify(selected.messages) },
                    "Reply sent.",
                  );
                }}
                className="pt-3 border-t border-gray-100 flex gap-2"
              >
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                />
                <button
                  type="submit"
                  disabled={saving || !replyText.trim()}
                  className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Reply
                </button>
              </form>
            </>
          ) : (
            <p className="text-sm text-gray-500">Select a ticket to view details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
