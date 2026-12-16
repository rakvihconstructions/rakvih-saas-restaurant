"use client";
import Accounts from "./Accounts";
import {usePos} from "@/context/PosContext";

import React, { useEffect, useState, type ChangeEvent } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Globe,
  ImagePlus,
  Monitor,
  Smartphone,
  Save,
  Type,
  Phone,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface HeroSlideCms {
  id: string;
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  titleGold: string;
  subtitle: string;
  desktopImage: string;
  mobileImage: string;
}

interface HomeContentCms {
  footerTagline: string;
  ctaHeadline: string;
  ctaSubtitle: string;
}

const DEFAULT_SLIDES: HeroSlideCms[] = [
  {
    id: "dashboard",
    badge: "Restaurant POS and Management Software",
    titlePrefix: "Restaurant software for ",
    titleHighlight: "everyday",
    titleGold: "operations.",
    subtitle:
      "Sell and serve with a restaurant workspace for GST billing, table service, kitchen tickets, staff and reports.",
    desktopImage: "/images/hero-slide-1-pos.png",
    mobileImage: "/images/hero-slide-1-pos.png",
  },
  {
    id: "billing",
    badge: "Billing and Table Management",
    titlePrefix: "From the first order to ",
    titleHighlight: "the final",
    titleGold: "bill.",
    subtitle:
      "Record orders, calculate GST, manage running table bills and keep customer details entered at the counter.",
    desktopImage: "/images/hero-slide-2-ordering.png",
    mobileImage: "/images/hero-slide-2-ordering.png",
  },
  {
    id: "kitchen",
    badge: "Waiter App and Kitchen Display",
    titlePrefix: "Keep your counter and ",
    titleHighlight: "kitchen",
    titleGold: "connected.",
    subtitle:
      "Give waiters and kitchen staff their own screens. Follow preparation, table status and pickup tokens throughout service.",
    desktopImage: "/images/hero-slide-3-dining.jpg",
    mobileImage: "/images/hero-slide-3-dining.jpg",
  },
];

