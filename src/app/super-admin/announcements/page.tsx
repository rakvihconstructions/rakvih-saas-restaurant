"use client";

import React, { useState } from "react";
import { Megaphone, Plus, CheckCircle2, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ActionReview, type Review } from "@/components/admin/ActionReview";
import { supabaseRest } from "@/lib/supabase/client";
import { usePos } from "@/context/PosContext";
import { PlatformAnnouncement } from "@/types/pos";

export default function SuperAdminAnnouncementsPage() {
  const { platformAnnouncements } = usePos();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<PlatformAnnouncement["audience"]>("All Outlets");

  const [review, setReview] = useState<Review | null>(null);
  const [notice, setNotice] = useState("");
  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const draft = {
      id: crypto.randomUUID(),
      title: title.trim(),
      body: body.trim(),
      audience,
      active: true,
      created_label: new Date().toLocaleDateString("en-IN"),
    };
    setReview({
      title: "Preview announcement",
      summary: "Review the message and audience before publishing it to restaurant dashboards.",
      details: [
        ["Audience", draft.audience],
        ["Title", draft.title],
        ["Message", draft.body],
      ],
      action: "Publish announcement",
      run: async () => {
        const result = await supabaseRest<unknown[]>("platform_announcements", {
          method: "POST",
          body: draft,
        });
        if (result?.length !== 1) throw Error("Could not publish announcement.");
        setTitle("");
        setBody("");
        setNotice("Announcement published.");
        window.dispatchEvent(new Event("rk-refresh"));
      },
    });
  };
  function reviewRemoval(a: PlatformAnnouncement) {
    setReview({
      title: "Remove announcement",
      summary: "The announcement will be removed from restaurant dashboards.",
      details: [
        ["Title", a.title],
        ["Audience", a.audience],
      ],
      action: "Remove announcement",
      danger: true,
      run: async () => {
        const result = await supabaseRest<unknown[]>("platform_announcements", {
          method: "PATCH",
          query: "id=eq." + encodeURIComponent(a.id),
          body: { active: false },
        });
        if (result?.length !== 1) throw Error("Could not remove announcement.");
        setNotice("Announcement removed.");
        window.dispatchEvent(new Event("rk-refresh"));
      },
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Announcements"
        description="Broadcast release notes, GST compliance notices, or maintenance banners to restaurant owner dashboards."
      />

      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      <ActionReview review={review} close={() => setReview(null)} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handlePublish}
          className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-extrabold text-ink-950 flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-600" /> Publish New Broadcast
          </h2>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Announcement Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New Swiggy Menu Auto-Sync Update"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Target Audience</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as PlatformAnnouncement["audience"])}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-white"
            >
              <option>All Outlets</option>
              <option>Growth Suite &amp; Enterprise</option>
              <option>Enterprise Only</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Message</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a clear update for restaurant owners and store managers..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-brand"
          >
            Preview announcement
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {platformAnnouncements
            .filter((a) => a.active)
            .map((a) => (
              <div
                key={a.id}
                className="bg-white rounded-2xl border border-gray-200/80 shadow-soft p-5 flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-extrabold">
                      <Megaphone className="w-3 h-3" /> {a.audience}
                    </span>
                    <span className="text-xs text-gray-400">{a.createdAt}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-ink-950">{a.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{a.body}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Published
                  </span>
                </div>
                <button
                  onClick={() => reviewRemoval(a)}
                  className="p-2 rounded-lg text-gray-400 hover:text-amber-700 hover:bg-amber-50 transition shrink-0"
                  aria-label={`Remove ${a.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
