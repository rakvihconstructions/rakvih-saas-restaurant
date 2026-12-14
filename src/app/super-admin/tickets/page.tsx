"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { SupportTicket } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SuperAdminTicketsPage() {
  const { tickets, replySupportTicket, updateTicketStatus } = usePos();
  const [selectedId, setSelectedId] = useState(tickets[0]?.id || "");
  const [replyText, setReplyText] = useState("");

  const selected = tickets.find((t) => t.id === selectedId) || tickets[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Ticket Queue"
        description="Respond to restaurant partner hardware, billing, and integration requests."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5">
          {tickets.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedId(t.id)}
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

        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 flex flex-col justify-between min-h-[440px]">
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
                    value={selected.status}
                    onChange={(e) =>
                      updateTicketStatus(selected.id, e.target.value as SupportTicket["status"])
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
                      <p className="text-ink-900">{m.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!replyText.trim()) return;
                  replySupportTicket(selected.id, "DinePulse Support", replyText);
                  setReplyText("");
                }}
                className="pt-3 border-t border-gray-100 flex gap-2"
              >
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                />
                <button
                  type="submit"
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