export default function SuperAdminWebsiteSettingsPage() {
  const {authProfile}=usePos();
  const [accounts,setAccounts]=useState(false);
  const [activeTab, setActiveTab] = useState<"brand" | "banners" | "content">("brand");
  const [loading, setLoading] = useState(true);
  const [loadFailed,setLoadFailed]=useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Brand & Contact State
  const [brandName, setBrandName] = useState("Rakvih Software");
  const [brandTagline, setBrandTagline] = useState("Restaurant SaaS OS");
  const [logoUrl, setLogoUrl] = useState("");
  const [contactPhone, setContactPhone] = useState("+91 98401 23456");
  const [contactEmail, setContactEmail] = useState("support@rakvih.in");
  const [officeAddress, setOfficeAddress] = useState("Bengaluru, Karnataka, India");
  const [businessHours, setBusinessHours] = useState("Mon–Sat · 9:00 AM – 8:00 PM IST");

  // Hero Banners (Desktop & Mobile)
  const [slides, setSlides] = useState<HeroSlideCms[]>(DEFAULT_SLIDES);

  // Home & Footer Copy
  const [homeContent, setHomeContent] = useState<HomeContentCms>({
    footerTagline:
      "Built for Indian restaurants, cafes, QSRs, and cloud kitchens. One connected platform for GST billing, table service, kitchen screens, and live owner reports.",
    ctaHeadline: "Good service starts here.",
    ctaSubtitle:
      "Walk through counter billing, kitchen display, and owner reports with our team.",
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/site-settings", { cache: "no-store" });
        const json = await res.json();
        if (!active) return;
        if(!res.ok)throw Error();
        if (json.settings) {
          const s = json.settings;
          if (s.brand_name) setBrandName(s.brand_name);
          if (s.brand_tagline) setBrandTagline(s.brand_tagline);
          if (s.logo_url) setLogoUrl(s.logo_url);
          if (s.contact_phone) setContactPhone(s.contact_phone);
          if (s.contact_email) setContactEmail(s.contact_email);
          if (s.office_address) setOfficeAddress(s.office_address);
          if (s.business_hours) setBusinessHours(s.business_hours);
          if (Array.isArray(s.hero_slides) && s.hero_slides.length > 0) {
            setSlides(
              DEFAULT_SLIDES.map((def, idx) => ({
                ...def,
                ...(s.hero_slides[idx] || {}),
              })),
            );
          }
          if (s.home_content && typeof s.home_content === "object") {
            setHomeContent((prev) => ({ ...prev, ...s.home_content }));
          }
        }
      } catch {
        if(active){setLoadFailed(true);setError("Website settings unavailable. Reload before editing.");}
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const readImageFile = (
    e: ChangeEvent<HTMLInputElement>,
    onDone: (dataUrl: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_800_000) {
      setError("Please upload a PNG, JPG, or WebP image under 1.8 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onDone(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const updateSlide = (idx: number, patch: Partial<HeroSlideCms>) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving||loadFailed) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand_name: brandName,
          brand_tagline: brandTagline,
          logo_url: logoUrl || null,
          contact_phone: contactPhone,
          contact_email: contactEmail,
          office_address: officeAddress,
          business_hours: businessHours,
          hero_slides: slides,
          home_content: homeContent,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save website settings.");
      window.dispatchEvent(new Event("rk-cms"));
      setNotice("Website settings, banners, and content saved to database!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save website settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {authProfile?.role==="super_admin" && <button className="rounded-xl bg-white border p-3 font-bold text-sm" onClick={()=>setAccounts(!accounts)}>{accounts?"Back to website settings":"Accounts and two-step sign-in"}</button>}
      {accounts && authProfile?.role==="super_admin" ? <Accounts/> : <>
      <PageHeader
        title="Website & Brand CMS"
        description="Edit your public homepage banners (desktop & mobile), platform logo, contact details, and homepage copy — saved live in Supabase."
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Clean Section Tabs */}
      <div className="inline-flex flex-wrap rounded-2xl bg-white border border-[#DCEAD5] p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("brand")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition ${
            activeTab === "brand"
              ? "bg-[#103D2B] text-white"
              : "text-[#4A5C52] hover:bg-[#F4FAF0]"
          }`}
        >
          <Globe className="w-4 h-4" />
          Brand &amp; Contact
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("banners")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition ${
            activeTab === "banners"
              ? "bg-[#103D2B] text-white"
              : "text-[#4A5C52] hover:bg-[#F4FAF0]"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Home Banners (Desktop &amp; Mobile)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("content")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition ${
            activeTab === "content"
              ? "bg-[#103D2B] text-white"
              : "text-[#4A5C52] hover:bg-[#F4FAF0]"
          }`}
        >
          <Type className="w-4 h-4" />
          Home &amp; Footer Copy
        </button>
      </div>

      {loading ? (
        <div className="rounded-3xl bg-white border border-[#E3EFE0] p-10 text-center text-sm text-[#64748B]">
          Loading website settings...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* TAB 1: BRAND IDENTITY & CONTACT */}
          {activeTab === "brand" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft p-6 space-y-4">
                <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#1E873C]" />
                  Platform Brand Identity
                </h2>

                <div>
                  <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                    Platform / Website Name
                  </label>
                  <input
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                    Subtitle / Tagline
                  </label>
                  <input
                    value={brandTagline}
                    onChange={(e) => setBrandTagline(e.target.value)}
                    className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="text-xs font-extrabold text-[#16212E] block">
                    Platform Logo (Upload PNG/JPG/WebP or paste URL)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold cursor-pointer transition">
                      <ImagePlus className="w-4 h-4" />
                      Upload Logo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={(e) => readImageFile(e, setLogoUrl)}
                        className="hidden"
                      />
                    </label>
                    {logoUrl && (
                      <div className="flex items-center gap-2">
                        <img
                          src={logoUrl}
                          alt="Platform logo"
                          className="h-10 w-auto rounded-lg border border-[#DCEAD5] bg-white p-1 object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setLogoUrl("")}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                          title="Reset logo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://... or /images/rakvih-mark.svg"
                    className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2 text-xs focus:outline-none focus:border-[#2E9240] focus:bg-white"
                  />
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft p-6 space-y-4">
                <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#1E873C]" />
                  Public Contact Information
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                      Support Email
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                    Office Address
                  </label>
                  <input
                    value={officeAddress}
                    onChange={(e) => setOfficeAddress(e.target.value)}
                    className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                    Business Hours
                  </label>
                  <input
                    value={businessHours}
                    onChange={(e) => setBusinessHours(e.target.value)}
                    className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOME HERO BANNERS (DESKTOP & MOBILE UPLOADS) */}
          {activeTab === "banners" && (
            <div className="space-y-5">
              {slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#EDF4EA] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="size-7 rounded-lg bg-[#103D2B] text-white text-xs font-extrabold flex items-center justify-center">
                        0{idx + 1}
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#16212E]">
                        Hero Banner Slide {idx + 1}
                      </h3>
                    </div>
                  </div>

                  {/* Desktop & Mobile Banner Image Uploads */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Desktop Banner */}
                    <div className="rounded-2xl border border-[#DCEAD5] bg-[#FAFDF8] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
                          <Monitor className="w-4 h-4 text-[#1E873C]" />
                          Desktop Banner (16:10 landscape)
                        </span>
                        <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-[11px] font-extrabold cursor-pointer transition">
                          <ImagePlus className="w-3.5 h-3.5" />
                          Upload Desktop
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                              readImageFile(e, (url) => updateSlide(idx, { desktopImage: url }))
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
                      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-white border border-[#E3EFE0] flex items-center justify-center">
                        {slide.desktopImage ? (
                          <img
                            src={slide.desktopImage}
                            alt={`Desktop slide ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-xs text-[#8AA092]">No desktop image</span>
                        )}
                      </div>
                      <input
                        value={slide.desktopImage}
                        onChange={(e) => updateSlide(idx, { desktopImage: e.target.value })}
                        placeholder="Image path or URL"
                        className="w-full rounded-xl border border-[#DCEAD5] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>

                    {/* Mobile Banner */}
                    <div className="rounded-2xl border border-[#DCEAD5] bg-[#FAFDF8] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-[#1E873C]" />
                          Mobile Banner (phones &amp; tablets)
                        </span>
                        <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-[11px] font-extrabold cursor-pointer transition">
                          <ImagePlus className="w-3.5 h-3.5" />
                          Upload Mobile
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                              readImageFile(e, (url) => updateSlide(idx, { mobileImage: url }))
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
                      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-white border border-[#E3EFE0] flex items-center justify-center">
                        {slide.mobileImage ? (
                          <img
                            src={slide.mobileImage}
                            alt={`Mobile slide ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-xs text-[#8AA092]">No mobile image</span>
                        )}
                      </div>
                      <input
                        value={slide.mobileImage}
                        onChange={(e) => updateSlide(idx, { mobileImage: e.target.value })}
                        placeholder="Image path or URL"
                        className="w-full rounded-xl border border-[#DCEAD5] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>
                  </div>

                  {/* Slide Text Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[11px] font-extrabold text-[#5A6B62] block mb-1">
                        Top Badge
                      </label>
                      <input
                        value={slide.badge}
                        onChange={(e) => updateSlide(idx, { badge: e.target.value })}
                        className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-[#5A6B62] block mb-1">
                        Headline Start
                      </label>
                      <input
                        value={slide.titlePrefix}
                        onChange={(e) => updateSlide(idx, { titlePrefix: e.target.value })}
                        className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-[#5A6B62] block mb-1">
                        Green Highlight Word
                      </label>
                      <input
                        value={slide.titleHighlight}
                        onChange={(e) => updateSlide(idx, { titleHighlight: e.target.value })}
                        className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-[#5A6B62] block mb-1">
                        Gold Accent Word
                      </label>
                      <input
                        value={slide.titleGold}
                        onChange={(e) => updateSlide(idx, { titleGold: e.target.value })}
                        className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-4">
                      <label className="text-[11px] font-extrabold text-[#5A6B62] block mb-1">
                        Slide Subtitle
                      </label>
                      <textarea
                        rows={2}
                        value={slide.subtitle}
                        onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                        className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#2E9240]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: HOME & FOOTER COPY */}
          {activeTab === "content" && (
            <div className="rounded-3xl bg-white border border-[#E3EFE0] shadow-soft p-6 space-y-4 max-w-3xl">
              <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
                <Type className="w-4 h-4 text-[#1E873C]" />
                Homepage CTA &amp; Footer Content
              </h2>

              <div>
                <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                  Bottom CTA Headline
                </label>
                <input
                  value={homeContent.ctaHeadline}
                  onChange={(e) =>
                    setHomeContent((p) => ({ ...p, ctaHeadline: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                  Bottom CTA Subtitle
                </label>
                <textarea
                  rows={2}
                  value={homeContent.ctaSubtitle}
                  onChange={(e) =>
                    setHomeContent((p) => ({ ...p, ctaSubtitle: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                  Footer Brand Description
                </label>
                <textarea
                  rows={3}
                  value={homeContent.footerTagline}
                  onChange={(e) =>
                    setHomeContent((p) => ({ ...p, footerTagline: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#2E9240] focus:bg-white"
                />
              </div>
            </div>
          )}

          {/* STICKY SAVE BAR */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving||loadFailed}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#2E9240] to-[#39A94B] hover:brightness-105 px-7 py-3.5 text-sm font-extrabold text-white shadow-md disabled:opacity-60 transition"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving Changes..." : "Save Website Settings"}
            </button>
          </div>
        </form>
      )}
    </>}
    </div>
  );
}
