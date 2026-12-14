"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Building2, ArrowRight, AlertCircle, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { usePos } from "@/context/PosContext";
import { BRAND_APPEARANCE_BY_SLUG } from "@/data/tenantMenus";
import { BRAND_THEMES } from "@/lib/brandThemes";

const WORKSPACES = [
  { label: "Client Workspace Hub — All 9 Portals (/portal)", route: "/portal" },
  { label: "Restaurant Owner / Manager (/owner)", route: "/owner" },
  { label: "POS Cashier Terminal (/pos)", route: "/pos" },
  { label: "Waiter Captain App (/captain)", route: "/captain" },
  { label: "Kitchen Display (/kds)", route: "/kds" },
  { label: "Platform Super Admin (/super-admin)", route: "/super-admin" },
];

export default function LoginPage() {
  const router = useRouter();
  const { brandOutlets, setActiveBrandId } = usePos();

  const [workspace, setWorkspace] = useState("/portal");
  const [outletSlug, setOutletSlug] = useState("spice-route");
  const [accessKey, setAccessKey] = useState("spiceroute-hq");
  const [error, setError] = useState<string | null>(null);

  const isSuperAdmin = workspace === "/super-admin";

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSuperAdmin) {
      if (accessKey.trim().toLowerCase() !== "dinepulse-hq") {
        setError("Enter valid Super Admin workspace key (dinepulse-hq).");
        return;
      }
      router.push("/super-admin");
      return;
    }

    const matched = brandOutlets.find(
      (b) => b.slug.toLowerCase() === outletSlug.trim().toLowerCase()
    );
    if (!matched) {
      setError("No registered restaurant found with that Outlet Slug.");
      return;
    }
    if (matched.status === "suspended") {
      setError(`${matched.brandName} is currently suspended. Activate it in Super Admin first.`);
      return;
    }

    const expectedKey =
      matched.workspaceKey ||
      BRAND_APPEARANCE_BY_SLUG[matched.slug]?.contactHandle ||
      `${matched.slug}-hq`;
    if (accessKey.trim().toLowerCase() !== expectedKey.toLowerCase()) {
      setError(`Invalid workspace key for ${matched.brandName}. Expected: ${expectedKey}`);
      return;
    }

    setActiveBrandId(matched.id);
    router.push(workspace);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Login Form */}
        <div className="lg:col-span-7 space-y-5">
          <div className="text-center lg:text-left">
            <Link href="/" className="inline-block">
              <BrandLogo variant="light" size="lg" subtitle="Restaurant POS" />
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-950 mt-4">
              Sign in to your restaurant workspace
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Each registered brand signs in with its own Outlet Slug &amp; Workspace Key to load its private menu, theme, and POS.
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-elevated space-y-4"
          >
            {error && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Target Portal</label>
              <select
                value={workspace}
                onChange={(e) => {
                  const next = e.target.value;
                  setWorkspace(next);
                  setError(null);
                  if (next === "/super-admin") {
                    setAccessKey("dinepulse-hq");
                  } else {
                    const matchedOutlet = brandOutlets.find((b) => b.slug === outletSlug);
                    const key =
                      matchedOutlet?.workspaceKey ||
                      BRAND_APPEARANCE_BY_SLUG[outletSlug]?.contactHandle ||
                      `${outletSlug}-hq`;
                    setAccessKey(key);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:border-brand-500"
              >
                {WORKSPACES.map((w) => (
                  <option key={w.route} value={w.route}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            {!isSuperAdmin && (
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Restaurant Outlet Slug
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    value={outletSlug}
                    onChange={(e) => setOutletSlug(e.target.value)}
                    placeholder="e.g. spice-route or chai-and-toast"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {isSuperAdmin ? "Super Admin Workspace Key" : "Outlet Workspace Key"}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  value={accessKey}
                  onChange={(e) => setAccessKey(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-shimmer w-full py-3.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:from-[#2F9A42] hover:to-[#1F7732] text-white font-extrabold text-sm shadow-brand inline-flex items-center justify-center gap-2 transition"
            >
              <span>Enter Isolated Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right: Registered Brand Quick-Fill Directory */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-600" />
            <h2 className="text-sm font-extrabold text-ink-950">Registered Brand Logins</h2>
          </div>
          <p className="text-xs text-gray-500">
            Click any registered restaurant below to pre-fill its separate login and inspect its own menu, theme, and Owner Admin panel.
          </p>

          <div className="space-y-2.5">
            {brandOutlets.map((b) => {
              const appearance = BRAND_APPEARANCE_BY_SLUG[b.slug];
              const themeKey = b.theme || appearance?.theme || "crimson";
              const swatch = BRAND_THEMES[themeKey].swatch;
              const key = b.workspaceKey || appearance?.contactHandle || `${b.slug}-hq`;

              return (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => {
                    setWorkspace("/portal");
                    setOutletSlug(b.slug);
                    setAccessKey(key);
                    setError(null);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition hover:border-brand-300 ${
                    !isSuperAdmin && outletSlug === b.slug
                      ? "bg-brand-50/60 border-brand-400"
                      : "bg-gray-50/70 border-gray-200/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-extrabold text-xs text-ink-950">
                      <span className={`w-2.5 h-2.5 rounded-full ${swatch}`} />
                      {b.brandName}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-gray-200 text-gray-600">
                      {b.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 font-mono">
                    Slug: {b.slug} · Key: {key}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setWorkspace("/super-admin");
              setAccessKey("dinepulse-hq");
              setError(null);
            }}
            className="w-full p-3.5 rounded-2xl bg-[#ECE8FF] border border-[#D4CAFF] text-[#281E5D] text-left text-xs font-bold hover:bg-[#E1DAFF] transition"
          >
            <p className="font-extrabold">DinePulse HQ (Super Admin)</p>
            <p className="text-[11px] text-[#5B4EA6] font-mono mt-0.5">Key: dinepulse-hq</p>
          </button>
        </div>
      </div>
    </div>
  );
}
