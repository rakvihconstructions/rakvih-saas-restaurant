"use client";

import Link from "next/link";
import React, { useState } from "react";
import {
  Search,
  BookOpen,
  PlayCircle,
  MessageSquarePlus,
  CheckCircle2,
  Clock,
  Send,
  X,
  Printer,
  Receipt,
  WifiOff,
  Layers,
} from "lucide-react";
import { supabaseQueries } from "@/lib/supabase/queries";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { usePos } from "@/context/PosContext";
import {hasModuleAccess} from "@/lib/planFeatures";
import { SupportTicket } from "@/types/pos";

const KB_ARTICLES = [
  {
    id: "kb-1",
    category: "Billing & POS",
    icon: Receipt,
    title:"Update invoice details",
    summary:"Change the outlet’s GSTIN and FSSAI details.",
    steps:["Open Settings → Domain & GST.","Check the invoice details for your outlet.","Select Save Outlet Settings."],
  },
  {
    id:"kb-2",category:"Printer & Hardware",icon:Printer,
    title:"Print a receipt",
    summary:"Choose an installed printer at the counter.",
    steps:["Check that the device can print a test page.","Open the receipt in POS and select Print.","Choose the printer and paper size in the print dialog."],
  },
  {
    id:"kb-3",category:"Offline Sync",icon:WifiOff,
    title:"Reconcile local counter orders",
    summary:"Bring completed sales back into your restaurant records.",
    steps:["Open Operations → Local Counter.","Export completed sales from the counter and import them in Operations.","Check the receipt report before marking orders as synced."],
  },
  {
    id:"kb-4",category:"Inventory",icon:Layers,
    title:"Connect ingredients to a dish",
    summary:"Set the amount of each ingredient used for one portion.",
    steps:["Add ingredients in Inventory & Wastage.","Open Operations → Recipes.","Choose a dish and ingredient. Enter the quantity in the stock unit and save."],
  },
];

import { SoftwareVisual, SoftwareVisualVariant } from "@/components/marketing/SoftwareVisuals";

const VIDEO_GUIDES: {
  id: string;
  title: string;
  visual: SoftwareVisualVariant;
}[] = [
  {
    id: "v1",
    title: "3-Click GST Billing & Split Bills in POS",
    visual: "pos-billing",
  },
  {
    id: "v2",
    title: "Kitchen Display System (KDS) & Token TV Setup",
    visual: "cloud-kds",
  },
  {
    id: "v3",
    title: "Kitchen Preparation and Pickup Tokens",
    visual: "offline-sync",
  },
];

