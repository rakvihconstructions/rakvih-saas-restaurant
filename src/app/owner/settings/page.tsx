"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Store,
  ShieldCheck,
  Globe,
  ExternalLink,
  Copy,
  Palette,
  Layout,
  Image as ImageIcon,
  Monitor,
  Smartphone,
  Upload,
  FileText,
  Sparkles,
  Trash2,
  Lock,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { BRAND_APPEARANCE_BY_SLUG } from "@/data/tenantMenus";
import { BRAND_THEMES, WEBSITE_TEMPLATES } from "@/lib/brandThemes";
import { hasModuleAccess, isTemplateAllowedForOutlet } from "@/lib/planFeatures";
import { BrandTheme, WebsiteConfig, WebsiteTemplateId } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";

type StudioTab = "templates" | "branding" | "content" | "outlet";

export default function WebsiteStudioAndSettingsPage() {
  const {
    currentBrandOutlet,
    updateBrandOutletWebsite,
    updateBrandOutletTheme,
    updateBrandOutletWebsiteConfig,
  } = usePos();
  const activeOutlet = currentBrandOutlet;

  const [activeTab, setActiveTab] = useState<StudioTab>("templates");

  // Outlet Tax & Aggregator State
  const [gstin, setGstin] = useState("29AABCS1429B1Z5");
  const [fssai, setFssai] = useState("11223344556677");
  const [autoAcceptSwiggy, setAutoAcceptSwiggy] = useState(true);
  const [autoAcceptZomato, setAutoAcceptZomato] = useState(true);
  const [saved, setSaved] = useState(false);

  // Domain & Slug State
  const [slug, setSlug] = useState(activeOutlet?.slug || "spice-route");
  const [customDomain, setCustomDomain] = useState(activeOutlet?.customDomain || "");
  const [websiteSaved, setWebsiteSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  // Complete Website Customization State
  const [config, setConfig] = useState<WebsiteConfig>({
    template: "street-bistro",
    logoUrl: "",
    desktopBannerUrl: "",
    mobileBannerUrl: "",
    heroBadge: "Order Direct & Save 20% — Code DIRECT20",
    heroHeadline: activeOutlet?.brandName || "",
    heroSubtitle: activeOutlet?.tagline || "",
    aboutTitle: "",
    aboutStory: "",
    openingHoursWeekday: "Monday – Friday: 11:30 AM – 11:00 PM",
    openingHoursWeekend: "Saturday – Sunday: 11:00 AM – 11:30 PM",
    contactPhone: "+91 80 4123 8900",
    contactEmail: "",
    whatsappNumber: "+91 98450 00000",
    addressLine: "",
    showReservations: true,
    showReviews: true,
    showGallery: true,
  });

  useEffect(() => {
    if (!activeOutlet) return;
    const appearance = BRAND_APPEARANCE_BY_SLUG[activeOutlet.slug];
    const savedCfg = activeOutlet.websiteConfig;
    setSlug(activeOutlet.slug);
    setCustomDomain(activeOutlet.customDomain || "");
    setConfig({
      template: savedCfg?.template || "street-bistro",
      logoUrl: savedCfg?.logoUrl || "",
      desktopBannerUrl:
        savedCfg?.desktopBannerUrl || activeOutlet.heroImage || appearance?.heroImage || "",
      mobileBannerUrl: savedCfg?.mobileBannerUrl || "",
      heroBadge: savedCfg?.heroBadge || "Order Direct & Save 20% — Code DIRECT20",
      heroHeadline: savedCfg?.heroHeadline || activeOutlet.brandName,
      heroSubtitle:
        savedCfg?.heroSubtitle ||
        activeOutlet.tagline ||
        appearance?.tagline ||
        "Freshly prepared dishes delivered direct to your door",
      aboutTitle: savedCfg?.aboutTitle || `Crafted Fresh Every Day at ${activeOutlet.brandName}`,
      aboutStory:
        savedCfg?.aboutStory ||
        `Located at ${activeOutlet.outletName}, ${activeOutlet.city}, ${activeOutlet.brandName} blends time-honored recipes with seasonal ingredients sourced fresh each morning.`,
      openingHoursWeekday:
        savedCfg?.openingHoursWeekday || "Monday – Friday: 11:30 AM – 11:00 PM",
      openingHoursWeekend:
        savedCfg?.openingHoursWeekend || "Saturday – Sunday: 11:00 AM – 11:30 PM",
      contactPhone: savedCfg?.contactPhone || "+91 80 4123 8900",
      contactEmail: savedCfg?.contactEmail || `hello@${activeOutlet.slug}.in`,
      whatsappNumber: savedCfg?.whatsappNumber || "+91 98450 00000",
      addressLine: savedCfg?.addressLine || `${activeOutlet.outletName}, ${activeOutlet.city}`,
      showReservations: savedCfg?.showReservations ?? true,
      showReviews: savedCfg?.showReviews ?? true,
      showGallery: savedCfg?.showGallery ?? true,
    });
  }, [activeOutlet]);

  const hasStorefront = hasModuleAccess(activeOutlet, "storefront");
  const hasPremiumThemes = hasModuleAccess(activeOutlet, "premium_themes");
  const hasCustomDomain = hasModuleAccess(activeOutlet, "custom_domain");
  const hasAggregators = hasModuleAccess(activeOutlet, "aggregators");
  const currentTheme: BrandTheme =
    activeOutlet?.theme ||
    (activeOutlet?.slug ? BRAND_APPEARANCE_BY_SLUG[activeOutlet.slug]?.theme : undefined) ||
    "crimson";

  const handleImageUpload = (
    field: "logoUrl" | "desktopBannerUrl" | "mobileBannerUrl",
    file: File | undefined
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setConfig((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAllWebsite = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeOutlet) return;
    updateBrandOutletWebsite(activeOutlet.id, slug, customDomain);
    updateBrandOutletWebsiteConfig(activeOutlet.id, config);
    setWebsiteSaved(true);
    setTimeout(() => setWebsiteSaved(false), 2500);
  };

  const handleCopyUrl = () => {
    const url = `${window.location.origin}/r/${activeOutlet?.slug || slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website Studio & Store Settings"
        description={`Customize ${activeOutlet?.brandName}'s website template, logo, separate desktop & mobile banners, page content, domain, and tax settings.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#DCEAD5] hover:bg-[#F5FBE9] text-xs font-extrabold text-[#16212E] transition"
            >
              <Copy className="w-3.5 h-3.5 text-[#2E9240]" />
              <span>{copied ? "Copied!" : "Copy Website Link"}</span>
            </button>
            <Link
              href={`/r/${activeOutlet?.slug || slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
            >
              <span>Preview Live Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        }
      />

      {/* 3-Plan Access Status Strip */}
      <div className="rounded-2xl border border-[#DCEFD3] bg-gradient-to-r from-[#F4FBE9] via-white to-[#EDF9F0] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#16212E] text-white font-extrabold uppercase tracking-wider text-[10px]">
            Plan: {activeOutlet?.plan || "Core POS"}
          </span>
          <span className={`px-2.5 py-1 rounded-full font-bold ${hasStorefront ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
            {hasStorefront ? "✓ Branded Website & Table Booking" : "🔒 Website Locked (Growth Suite+)"}
          </span>
          <span className={`px-2.5 py-1 rounded-full font-bold ${hasPremiumThemes ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
            {hasPremiumThemes ? "✓ All 5 Luxury Templates" : "3 Core Templates (Enterprise unlocks 5)"}
          </span>
          <span className={`px-2.5 py-1 rounded-full font-bold ${hasCustomDomain ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
            {hasCustomDomain ? "✓ Custom Domain" : "🔒 Custom Domain (Enterprise)"}
          </span>
        </div>
        {!hasStorefront && (
          <Link
            href="/pricing"
            className="px-3.5 py-1.5 rounded-full bg-[#2E9240] text-white font-extrabold hover:bg-[#237432] transition"
          >
            Upgrade to Growth Suite →
          </Link>
        )}
      </div>

      {/* Studio Navigation Tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-[#E6F1E0] shadow-soft flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {[
          { id: "templates" as StudioTab, label: "1. Website Themes & Layouts", icon: Layout, locked: !hasStorefront },
          { id: "branding" as StudioTab, label: "2. Logo & Desktop / Mobile Banners", icon: ImageIcon, locked: !hasStorefront },
          { id: "content" as StudioTab, label: "3. Page Content & Sections", icon: FileText, locked: !hasStorefront },
          { id: "outlet" as StudioTab, label: "4. Domain, GST & Aggregators", icon: Store, locked: false },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                active
                  ? "bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white shadow-brand"
                  : "text-[#4A5C52] hover:bg-[#F2FAE6] hover:text-[#1E873C]"
              }`}
            >
              {tab.locked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Icon className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {!hasStorefront && activeTab !== "outlet" && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold text-amber-950">
                Branded Website &amp; Table Booking are not included in {activeOutlet?.plan || "Core POS"}
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Upgrade to <strong>Growth Suite</strong> (or enable the <strong>Online Storefront</strong> add-on in Super Admin) to publish your restaurant website and accept online table reservations.
              </p>
            </div>
          </div>
          <Link
            href="/pricing"
            className="px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold whitespace-nowrap self-start sm:self-center"
          >
            Compare Plans
          </Link>
        </div>
      )}

      {/* TAB 1: REAL STRUCTURAL WEBSITE TEMPLATES & COLOR ACCENT */}
      {activeTab === "templates" && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2E9240]" />
                  <span>Choose a Real Website Theme &amp; Layout (5 Templates)</span>
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Each theme transforms your entire website architecture — hero structure, typography, menu card layout, and light/dark aesthetic.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                  hasStorefront ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}
              >
                {hasStorefront ? "Website Active" : "Online Storefront Add-On Inactive"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(Object.keys(WEBSITE_TEMPLATES) as WebsiteTemplateId[]).map((tplId) => {
                const tpl = WEBSITE_TEMPLATES[tplId];
                const selected = config.template === tplId;
                const allowed = hasStorefront && isTemplateAllowedForOutlet(activeOutlet, tplId);
                const isEnterpriseLocked = !isTemplateAllowedForOutlet(activeOutlet, tplId);
                return (
                  <button
                    key={tplId}
                    type="button"
                    disabled={!allowed}
                    onClick={() => {
                      if (!allowed) return;
                      setConfig((prev) => ({ ...prev, template: tplId }));
                      if (activeOutlet) {
                        updateBrandOutletWebsiteConfig(activeOutlet.id, { template: tplId });
                      }
                    }}
                    className={`text-left rounded-2xl border-2 p-4 transition flex flex-col justify-between gap-3.5 ${
                      !allowed
                        ? "border-gray-200 bg-gray-50/70 opacity-75 cursor-not-allowed"
                        : selected
                        ? "border-[#2E9240] bg-[#F7FDF2] ring-2 ring-[#2E9240]/20"
                        : "border-[#E6F1E0] bg-white hover:border-[#B6DCA8]"
                    }`}
                  >
                    {/* Visual Mini Layout Wireframe Preview */}
                    <div
                      className="rounded-xl p-3 border border-black/10 space-y-2 overflow-hidden"
                      style={{ backgroundColor: tpl.previewColors.bg }}
                    >
                      {tplId === "royal-dine" && (
                        <>
                          <div
                            className="h-14 rounded-lg flex flex-col items-center justify-center gap-1 px-3"
                            style={{ backgroundColor: tpl.previewColors.hero }}
                          >
                            <div className="w-10 h-1 rounded-full" style={{ backgroundColor: tpl.previewColors.accent }} />
                            <div className="w-24 h-2 rounded bg-white/90" />
                            <div className="w-16 h-1 rounded bg-white/40" />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="h-9 rounded border border-amber-200 bg-white p-1.5 flex flex-col justify-between">
                              <div className="w-12 h-1.5 rounded bg-stone-700" />
                              <div className="w-8 h-1 rounded bg-amber-600" />
                            </div>
                            <div className="h-9 rounded border border-amber-200 bg-white p-1.5 flex flex-col justify-between">
                              <div className="w-12 h-1.5 rounded bg-stone-700" />
                              <div className="w-8 h-1 rounded bg-amber-600" />
                            </div>
                          </div>
                        </>
                      )}

                      {tplId === "street-bistro" && (
                        <>
                          <div
                            className="h-14 rounded-lg p-2 grid grid-cols-12 gap-2 items-center"
                            style={{ backgroundColor: tpl.previewColors.hero }}
                          >
                            <div className="col-span-7 space-y-1">
                              <div className="w-16 h-2 rounded bg-white/90" />
                              <div className="w-12 h-1.5 rounded" style={{ backgroundColor: tpl.previewColors.accent }} />
                            </div>
                            <div className="col-span-5 h-10 rounded bg-white/20" />
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[0, 1, 2].map((i) => (
                              <div key={i} className="h-9 rounded bg-white border border-gray-200 p-1 space-y-1">
                                <div className="h-4 rounded bg-gray-200" />
                                <div className="w-8 h-1 rounded bg-gray-600" />
                              </div>
                            ))}
                          </div>
                        </>
                      )}

                      {tplId === "minimal-cafe" && (
                        <>
                          <div className="text-center space-y-1 py-1">
                            <div className="w-20 h-2 rounded bg-stone-800 mx-auto" />
                            <div className="w-full h-8 rounded-lg bg-stone-200" />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {[0, 1].map((i) => (
                              <div key={i} className="h-9 rounded bg-white border border-stone-200 p-1.5 flex items-center justify-between">
                                <div className="space-y-1">
                                  <div className="w-10 h-1.5 rounded bg-stone-700" />
                                  <div className="w-6 h-1 rounded bg-amber-700" />
                                </div>
                                <div className="w-6 h-6 rounded bg-stone-200" />
                              </div>
                            ))}
                          </div>
                        </>
                      )}

                      {tplId === "cloud-express" && (
                        <>
                          <div
                            className="h-8 rounded-lg px-2 flex items-center justify-between"
                            style={{ backgroundColor: tpl.previewColors.hero }}
                          >
                            <div className="w-16 h-1.5 rounded bg-white" />
                            <div className="w-8 h-3 rounded-full bg-white/25" />
                          </div>
                          <div className="flex gap-1">
                            <div className="w-10 h-3 rounded-full bg-orange-500" />
                            <div className="w-10 h-3 rounded-full bg-gray-200" />
                            <div className="w-10 h-3 rounded-full bg-gray-200" />
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[0, 1, 2].map((i) => (
                              <div key={i} className="h-10 rounded bg-white border border-gray-200 p-1 flex flex-col justify-between">
                                <div className="w-10 h-1.5 rounded bg-gray-700" />
                                <div className="w-full h-3 rounded bg-emerald-600/80" />
                              </div>
                            ))}
                          </div>
                        </>
                      )}

                      {tplId === "midnight-lounge" && (
                        <>
                          <div
                            className="h-14 rounded-lg p-2.5 flex flex-col justify-between border border-white/10"
                            style={{ backgroundColor: tpl.previewColors.hero }}
                          >
                            <div className="w-12 h-1.5 rounded" style={{ backgroundColor: tpl.previewColors.accent }} />
                            <div className="w-24 h-2 rounded bg-white/90" />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {[0, 1].map((i) => (
                              <div key={i} className="h-9 rounded bg-[#161F2E] border border-white/10 p-1.5 flex flex-col justify-between">
                                <div className="w-14 h-1.5 rounded bg-white/80" />
                                <div className="w-8 h-1 rounded bg-amber-400" />
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#16212E]">{tpl.name}</span>
                        {isEnterpriseLocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            <Lock className="w-2.5 h-2.5" /> Enterprise
                          </span>
                        ) : selected ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#2E9240] text-white text-[10px] font-extrabold">
                            Active
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] font-bold text-[#2E9240]">{tpl.category}</p>
                      <p className="text-xs text-[#546B5D] leading-relaxed">{tpl.description}</p>
                      <ul className="pt-1 space-y-1 text-[11px] text-[#475569]">
                        {tpl.layoutHighlights.map((h) => (
                          <li key={h} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-[#2E9240] shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Accent Palette Selector */}
            <div className="pt-4 border-t border-[#EDF4EA] space-y-3">
              <label className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[#2E9240]" /> Accent Color Palette (Hero &amp; Highlights)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(Object.keys(BRAND_THEMES) as BrandTheme[]).map((key) => {
                  const t = BRAND_THEMES[key];
                  const selected = currentTheme === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      onClick={() => activeOutlet && updateBrandOutletTheme(activeOutlet.id, key)}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${
                        selected
                          ? "border-[#2E9240] bg-[#F7FDF2] ring-1 ring-[#2E9240]"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full shrink-0 ${t.swatch}`} />
                      <span className="text-xs font-extrabold text-[#16212E]">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM LOGO + SEPARATE DESKTOP & MOBILE BANNERS */}
      {activeTab === "branding" && (
        <form
          onSubmit={handleSaveAllWebsite}
          className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-6"
        >
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#2E9240]" />
              <span>Restaurant Logo &amp; Separate Desktop / Mobile Banners</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Upload your own brand logo and configure different hero banners for Desktop widescreen and Mobile vertical screens.
            </p>
          </div>

          {/* Restaurant Logo */}
          <div className="p-5 rounded-2xl bg-[#F8FCF5] border border-[#DCEFD3] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#16212E]">Restaurant Website Logo</h3>
                <p className="text-[11px] text-[#546B5D]">
                  Displayed in your website navigation bar (PNG, WebP, or SVG recommended).
                </p>
              </div>
              {config.logoUrl && (
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, logoUrl: "" }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 text-red-700 text-xs font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Logo
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="h-16 min-w-[140px] max-w-[200px] rounded-xl bg-white border border-[#DCEAD5] p-2 flex items-center justify-center">
                <img
                  src={config.logoUrl || "/images/rakvih-logo.png.webp"}
                  alt="Logo Preview"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="flex-1 w-full space-y-2">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Logo Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload("logoUrl", e.target.files?.[0])}
                  />
                </label>
                <input
                  value={config.logoUrl || ""}
                  onChange={(e) => setConfig((prev) => ({ ...prev, logoUrl: e.target.value }))}
                  placeholder="Or paste logo image URL (https://...)"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DCEAD5] text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Separate Desktop & Mobile Banners */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Desktop Banner */}
            <div className="p-5 rounded-2xl bg-[#F8FCF5] border border-[#DCEFD3] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#16212E] flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-[#2E9240]" /> Desktop Hero Banner (Widescreen)
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white border border-[#DCEAD5] text-[#546B5D]">
                  16:9 / 1400×600
                </span>
              </div>
              <div className="h-40 rounded-xl overflow-hidden bg-gray-100 border border-[#DCEAD5]">
                {config.desktopBannerUrl ? (
                  <img
                    src={config.desktopBannerUrl}
                    alt="Desktop Banner Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-400">
                    No desktop banner set
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2E9240] text-white text-xs font-extrabold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Desktop Banner
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload("desktopBannerUrl", e.target.files?.[0])}
                  />
                </label>
                {config.desktopBannerUrl && (
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, desktopBannerUrl: "" }))}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                value={config.desktopBannerUrl || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, desktopBannerUrl: e.target.value }))
                }
                placeholder="Or paste Desktop Banner URL..."
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DCEAD5] text-xs font-mono"
              />
            </div>

            {/* Mobile Banner */}
            <div className="p-5 rounded-2xl bg-[#F8FCF5] border border-[#DCEFD3] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#16212E] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#2E9240]" /> Mobile Hero Banner (Phone)
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white border border-[#DCEAD5] text-[#546B5D]">
                  4:5 / 800×1000
                </span>
              </div>
              <div className="h-40 rounded-xl overflow-hidden bg-gray-100 border border-[#DCEAD5] flex justify-center">
                {config.mobileBannerUrl ? (
                  <img
                    src={config.mobileBannerUrl}
                    alt="Mobile Banner Preview"
                    className="h-full w-auto object-cover rounded-lg"
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-xs text-gray-400 px-4 text-center">
                    <span>Uses Desktop Banner on mobile until a separate Mobile Banner is uploaded</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2E9240] text-white text-xs font-extrabold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Mobile Banner
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload("mobileBannerUrl", e.target.files?.[0])}
                  />
                </label>
                {config.mobileBannerUrl && (
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, mobileBannerUrl: "" }))}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Reset to Desktop
                  </button>
                )}
              </div>
              <input
                value={config.mobileBannerUrl || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, mobileBannerUrl: e.target.value }))
                }
                placeholder="Or paste Mobile Banner URL..."
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DCEAD5] text-xs font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
          >
            {websiteSaved && <CheckCircle2 className="w-4 h-4" />}
            <span>{websiteSaved ? "Saved Logo & Banners!" : "Save Logo & Banners"}</span>
          </button>
        </form>
      )}

      {/* TAB 3: COMPLETE WEBSITE CONTENT & SECTION CONTROLS */}
      {activeTab === "content" && (
        <form
          onSubmit={handleSaveAllWebsite}
          className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2E9240]" />
              <span>Edit Website Content, Story, Hours &amp; Sections</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Every text block, contact detail, and section toggle below updates your live restaurant website immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Hero Promo Badge</label>
              <input
                value={config.heroBadge || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, heroBadge: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Hero Headline (H1)</label>
              <input
                value={config.heroHeadline || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, heroHeadline: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs font-semibold"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#334155] mb-1">Hero Tagline / Subtitle</label>
              <input
                value={config.heroSubtitle || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, heroSubtitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs font-semibold"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#334155] mb-1">About Us Heading</label>
              <input
                value={config.aboutTitle || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, aboutTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs font-semibold"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#334155] mb-1">About Us Story</label>
              <textarea
                rows={3}
                value={config.aboutStory || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, aboutStory: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Weekday Hours</label>
              <input
                value={config.openingHoursWeekday || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, openingHoursWeekday: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Weekend Hours</label>
              <input
                value={config.openingHoursWeekend || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, openingHoursWeekend: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Contact Phone</label>
              <input
                value={config.contactPhone || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, contactPhone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Contact Email</label>
              <input
                value={config.contactEmail || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, contactEmail: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">WhatsApp Chat Number</label>
              <input
                value={config.whatsappNumber || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
                placeholder="+91 98450 00000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Full Address Line</label>
              <input
                value={config.addressLine || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, addressLine: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
          </div>

          {/* Section Visibility Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {[
              { key: "showGallery" as const, label: "Show About & Dish Gallery" },
              { key: "showReservations" as const, label: "Show Table Reservation Form" },
              { key: "showReviews" as const, label: "Show Guest Reviews Section" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8FCF5] border border-[#DCEFD3] cursor-pointer"
              >
                <span className="text-xs font-extrabold text-[#16212E]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={config[item.key] ?? true}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="rounded text-[#2E9240]"
                />
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
          >
            {websiteSaved && <CheckCircle2 className="w-4 h-4" />}
            <span>{websiteSaved ? "Website Content Published!" : "Publish Website Changes"}</span>
          </button>
        </form>
      )}

      {/* TAB 4: DOMAIN, TAX & AGGREGATOR SETTINGS */}
      {activeTab === "outlet" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleSaveAllWebsite}
              className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-4"
            >
              <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#2E9240]" /> Website URL Slug &amp; Custom Domain
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Storefront URL Slug</label>
                  <div className="flex items-center rounded-xl border border-gray-200 overflow-hidden">
                    <span className="px-3 py-2.5 bg-gray-100 text-xs font-mono text-gray-500 border-r border-gray-200">
                      /r/
                    </span>
                    <input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className="flex-1 px-3 py-2.5 font-mono text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-gray-600 mb-1">
                    <span>Custom Domain</span>
                    {!hasCustomDomain && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700">
                        <Lock className="w-3 h-3" /> Enterprise
                      </span>
                    )}
                  </label>
                  <input
                    value={customDomain}
                    disabled={!hasCustomDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    placeholder={hasCustomDomain ? "order.yourrestaurant.in" : "Upgrade to Enterprise for Custom Domain"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-xs disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={!hasStorefront}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2E9240] hover:bg-[#237432] disabled:opacity-50 text-white text-xs font-extrabold shadow-brand"
              >
                {websiteSaved && <CheckCircle2 className="w-4 h-4" />}
                <span>{websiteSaved ? "Domain Updated" : "Update Domain"}</span>
              </button>
            </form>

            <div className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#2E9240]" /> Tax &amp; Aggregator Settings
                </h2>
                {!hasAggregators && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                    <Lock className="w-3 h-3" /> Swiggy/Zomato requires Growth Suite+
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Outlet GSTIN</label>
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">FSSAI License No.</label>
                  <input
                    value={fssai}
                    onChange={(e) => setFssai(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-xs"
                  />
                </div>
              </div>

              <div className={`space-y-2.5 ${!hasAggregators ? "opacity-60" : ""}`}>
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 border border-gray-100 cursor-pointer">
                  <div>
                    <p className="text-xs font-extrabold text-ink-950">Auto-Accept Swiggy Orders</p>
                    <p className="text-[11px] text-gray-500">Automatically print KOT &amp; push to KDS</p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!hasAggregators}
                    checked={hasAggregators && autoAcceptSwiggy}
                    onChange={(e) => setAutoAcceptSwiggy(e.target.checked)}
                    className="rounded text-brand-600"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 border border-gray-100 cursor-pointer">
                  <div>
                    <p className="text-xs font-extrabold text-ink-950">Auto-Accept Zomato Orders</p>
                    <p className="text-[11px] text-gray-500">Automatically print KOT &amp; push to KDS</p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!hasAggregators}
                    checked={hasAggregators && autoAcceptZomato}
                    onChange={(e) => setAutoAcceptZomato(e.target.checked)}
                    className="rounded text-brand-600"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSaved(true);
                  setTimeout(() => setSaved(false), 2500);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2E9240] text-white text-xs font-extrabold hover:bg-[#237432] shadow-brand"
              >
                {saved && <CheckCircle2 className="w-4 h-4" />}
                <span>{saved ? "Saved Tax & Aggregator Settings" : "Save Outlet Settings"}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-4 h-fit">
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Active Subscription
            </h2>
            <div className="p-4 rounded-2xl bg-[#F8FCF5] border border-[#DCEFD3] space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Brand</span><strong>{activeOutlet?.brandName}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Current Plan</span><strong>{activeOutlet?.plan}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Status</span><strong className="text-emerald-600 uppercase">{activeOutlet?.status}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Next Renewal</span><span>{activeOutlet?.renewalDate}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
