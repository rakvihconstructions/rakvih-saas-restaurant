"use client";

import React, { useState } from "react";
import { Megaphone, Plus, CheckCircle2, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "All Outlets" | "Growth Suite & Enterprise" | "Enterprise Only";
  createdAt: string;
  active: boolean;
}

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    title: "GST E-Invoicing Schema v1.2 Live",
    body: "All Enterprise & Growth outlets now automatically include updated HSN codes on 80mm thermal and PDF bills.",
    audience: "All Outlets",
    createdAt: "Today, 10:00 AM",
    active: true,
  },
  {
    id: "ann-2",
    title: "Direct Storefront Custom Domain SSL Auto-Renewal",
    body: "Custom restaurant domains connected via CNAME now auto-renew SSL certificates with zero downtime.",
    audience: "Growth Suite & Enterprise",
    createdAt: "2 days ago",
    active: true,
  },
];

export default function SuperAdminAnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Announcement["audience"]>("All Outlets");

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setItems((prev) => [
      {
        id: `ann-${Date.now()}`,
        title: title.trim(),
        body: body.trim(),
        audience,
        createdAt: "Just now",
        active: true,
      },
      ...prev,
    ]);
    setTitle("");
    setBody("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Announcements"
        description="Broadcast release notes, GST compliance notices, or maintenance banners to restaurant owner dashboards."
      />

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
              onChange={(e) => setAudience(e.target.value as Announcement["audience"])}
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
            Publish Announcement
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {items.map((a) => (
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
                  <CheckCircle2 className="w-3.5 h-3.5" /> Live in Owner Consoles
                </span>
              </div>
              <button
                onClick={() => setItems((prev) => prev.filter((x) => x.id !== a.id))}
                className="p-2 rounded-lg text-gray-400 hover:text-amber-700 hover:bg-amber-50 transition shrink-0"
                aria-label="Delete announcement"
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