export default function SupportCenterPage() {
  const { tickets, currentBrandOutlet: outlet } = usePos();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [activeArticle, setActiveArticle] = useState<(typeof KB_ARTICLES)[0] | null>(null);
  const [activeVideo, setActiveVideo] = useState<(typeof VIDEO_GUIDES)[0] | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(tickets[0]?.id || "");
  const [replyText, setReplyText] = useState("");
  const [ticketCreatedMsg, setTicketCreatedMsg] = useState("");

  const [newTicket, setNewTicket] = useState({
    subject: "",
    category: "Billing & POS" as SupportTicket["category"],
    priority: "Medium" as SupportTicket["priority"],
    message: "",
  });

  const filteredKb = KB_ARTICLES.filter(
    (a) =>
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.category.toLowerCase().includes(query.toLowerCase()) ||
      a.summary.toLowerCase().includes(query.toLowerCase()),
  );

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0];

  async function handleRaiseTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!outlet || busy || !newTicket.message.trim() || !newTicket.subject.trim()) return;
    setBusy(true);
    setError("");
    setTicketCreatedMsg("");
    try {
      const time = new Date().toLocaleString("en-IN");
      const id = "TKT-" + crypto.randomUUID().slice(0, 12);
      const rows = await supabaseQueries.createSupportTicket(
        {
          id,
          outletId: outlet.id,
          outletName: outlet.outletName,
          subject: newTicket.subject.trim(),
          category: newTicket.category,
          priority: newTicket.priority,
          status: "Open",
          createdAt: time,
          messages: [{ sender: outlet.outletName, text: newTicket.message.trim(), time }],
        },
        outlet.id,
      );
      if (!Array.isArray(rows) || rows.length !== 1) throw Error();
      setSelectedTicketId(id);
      setNewTicket({ ...newTicket, subject: "", message: "" });
      setTicketCreatedMsg("Message sent to Rakvih Support.");
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Your ticket wasn’t sent. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function reply(e: React.FormEvent) {
    e.preventDefault();
    if (!outlet || !selectedTicket || !replyText.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const messages = [
        ...selectedTicket.messages,
        { sender: outlet.outletName, text: replyText.trim(), time: new Date().toLocaleString("en-IN") },
      ];
      const { data, error } = await getSupabaseBrowserClient()
        .from("support_tickets")
        .update({ messages })
        .eq("id", selectedTicket.id)
        .eq("outlet_id", outlet.id)
        .eq("messages", JSON.stringify(selectedTicket.messages))
        .select("id");
      if (error || data?.length !== 1) throw Error();
      setReplyText("");
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Reply not saved. Refresh the conversation and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <div className="owner-banner">
        <p>Rakvih Support</p>
        <h1>How can we help?</h1>
        {hasModuleAccess(outlet,"storefront")&&<Link href="/owner/settings#website-branding" className="mt-4 inline-block text-sm font-bold text-green-100 underline">Request a theme or logo change in Settings</Link>}
      </div>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {/* Raise Ticket + Live Ticket Status */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Raise New Ticket */}
        <div className="min-w-0 lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-extrabold text-ink-950">Raise a Support Ticket</h2>
          </div>

          {ticketCreatedMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{ticketCreatedMsg}</span>
            </div>
          )}

          <form onSubmit={handleRaiseTicket} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Outlet</label>
              <input
                readOnly
                value={outlet?.outletName || ""}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Subject *</label>
              <input
                required
                value={newTicket.subject}
                onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                placeholder="e.g. KOT printer not cutting paper"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Category</label>
                <select
                  value={newTicket.category}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, category: e.target.value as SupportTicket["category"] })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold bg-white"
                >
                  <option>Billing &amp; POS</option>
                  <option>Printer &amp; Hardware</option>
                  <option>Inventory</option>
                  <option>Account &amp; Plan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Priority</label>
                <select
                  value={newTicket.priority}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, priority: e.target.value as SupportTicket["priority"] })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold bg-white"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Issue Details *</label>
              <textarea
                required
                rows={3}
                value={newTicket.message}
                onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })}
                placeholder="Describe what happened..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-brand"
            >
              Submit Support Ticket
            </button>
          </form>
        </div>

        {/* Ticket Status Tracker */}
        <div className="min-w-0 lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-ink-950">Your Support Tickets</h2>
              <span className="text-xs font-semibold text-gray-500">{tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}</span>
            </div>

            <div className="flex flex-wrap gap-2 pb-1">
              {tickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedTicketId(t.id);
                    setReplyText("");
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold border break-words max-w-full transition ${
                    selectedTicket?.id === t.id
                      ? "bg-brand-600 text-white border-brand-600 shadow-brand"
                      : "bg-[#F2FAE6] text-[#247634] border-[#DCEAD0]"
                  }`}
                >
                  {t.subject} · {t.status}
                </button>
              ))}
            </div>

            {selectedTicket && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-ink-950">{selectedTicket.subject}</p>
                    <p className="text-xs text-gray-500">
                      {selectedTicket.outletName} · {selectedTicket.category}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                    <Clock className="w-3.5 h-3.5" /> {selectedTicket.status}
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
                  {selectedTicket.messages.map((m, i) => (
                    <div key={i} className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs">
                      <div className="flex justify-between font-bold text-gray-500 mb-1">
                        <span>{m.sender}</span>
                        <span>{m.time}</span>
                      </div>
                      <p className="break-words whitespace-pre-wrap text-ink-900 text-sm">{m.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {selectedTicket && selectedTicket.status !== "Resolved" && (
            <form onSubmit={reply} className="flex gap-2 pt-3 border-t border-gray-100">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Add a follow-up message..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-brand"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          )}
        </div>
      </section>
      <details className="rounded-3xl border bg-white p-5">
        <summary className="cursor-pointer font-bold">Help articles &amp; previews</summary>
        {/* Search Hero */}
        <div
          className="py-10 sm:py-14 px-4 border-b border-[#E2EFD6]"
          style={{
            background: "linear-gradient(135deg, #F3FBE7 0%, #FBFEF7 48%, #EEF8ED 100%)",
          }}
        >
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="inline-flex px-3.5 py-1.5 rounded-full bg-[#E8F6D5] text-[#227D34] text-xs font-extrabold">
              Rakvih help centre
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#16212E]">
              How can we help your <span className="text-[#2E9240]">restaurant</span> today?
            </h2>
            <div className="relative max-w-xl mx-auto">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search GST billing, thermal printers, kitchen screens, offline mode..."
                className="w-full pl-12 pr-4 py-3.5 rounded-full bg-white text-[#16212E] border border-[#DCEAD0] text-sm font-medium focus:outline-none focus:border-brand-500 shadow-soft"
              />
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
          {/* Knowledge Base */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-brand-600" />
              <h2 className="text-xl font-extrabold text-ink-950">Knowledge Base Guides</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredKb.map((art) => {
                const Icon = art.icon;
                return (
                  <button
                    key={art.id}
                    onClick={() => setActiveArticle(art)}
                    className="text-left bg-white p-5 rounded-2xl border border-gray-200/80 shadow-soft hover:border-brand-400 hover:shadow-elevated transition flex items-start gap-4"
                  >
                    <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
                        {art.category}
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold text-ink-950 mt-0.5">{art.title}</h3>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">{art.summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Video Guides */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-brand-600" />
              <h2 className="text-xl font-extrabold text-ink-950">Product previews</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {VIDEO_GUIDES.map((v) => (
                <div
                  key={v.id}
                  onClick={() => setActiveVideo(v)}
                  className="cursor-pointer bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-soft hover:shadow-elevated transition group"
                >
                  <div className="relative h-48 overflow-hidden bg-[#F5FBE9]">
                    <div className="pointer-events-none scale-[0.72] origin-top-left w-[139%] h-[139%]">
                      <SoftwareVisual variant={v.visual} />
                    </div>
                    <div className="absolute inset-0 bg-[#16212E]/15 flex items-center justify-center group-hover:bg-[#16212E]/5 transition">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white flex items-center justify-center shadow-brand group-hover:scale-105 transition">
                        <PlayCircle className="w-6 h-6" />
                      </div>
                    </div>

                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-extrabold text-ink-950">{v.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </details>

      {/* KB Article Modal */}
      {activeArticle && (
        <div className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-elevated space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold text-brand-600 uppercase">
                  {activeArticle.category}
                </span>
                <h3 className="text-xl font-extrabold text-ink-950 mt-0.5">{activeArticle.title}</h3>
              </div>
              <button onClick={() => setActiveArticle(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-600">{activeArticle.summary}</p>
            <ol className="space-y-2.5 list-decimal list-inside text-sm text-ink-900 bg-gray-50 p-4 rounded-2xl">
              {activeArticle.steps.map((s, idx) => (
                <li key={idx} className="leading-relaxed">
                  {s}
                </li>
              ))}
            </ol>
            <button
              onClick={() => setActiveArticle(null)}
              className="w-full py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Video Preview Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-ink-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-[#16212E] rounded-3xl max-w-xl w-full overflow-hidden shadow-elevated border border-[#DCECC9]">
            <div className="relative p-4 bg-[#F5FBE9]">
              <SoftwareVisual variant={activeVideo.visual} />
              <button
                onClick={() => setActiveVideo(null)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/95 border border-[#DCEAD0] text-[#16212E] flex items-center justify-center shadow"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-[#16212E]">{activeVideo.title}</p>
                <span className="text-xs text-slate-500">
                  Screen preview
                </span>
              </div>
              <button
                onClick={() => setActiveVideo(null)}
                className="px-5 py-2 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-xs font-extrabold shadow-brand"
              >
                Close Player
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
