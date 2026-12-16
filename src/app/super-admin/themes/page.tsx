"use client";

import React, { useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  ExternalLink,
  ImagePlus,
  Palette,
  Save,
  Sparkles,
  Store,
  X,
  AlertCircle,
  Clock,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { designs, RestaurantHero } from "@/components/storefront/RestaurantHero";
import { usePos } from "@/context/PosContext";
import type { BrandOutlet, SupportTicket, WebsiteTemplateId } from "@/types/pos";

const BRAND_CATEGORIES = new Set([
  "Website theme",
  "Website logo",
  "Website theme and logo",
]);

function extractRequestedTheme(ticket: SupportTicket): string | undefined {
  const joined = `${ticket.subject} ${ticket.messages.map((m) => m.text).join(" ")}`.toLowerCase();
  for (const d of designs) {
    if (joined.includes(d.id) || joined.includes(d.name.toLowerCase())) {
      return d.id;
    }
  }
  return undefined;
}

function extractRequestedLogo(ticket: SupportTicket): string | undefined {
  const full = ticket.messages.map((m) => m.text).join("\n");
  const dataMatch = full.match(/LOGO_DATA:(data:image\/[a-zA-Z0-9+.-]+;base64,[^\s]+)/);
  if (dataMatch) return dataMatch[1];
  const urlMatch = full.match(/New Logo URL:\s*(https?:\/\/[^\s]+)/i);
  if (urlMatch) return urlMatch[1];
  return undefined;
}

export default function SuperAdminThemesPage() {
  const { brandOutlets, tickets } = usePos();

  const [previewState, setPreviewState] = useState<{
    template: WebsiteTemplateId;
    name: string;
    city: string;
    logoUrl?: string;
    config?: BrandOutlet["websiteConfig"];
  } | null>(null);

  const [selectedOutletId, setSelectedOutletId] = useState<string>("");
  const activeOutlet =
    brandOutlets.find((o) => o.id === selectedOutletId) || brandOutlets[0] || null;

  const [editorTheme, setEditorTheme] = useState<string>("");
  const [editorLogo, setEditorLogo] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Sync editor fields when outlet selection changes
  React.useEffect(() => {
    if (!activeOutlet) return;
    setEditorTheme(activeOutlet.websiteConfig?.template || "street-bistro");
    setEditorLogo(activeOutlet.websiteConfig?.logoUrl || "");
  }, [activeOutlet?.id]);

  const brandRequests = useMemo(
    () => tickets.filter((t) => BRAND_CATEGORIES.has(t.category)),
    [tickets],
  );
  const openBrandRequests = brandRequests.filter((t) => t.status !== "Resolved");

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_500_000) {
      setError("Please upload a PNG, JPG, or WebP logo under 1.5 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setEditorLogo(reader.result);
    };
    reader.readAsDataURL(file);
  };

  async function saveOutletBranding(
    outletId: string,
    template: string | undefined,
    logoUrl: string | undefined,
    ticketId?: string,
  ) {
    setError("");
    setNotice("");
    if (ticketId) setBusyTicketId(ticketId);
    else setSaving(true);

    try {
      const res = await fetch("/api/admin/outlet-branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outletId, template, logoUrl, ticketId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update outlet branding.");

      setNotice(
        ticketId
          ? "Owner theme & logo request applied to outlet and marked Resolved!"
          : "Outlet theme and logo updated in database!",
      );
      window.dispatchEvent(new Event("rk-refresh"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save branding.");
    } finally {
      setSaving(false);
      setBusyTicketId(null);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Themes & Branding Studio"
        description="Preview all storefront designs, approve owner theme & logo change requests, and manage live restaurant branding."
      />

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice("")}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* SECTION 1: COMPLETE THEME GALLERY WITH EYE PREVIEW BUTTONS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#16212E] flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#1E873C]" />
              Storefront Theme Catalog
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Click the eye button on any theme to inspect the full live storefront design.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {designs.map((d) => {
            const countUsing = brandOutlets.filter(
              (b) => (b.websiteConfig?.template || "street-bistro") === d.id,
            ).length;

            return (
              <div
                key={d.id}
                className="group rounded-3xl border border-[#E3EFE0] bg-white shadow-soft overflow-hidden flex flex-col justify-between hover:border-[#8FD484] transition"
              >
                <div>
                  <div className="relative h-44 bg-gray-100 overflow-hidden">
                    <img
                      src={d.image}
                      alt={d.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewState({
                          template: d.id,
                          name: activeOutlet?.brandName || "Sample Restaurant",
                          city: activeOutlet?.city || "Bengaluru",
                          logoUrl: activeOutlet?.websiteConfig?.logoUrl,
                          config: activeOutlet?.websiteConfig,
                        })
                      }
                      aria-label={`Preview ${d.name} theme`}
                      className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 hover:bg-[#1E873C] text-[#16212E] hover:text-white text-xs font-extrabold shadow-md transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10px] font-extrabold">
                      {countUsing} outlet{countUsing === 1 ? "" : "s"} active
                    </span>
                  </div>

                  <div className="p-4 space-y-1">
                    <h3 className="text-base font-extrabold text-[#16212E]">{d.name}</h3>
                    <p className="text-xs text-[#64748B]">{d.description}</p>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewState({
                        template: d.id,
                        name: activeOutlet?.brandName || "Sample Restaurant",
                        city: activeOutlet?.city || "Bengaluru",
                        logoUrl: activeOutlet?.websiteConfig?.logoUrl,
                        config: activeOutlet?.websiteConfig,
                      })
                    }
                    className="flex-1 py-2 rounded-xl border border-[#DCEAD5] bg-[#F7FCF4] hover:bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Design
                  </button>
                  {activeOutlet && (
                    <button
                      type="button"
                      onClick={() => setEditorTheme(d.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold transition ${
                        editorTheme === d.id
                          ? "bg-[#103D2B] text-white"
                          : "bg-gray-100 hover:bg-gray-200 text-[#16212E]"
                      }`}
                    >
                      {editorTheme === d.id ? "Picked" : "Select"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: PENDING OWNER THEME & LOGO CHANGE REQUESTS */}
      <section className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EDF4EA] flex flex-wrap items-center justify-between gap-2 bg-[#FAFDF8]">
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1E873C]" />
              Owner Theme &amp; Logo Change Requests
            </h2>
            <p className="text-xs text-[#64748B]">
              Requests submitted by restaurant owners from their Settings → Theme &amp; Logo Studio.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
            {openBrandRequests.length} Pending
          </span>
        </div>

        {brandRequests.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <CheckCircle2 className="w-7 h-7 text-[#1E873C] mx-auto" />
            <p className="text-sm font-extrabold text-[#16212E]">No theme or logo requests yet</p>
            <p className="text-xs text-[#64748B]">
              When a restaurant owner requests a theme switch or new logo, it will appear right here for 1-click preview and approval.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F0F5EE]">
            {brandRequests.map((req) => {
              const targetOutlet = brandOutlets.find(
                (o) => o.id === req.outletId,
              );
              const reqTheme =
                extractRequestedTheme(req) ||
                targetOutlet?.websiteConfig?.template ||
                "street-bistro";
              const reqLogo = extractRequestedLogo(req);
              const cleanNote = (req.messages[0]?.text || "")
                .replace(/LOGO_DATA:[^\s]+/g, "")
                .trim();

              return (
                <div
                  key={req.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#16212E]">
                        {targetOutlet?.brandName || req.outletName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[10px] font-extrabold">
                        {req.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          req.priority === "High"
                            ? "bg-red-100 text-red-700"
                            : req.priority === "Medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {req.priority}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          req.status === "Resolved"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5C52] whitespace-pre-line">{cleanNote}</p>
                    <p className="text-[11px] text-[#8AA092] flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {req.createdAt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {reqLogo && (
                      <img
                        src={reqLogo}
                        alt="Requested logo"
                        className="h-11 w-auto max-w-[100px] rounded-xl border border-[#DCEAD5] bg-white p-1 object-contain"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewState({
                          template: reqTheme as WebsiteTemplateId,
                          name: targetOutlet?.brandName || req.outletName,
                          city: targetOutlet?.city || "India",
                          logoUrl: reqLogo || targetOutlet?.websiteConfig?.logoUrl,
                          config: targetOutlet?.websiteConfig,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCEAD5] bg-[#F7FCF4] hover:bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>

                    {req.status !== "Resolved" && targetOutlet && (
                      <button
                        type="button"
                        disabled={busyTicketId === req.id}
                        onClick={() =>
                          saveOutletBranding(
                            targetOutlet.id,
                            req.category==="Website logo"?undefined:reqTheme,
                            req.category==="Website theme"?undefined:reqLogo,
                            req.id,
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#39A94B] hover:brightness-105 text-white text-xs font-extrabold shadow-sm disabled:opacity-60 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {busyTicketId === req.id ? "Applying..." : "Approve & Apply"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 3: DIRECT OUTLET THEME & LOGO MANAGER */}
      <section className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <Store className="w-4 h-4 text-[#1E873C]" />
              Direct Outlet Theme &amp; Logo Editor
            </h2>
            <p className="text-xs text-[#64748B]">
              Update any restaurant outlet&apos;s storefront theme or brand logo directly in Supabase.
            </p>
          </div>
          {activeOutlet && (
            <Link
              href={`/r/${activeOutlet.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E873C] hover:underline"
            >
              Open Live Storefront <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {brandOutlets.length === 0 ? (
          <p className="text-xs text-[#64748B]">No outlets found.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className="lg:col-span-4 space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E] block">
                Select Restaurant Outlet
              </label>
              <select
                value={activeOutlet?.id || ""}
                onChange={(e) => setSelectedOutletId(e.target.value)}
                className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-bold text-[#16212E] focus:outline-none focus:border-[#2E9240]"
              >
                {brandOutlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.brandName} — {o.outletName} ({o.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E] block">
                Storefront Theme
              </label>
              <select
                value={editorTheme}
                onChange={(e) => setEditorTheme(e.target.value)}
                className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-bold text-[#16212E] focus:outline-none focus:border-[#2E9240]"
              >
                {designs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-5 space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E] block">
                Restaurant Logo (Upload or URL)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editorLogo}
                  onChange={(e) => setEditorLogo(e.target.value)}
                  placeholder="https://... or upload image"
                  className="flex-1 rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#2E9240]"
                />
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold cursor-pointer shrink-0 transition">
                  <ImagePlus className="w-4 h-4" />
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="lg:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EDF4EA]">
              <div className="flex items-center gap-3">
                {editorLogo ? (
                  <img
                    src={editorLogo}
                    alt="Logo preview"
                    className="h-11 w-auto max-w-[120px] rounded-xl border border-[#DCEAD5] bg-white p-1 object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#8AA092]">No logo set</span>
                )}
                {editorLogo && (
                  <button
                    type="button"
                    onClick={() => setEditorLogo("")}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Clear logo
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {activeOutlet && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewState({
                        template: (editorTheme || "street-bistro") as WebsiteTemplateId,
                        name: activeOutlet.brandName,
                        city: activeOutlet.city,
                        logoUrl: editorLogo,
                        config: activeOutlet.websiteConfig,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DCEAD5] bg-[#F7FCF4] hover:bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold transition"
                  >
                    <Eye className="w-4 h-4" />
                    Preview Changes
                  </button>
                )}
                {activeOutlet && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      saveOutletBranding(activeOutlet.id, editorTheme, editorLogo)
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103D2B] hover:bg-[#19593E] text-white text-xs font-extrabold shadow-sm disabled:opacity-60 transition"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? "Saving..." : "Save Outlet Branding"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* FULL LIVE THEME PREVIEW MODAL */}
      {previewState && (
        <div className="fixed inset-0 z-50 bg-[#071D12]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-hidden shadow-elevated flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E5EFE0] flex items-center justify-between bg-[#F7FCF4]">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                  Interactive Theme Preview
                </p>
                <h3 className="text-sm sm:text-base font-extrabold text-[#16212E]">
                  {designs.find((d) => d.id === previewState.template)?.name} · {previewState.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewState(null)}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 bg-[#F4F7EF]">
              <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
                <RestaurantHero
                  template={previewState.template}
                  name={previewState.name}
                  city={previewState.city}
                  config={{
                    ...previewState.config,
                    template: previewState.template as BrandOutlet["websiteConfig"] extends infer C
                      ? C extends { template?: infer T }
                        ? T
                        : never
                      : never,
                    logoUrl: previewState.logoUrl,
                  }}
                  preview
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
