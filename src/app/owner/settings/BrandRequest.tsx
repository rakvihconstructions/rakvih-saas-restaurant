"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  CheckCircle2,
  Eye,
  Flag,
  ImagePlus,
  Palette,
  Send,
  X,
} from "lucide-react";
import { designs, RestaurantHero } from "@/components/storefront/RestaurantHero";
import { supabaseQueries } from "@/lib/supabase/queries";
import type { BrandOutlet, SupportTicket, WebsiteTemplateId } from "@/types/pos";

type PriorityLevel = "Low" | "Medium" | "High";

export function BrandRequest({ outlet }: { outlet: BrandOutlet }) {
  const currentTheme: WebsiteTemplateId = outlet.websiteConfig?.template || "street-bistro";
  const currentLogo = outlet.websiteConfig?.logoUrl || "";

  const [selectedTheme, setSelectedTheme] = useState<WebsiteTemplateId>(currentTheme);
  const [logoPreview, setLogoPreview] = useState("");
  const [logoLink, setLogoLink] = useState("");
  const [priority, setPriority] = useState<PriorityLevel>("Medium");
  const [message, setMessage] = useState("");
  const [previewThemeId, setPreviewThemeId] = useState<WebsiteTemplateId | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleLogoFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_500_000) {
      setError("Please choose a PNG, JPG, or WebP logo under 1.5 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoPreview(reader.result);
        setLogoLink("");
      }
    };
    reader.readAsDataURL(file);
  };

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const themeChanged = selectedTheme !== currentTheme;
    const newLogo = logoPreview || logoLink.trim();
    const logoChanged = Boolean(newLogo);

    if (!themeChanged && !logoChanged && !message.trim()) {
      setError("Pick a new theme, upload/link a logo, or describe the change you want.");
      return;
    }

    const category: SupportTicket["category"] =
      themeChanged && logoChanged
        ? "Website theme and logo"
        : logoChanged
          ? "Website logo"
          : "Website theme";

    const chosenDesign = designs.find((d) => d.id === selectedTheme);
    const lines = [
      `Requested Theme: ${chosenDesign?.name || selectedTheme} (${selectedTheme})`,
      newLogo
        ? newLogo.startsWith("data:")
          ? "New Logo: Uploaded directly by owner (attached below)"
          : `New Logo URL: ${newLogo}`
        : null,
      message.trim() ? `Owner Note: ${message.trim()}` : null,
      newLogo && newLogo.startsWith("data:") ? `LOGO_DATA:${newLogo}` : null,
    ].filter(Boolean);

    setBusy(true);
    setError("");
    setNotice("");
    const time = new Date().toLocaleString("en-IN");
    try {
      const rows = await supabaseQueries.createSupportTicket(
        {
          id: "BR-" + crypto.randomUUID().slice(0, 12),
          outletId: outlet.id,
          outletName: outlet.outletName,
          subject: `${category} change — ${chosenDesign?.name || selectedTheme}`,
          category,
          priority,
          status: "Open",
          createdAt: time,
          messages: [{ sender: outlet.outletName, time, text: lines.join("\n") }],
        },
        outlet.id,
      );
      if (!Array.isArray(rows) || rows.length !== 1) throw Error();
      setNotice("Theme & logo request sent to the SaaS Admin team!");
      setMessage("");
      setLogoPreview("");
      setLogoLink("");
      window.dispatchEvent(new Event("rk-refresh"));
    } catch {
      setError("Request not sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="website-branding"
      className="rounded-3xl border border-[#DCEAD5] bg-white shadow-soft overflow-hidden"
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0D3824] to-[#195A3A] px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {currentLogo ? (
            <img
              src={currentLogo}
              alt={outlet.brandName}
              className="size-12 rounded-xl bg-white object-contain p-1 shrink-0"
            />
          ) : (
            <div className="size-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Palette className="w-6 h-6 text-[#bcf59b]" />
            </div>
          )}
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#bcf59b]">
              Website Branding &amp; Theme Studio
            </p>
            <h2 className="text-xl font-extrabold">Theme &amp; Logo Change Request</h2>
            <p className="text-xs text-emerald-100/85 mt-0.5">
              Preview any storefront theme with the eye button, pick your new look or logo, and send it to the SaaS team to publish.
            </p>
          </div>
        </div>
        <Link
          href={`/r/${outlet.slug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2 text-xs font-extrabold text-white transition"
        >
          <Eye className="w-3.5 h-3.5 text-[#bcf59b]" />
          View Live Site
        </Link>
      </div>

      <form onSubmit={send} className="p-5 sm:p-7 space-y-6">
        {/* Step 1: Choose & Preview Theme */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#16212E]">
              1. Choose Storefront Theme
            </h3>
            <span className="text-xs font-semibold text-[#5A6B62]">
              Active:{" "}
              <strong className="text-[#1E873C]">
                {designs.find((d) => d.id === currentTheme)?.name || currentTheme}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {designs.map((d) => {
              const isSelected = selectedTheme === d.id;
              const isCurrent = currentTheme === d.id;
              return (
                <div
                  key={d.id}
                  className={`rounded-2xl border overflow-hidden transition flex flex-col ${
                    isSelected
                      ? "border-[#2E9240] ring-2 ring-[#2E9240]/20 bg-[#F6FBF2]"
                      : "border-[#E3EFE0] bg-white hover:border-[#A8DCA0]"
                  }`}
                >
                  <div className="relative h-28 bg-gray-100 overflow-hidden">
                    <img
                      src={d.image}
                      alt={d.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPreviewThemeId(d.id)}
                      title={`Preview ${d.name}`}
                      className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A2618]/85 hover:bg-[#0A2618] text-white text-[10px] font-extrabold backdrop-blur-sm transition"
                    >
                      <Eye className="w-3 h-3 text-[#9BD966]" />
                      Preview
                    </button>
                    {isCurrent && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-[#1E873C] text-[10px] font-extrabold shadow-xs">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#16212E] truncate">{d.name}</p>
                      <p className="text-[10px] text-[#64748B] truncate">{d.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedTheme(d.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 transition ${
                        isSelected
                          ? "bg-[#1E873C] text-white"
                          : "bg-[#ECF9E6] text-[#1E873C] hover:bg-[#DCF2D1]"
                      }`}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Upload or Link New Logo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EDF4EA]">
          <div className="space-y-2">
            <label className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-[#1E873C]" />
              2. Upload New Restaurant Logo (Optional)
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold cursor-pointer transition">
                <ImagePlus className="w-4 h-4" />
                Choose Logo File
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoFile}
                  className="hidden"
                />
              </label>
              {logoPreview && (
                <div className="flex items-center gap-2">
                  <img
                    src={logoPreview}
                    alt="New logo preview"
                    className="h-10 w-auto rounded-lg border border-[#DCEAD5] bg-white p-1"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoPreview("")}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
            <input
              type="url"
              value={logoLink}
              onChange={(e) => {
                setLogoLink(e.target.value);
                if (e.target.value) setLogoPreview("");
              }}
              placeholder="Or paste a direct https:// logo image URL"
              className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2 text-xs focus:outline-none focus:border-[#2E9240] focus:bg-white"
            />
          </div>

          {/* Step 3: Priority & Note */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-[#1E873C]" />
                3. Request Priority
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Low", "Medium", "High"] as PriorityLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`py-2 rounded-xl border text-xs font-extrabold transition ${
                      priority === level
                        ? level === "High"
                          ? "bg-red-50 border-red-400 text-red-700"
                          : level === "Medium"
                            ? "bg-amber-50 border-amber-400 text-amber-800"
                            : "bg-emerald-50 border-emerald-400 text-emerald-800"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E] block">
                Instructions for SaaS Team
              </label>
              <textarea
                rows={2}
                maxLength={1200}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Any special banner text or branding notes..."
                className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2 text-xs focus:outline-none focus:border-[#2E9240] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-bold text-red-600">
            {error}
          </p>
        )}

        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-800"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {notice}
            </span>
            <Link href="/owner/support" className="underline">
              Track in Support
            </Link>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#39A94B] hover:brightness-105 px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-sm disabled:opacity-60 transition"
          >
            <Send className="w-4 h-4" />
            {busy ? "Sending Request..." : "Send Theme & Logo Request"}
          </button>
        </div>
      </form>

      {/* Full Live Theme Preview Modal */}
      {previewThemeId && (
        <div className="fixed inset-0 z-50 bg-[#071D12]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-elevated flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E5EFE0] flex items-center justify-between bg-[#F7FCF4]">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                  Live Storefront Theme Preview
                </p>
                <h3 className="text-sm sm:text-base font-extrabold text-[#16212E]">
                  {designs.find((d) => d.id === previewThemeId)?.name} — {outlet.brandName}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTheme(previewThemeId);
                    setPreviewThemeId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs font-extrabold transition"
                >
                  Choose This Theme
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewThemeId(null)}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-4 bg-[#F4F7EF]">
              <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
                <RestaurantHero
                  template={previewThemeId}
                  name={outlet.brandName}
                  city={outlet.city}
                  config={{
                    ...outlet.websiteConfig,
                    template: previewThemeId as BrandOutlet["websiteConfig"] extends infer C
                      ? C extends { template?: infer T }
                        ? T
                        : never
                      : never,
                    logoUrl: logoPreview || logoLink.trim() || currentLogo,
                  }}
                  preview
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
