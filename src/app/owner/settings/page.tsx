"use client";
import { SecondFactor } from "@/components/auth/SecondFactor";
import { Renew } from "@/components/auth/Renew";
import { BrandRequest } from "./BrandRequest";
import { supabaseQueries } from "@/lib/supabase/queries";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Store,
  ShieldCheck,
  Globe,
  ExternalLink,
  Copy,
  Image as ImageIcon,
  Monitor,
  Smartphone,
  Upload,
  FileText,
  Trash2,
  Lock,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { BRAND_APPEARANCE_BY_SLUG } from "@/data/tenantMenus";

import { hasModuleAccess } from "@/lib/planFeatures";
import { WebsiteConfig } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";

type StudioTab = "branding" | "content" | "outlet";

export default function WebsiteStudioAndSettingsPage() {
  const { currentBrandOutlet } = usePos();
  const activeOutlet = currentBrandOutlet;

  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<StudioTab>("outlet");

  // Outlet Tax & Aggregator State
  const [gstin, setGstin] = useState(activeOutlet?.gstin || "");
  const [fssai, setFssai] = useState(activeOutlet?.fssai || "");
  const [gstRate, setGstRate] = useState(activeOutlet?.gstRate ?? 5);

  const [saved, setSaved] = useState(false);

  // Domain & Slug State
  const [slug, setSlug] = useState(activeOutlet?.slug || "");
  const [customDomain, setCustomDomain] = useState(activeOutlet?.customDomain || "");
  const [websiteSaved, setWebsiteSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  // Complete Website Customization State
  const [config, setConfig] = useState<Omit<WebsiteConfig, "template" | "logoUrl">>({
    desktopBannerUrl: "",
    mobileBannerUrl: "",
    heroBadge: "",
    heroHeadline: activeOutlet?.brandName || "",
    heroSubtitle: activeOutlet?.tagline || "",
    aboutTitle: "",
    aboutStory: "",
    openingHoursWeekday: "Monday – Friday: 11:30 AM – 11:00 PM",
    openingHoursWeekend: "Saturday – Sunday: 11:00 AM – 11:30 PM",
    contactPhone: "",
    contactEmail: "",
    whatsappNumber: "",
    addressLine: "",
    showReservations: false,
    showReviews: true,
    showGallery: true,
  });

  useEffect(() => {
    if (!activeOutlet) return;
    const appearance = BRAND_APPEARANCE_BY_SLUG[activeOutlet.slug];
    const savedCfg = activeOutlet.websiteConfig;
    setGstin(activeOutlet.gstin||"");setFssai(activeOutlet.fssai||"");setGstRate(activeOutlet.gstRate??5);
    setSlug(activeOutlet.slug);
    setCustomDomain(activeOutlet.customDomain || "");
    setConfig({
      desktopBannerUrl: savedCfg?.desktopBannerUrl || activeOutlet.heroImage || appearance?.heroImage || "",
      mobileBannerUrl: savedCfg?.mobileBannerUrl || "",
      heroBadge: savedCfg?.heroBadge || "",
      heroHeadline: savedCfg?.heroHeadline || activeOutlet.brandName,
      heroSubtitle: savedCfg?.heroSubtitle || activeOutlet.tagline || appearance?.tagline || "",
      aboutTitle: savedCfg?.aboutTitle || `Crafted Fresh Every Day at ${activeOutlet.brandName}`,
      aboutStory:
        savedCfg?.aboutStory ||
        `Located at ${activeOutlet.outletName}, ${activeOutlet.city}, ${activeOutlet.brandName} blends time-honored recipes with seasonal ingredients sourced fresh each morning.`,
      openingHoursWeekday: savedCfg?.openingHoursWeekday || "Monday – Friday: 11:30 AM – 11:00 PM",
      openingHoursWeekend: savedCfg?.openingHoursWeekend || "Saturday – Sunday: 11:00 AM – 11:30 PM",
      contactPhone: savedCfg?.contactPhone || "",
      contactEmail: savedCfg?.contactEmail || "",
      whatsappNumber: savedCfg?.whatsappNumber || "",
      addressLine: savedCfg?.addressLine || `${activeOutlet.outletName}, ${activeOutlet.city}`,
      showReservations: false,
      showReviews: savedCfg?.showReviews ?? true,
      showGallery: savedCfg?.showGallery ?? true,
    });
  }, [activeOutlet?.id]);

  const hasStorefront = hasModuleAccess(activeOutlet, "storefront");
  const hasCustomDomain = hasModuleAccess(activeOutlet, "custom_domain");
  const hasAggregators = hasModuleAccess(activeOutlet, "aggregators");
  const handleImageUpload = (field: "desktopBannerUrl" | "mobileBannerUrl", file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 1500000)
      return alert("Choose a JPG, PNG, WebP or AVIF under 1.5 MB.");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setConfig((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAllWebsite = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeOutlet || busy || !hasStorefront) return;
    const cleanSlug = slug.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(cleanSlug))
      return alert("Use letters, numbers and hyphens in your website address.");
    setBusy(true);
    try {
      const result = await supabaseQueries.updateBrandOutlet(activeOutlet.id, {
        slug: cleanSlug,
        website_config: { ...activeOutlet.websiteConfig, ...config, published: true },
        ...(hasCustomDomain ? { custom_domain: customDomain.trim().toLowerCase() } : {}),
        hero_image: config.desktopBannerUrl || null,
        tagline: config.heroSubtitle || null,
      });
      if (!Array.isArray(result) || result.length !== 1) throw Error();
      setWebsiteSaved(true);
      window.dispatchEvent(new Event("rk-refresh"));
      setTimeout(() => setWebsiteSaved(false), 3500);
    } catch {
      alert("Website was not saved. Check the address and your connection.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    const url = `${window.location.origin}/r/${activeOutlet?.slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this website link", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurant settings"
        description="Manage billing details, website content and banners."
        action={
          !hasStorefront ? undefined : activeOutlet?.websiteConfig?.published === false ? (
            <p className="text-sm font-bold text-amber-800">Private until you publish</p>
          ) : (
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
                href={`/r/${activeOutlet?.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
              >
                <span>Preview Live Website</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )
        }
      />

      {hasStorefront && activeOutlet && <BrandRequest key={activeOutlet.id} outlet={activeOutlet} />}
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <Renew />
        <SecondFactor />
      </div>
      {/* Studio Navigation Tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-[#E6F1E0] shadow-soft flex flex-wrap items-center gap-1.5">
        {[
          { id: "outlet" as StudioTab, label: "Domain & GST", icon: Store, locked: false },
          { id: "branding" as StudioTab, label: "Website banners", icon: ImageIcon, locked: !hasStorefront },
          { id: "content" as StudioTab, label: "Page content", icon: FileText, locked: !hasStorefront },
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
              {tab.locked ? (
                <Lock className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <Icon className="w-3.5 h-3.5" />
              )}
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
                Upgrade to <strong>Growth Suite</strong> (or enable the <strong>Restaurant Website</strong>{" "}
                add-on in Super Admin) to publish a restaurant website with your menu, story and contact
                details.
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

      {activeTab === "branding" && hasStorefront && (
        <form
          onSubmit={handleSaveAllWebsite}
          className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-4 sm:p-6 space-y-6"
        >
          <div>
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#2E9240]" />
              <span>Desktop and mobile banners</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Choose separate cover photos for wide screens and phones.
            </p>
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
                onChange={(e) => setConfig((prev) => ({ ...prev, desktopBannerUrl: e.target.value }))}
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
                onChange={(e) => setConfig((prev) => ({ ...prev, mobileBannerUrl: e.target.value }))}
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
            <span>{websiteSaved ? "Saved Banners!" : "Save Banners"}</span>
          </button>
        </form>
      )}

      {/* TAB 3: COMPLETE WEBSITE CONTENT & SECTION CONTROLS */}
      {activeTab === "content" && hasStorefront && (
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
              Every text block, contact detail, and section toggle below updates your live restaurant website
              immediately.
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
                onChange={(e) => setConfig((prev) => ({ ...prev, openingHoursWeekday: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Weekend Hours</label>
              <input
                value={config.openingHoursWeekend || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, openingHoursWeekend: e.target.value }))}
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
              <label className="block text-xs font-bold text-[#334155] mb-1">Full Address Line</label>
              <input
                value={config.addressLine || ""}
                onChange={(e) => setConfig((prev) => ({ ...prev, addressLine: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEAD5] text-xs"
              />
            </div>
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
                    placeholder={
                      hasCustomDomain ? "order.yourrestaurant.in" : "Upgrade to Enterprise for Custom Domain"
                    }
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
                  <Store className="w-4 h-4 text-[#2E9240]" /> Invoice details
                </h2>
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

              <button
                type="button"
                onClick={async () => {
                  if (!activeOutlet) return;
                  if ((gstin && !/^[A-Z0-9]{15}$/.test(gstin)) || (fssai && !/^\d{14}$/.test(fssai)))
                    return alert("Check the 15-character GSTIN and 14-digit FSSAI number.");
                  try {
                    const result = await supabaseQueries.updateBrandOutlet(activeOutlet.id, {
                      gstin,
                      fssai,
                      gst_rate: gstRate,
                    });
                    if(!Array.isArray(result)||result.length!==1)throw Error();
                    setSaved(true);
                    window.dispatchEvent(new Event("rk-refresh"));
                    setTimeout(()=>setSaved(false),3000);
                  } catch {
                    alert("Tax settings were not saved.");
                  }
                }}
                className="rounded-full bg-green-700 text-white px-5 py-3 font-bold"
              >
                <span>{saved ? "Saved tax settings" : "Save Outlet Settings"}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-6 space-y-4 h-fit">
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Active Subscription
            </h2>
            <div className="p-4 rounded-2xl bg-[#F8FCF5] border border-[#DCEFD3] space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Brand</span>
                <strong>{activeOutlet?.brandName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Current Plan</span>
                <strong>{activeOutlet?.plan}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <strong className="text-emerald-600 uppercase">{activeOutlet?.status}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Next Renewal</span>
                <span>{activeOutlet?.renewalDate}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
