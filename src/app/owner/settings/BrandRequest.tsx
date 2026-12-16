"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MessageSquare, Send } from "lucide-react";
import { supabaseQueries } from "@/lib/supabase/queries";
import type { BrandOutlet, SupportTicket } from "@/types/pos";

export function BrandRequest({ outlet }: { outlet: BrandOutlet }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const text = String(values.get("message")).trim();
    if (!text || busy) return;
    setBusy(true);
    setError("");
    const time = new Date().toLocaleString("en-IN");
    const category = values.get("category") as SupportTicket["category"];
    try {
      const rows = await supabaseQueries.createSupportTicket(
        {
          id: "BR-" + crypto.randomUUID().slice(0, 12),
          outletId: outlet.id,
          outletName: outlet.outletName,
          subject: category + " change",
          category,
          priority: "Medium",
          status: "Open",
          createdAt: time,
          messages: [{ sender: outlet.outletName, time, text }],
        },
        outlet.id,
      );
      if (!Array.isArray(rows) || rows.length !== 1) throw Error();
      setNotice("Request sent. Follow its progress in Support.");
      setOpen(false);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Request not sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="website-branding" className="rounded-3xl border border-green-900/10 bg-white shadow-sm">
      <div className="owner-banner flex flex-wrap items-center justify-between gap-5">
        <div>
          <p>Website branding</p>
          <h2>Theme &amp; logo requests</h2>
          <div className="mt-2 text-sm text-green-100">
            Send a message to Rakvih Support. The SaaS team applies changes for this outlet.
          </div>
        </div>
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#bcf59b] px-5 text-sm font-bold text-green-950"
          disabled={busy}
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            setNotice("");
            setError("");
          }}
        >
          <MessageSquare size={17} />
          {open ? "Cancel" : "Request a change"}
        </button>
      </div>
      {open && (
        <form onSubmit={send} className="space-y-4 p-5 sm:p-7">
          <label>
            Change requested
            <select required name="category">
              <option>Website theme</option>
              <option>Website logo</option>
              <option>Website theme and logo</option>
            </select>
          </label>
          <label>
            Message to the SaaS team
            <textarea
              required
              name="message"
              rows={4}
              maxLength={2000}
              placeholder="Describe the change. For a new logo, include a link to the image."
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="owner-primary">
            <Send size={16} />
            {busy ? "Sending…" : "Send request"}
          </button>
        </form>
      )}
      {notice && (
        <p role="status" className="p-5 text-sm font-bold text-green-800">
          <Link href="/owner/support" className="underline">
            {notice}
          </Link>
        </p>
      )}
    </section>
  );
}
