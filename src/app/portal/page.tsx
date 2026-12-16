"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Monitor,
  Smartphone,
  ChefHat,
  Tv,
  Tablet,
  Globe,
  QrCode,
  MapPin,
  ArrowUpRight,
  Copy,
  Check,
  Users,
  LogOut,
  Activity,
  LifeBuoy,
} from "lucide-react";

import { staffCanOpen } from "@/lib/access";
import { usePos } from "@/context/PosContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { hasModuleAccess, PlanModuleId } from "@/lib/planFeatures";

type PortalTab = "all" | "management" | "floor" | "customer";

interface ClientPortalCard {
  id: string;
  moduleId?: PlanModuleId;
  title: string;
  category: Exclude<PortalTab, "all">;
  href: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  openInNewTab?: boolean;
}

export default function ClientPortalHubPage() {
  const router = useRouter();
  const { authProfile, currentBrandOutlet, tables } = usePos();
  const [activeTab, setActiveTab] = useState<PortalTab>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const outlet = currentBrandOutlet;
  const slug = outlet?.slug || "restaurant";

  const firstTableId = tables[0]?.id || "t-1";

  const allPortals: ClientPortalCard[] = useMemo(
    () => [
      {
        id: "owner",
        moduleId: "owner",
        title: "Owner dashboard",
        category: "management",
        href: "/owner",
        description: "Manage menus, staff and reports.",
        icon: LayoutDashboard,
      },
      {
        id: "pos",
        moduleId: "pos",
        title: "POS billing",
        category: "management",
        href: "/pos",
        description: "Take orders and settle bills.",
        icon: Monitor,
      },
      {
        id: "owner-mobile",
        moduleId: "owner_mobile",
        title: "Owner mobile",
        category: "management",
        href: "/owner-mobile",
        description: "Check sales and alerts on your phone.",
        icon: Activity,
      },
      {
        id: "captain",
        moduleId: "captain",
        title: "Waiter app",
        category: "floor",
        href: "/captain",
        description: "Take orders at the table.",
        icon: Smartphone,
      },
      {
        id: "kds",
        moduleId: "kds",
        title: "Kitchen display",
        category: "floor",
        href: "/kds",
        description: "Track tickets and mark dishes ready.",
        icon: ChefHat,
        openInNewTab: true,
      },
      {
        id: "token",
        moduleId: "token",
        title: "Pickup screen",
        category: "floor",
        href: "/token-display",
        description: "Show guests which orders are ready.",
        icon: Tv,
        openInNewTab: true,
      },
      {
        id: "kiosk",
        moduleId: "kiosk",
        title: "Self-order kiosk",
        category: "floor",
        href: "/kiosk",
        description: "Let guests order on a touchscreen.",
        icon: Tablet,
        openInNewTab: true,
      },
      {
        id: "storefront",
        moduleId: "storefront",
        title: "Restaurant website",
        category: "customer",
        href: `/r/${slug}`,
        description: "View your public menu and website.",
        icon: Globe,
        openInNewTab: true,
      },
      {
        id: "qr-table",
        moduleId: "qr",
        title: "QR ordering",
        category: "customer",
        href: `/table/${firstTableId}`,
        description: "Open the first table’s menu.",
        icon: QrCode,
        openInNewTab: true,
      },
      {
        id: "support",
        title: "Support",
        category: "management",
        href: "/owner/support",
        description: "Get help and track requests.",
        icon: LifeBuoy,
      },
    ],
    [firstTableId, slug]
  );

  // STRICT PACKAGE GATING: Only display modules included in this restaurant's purchased package / add-ons
  const purchasedPortals = useMemo(
    () => allPortals.filter((p) => (authProfile?.role !== "staff" || staffCanOpen(authProfile.staffRole,p.href)) && (!p.moduleId || hasModuleAccess(outlet, p.moduleId))),
    [allPortals, outlet, authProfile]
  );

  const allTabs: { id: PortalTab; label: string; count: number }[] = [
    { id: "all", label: "All apps", count: purchasedPortals.length },
    {
      id: "management",
      label: "Manage",
      count: purchasedPortals.filter((p) => p.category === "management").length,
    },
    {
      id: "floor",
      label: "Service",
      count: purchasedPortals.filter((p) => p.category === "floor").length,
    },
    {
      id: "customer",
      label: "Guests",
      count: purchasedPortals.filter((p) => p.category === "customer").length,
    },
  ];
  const tabs = allTabs.filter((t) => t.id === "all" || t.count > 0);

  const visiblePortals =
    activeTab === "all"
      ? purchasedPortals
      : purchasedPortals.filter((p) => p.category === activeTab);

  const handleCopy = async (id: string, href: string) => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${href}` : href;
    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      window.prompt("Copy this link", fullUrl);
      return;
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="app-hub min-h-[100svh] bg-[#f4f7ef] text-[#123527]">
      <header className="hub-banner relative isolate overflow-hidden px-4 pb-20 pt-6 text-white sm:px-8 sm:pt-9">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {outlet?.websiteConfig?.logoUrl ? (
                <img
                  src={outlet.websiteConfig.logoUrl}
                  alt={outlet.brandName}
                  className="size-12 sm:size-14 shrink-0 rounded-2xl bg-white object-contain p-1.5 shadow-md"
                />
              ) : (
                <div className="size-12 sm:size-14 shrink-0 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center text-base sm:text-lg font-extrabold shadow-md">
                  {(outlet?.brandName || "R")
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join("") || "R"}
                </div>
              )}
              <div className="min-w-0">
                <p className="break-words text-lg sm:text-xl font-extrabold tracking-tight">
                  {outlet?.brandName || "Restaurant"}
                </p>
                {outlet && (
                  <p className="mt-0.5 flex items-start gap-1 break-words text-xs sm:text-sm text-green-100/85">
                    <MapPin size={14} className="mt-0.5 shrink-0" />
                    <span className="min-w-0">
                      {[outlet.outletName, outlet.city].filter(Boolean).join(" · ")}
                    </span>
                  </p>
                )}
              </div>
            </div>
            <button onClick={handleSignOut} disabled={signingOut}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-bold transition hover:bg-white/20">
              <LogOut size={16}/>{signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-between gap-3 sm:mt-12">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Your <em className="font-serif font-normal text-[#cbffa7]">apps</em></h1>
            {authProfile?.role === "owner" && (
              <Link href="/owner/staff" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold hover:underline">
                <Users size={17}/>Manage staff
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="relative mx-auto -mt-12 max-w-[1216px] px-4 pb-12 sm:px-8">
        {tabs.length > 1 && (
          <div role="group" aria-label="Filter apps" className="mb-5 flex rounded-[1.4rem] border border-green-950/5 bg-white p-1.5 shadow-lg shadow-green-950/5 sm:w-fit">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)} aria-pressed={activeTab === t.id}
                className="min-h-11 flex-1 whitespace-nowrap rounded-2xl px-1 text-xs font-bold transition-colors hover:bg-green-50 aria-pressed:bg-[#103d2b] aria-pressed:text-white sm:px-6 sm:text-sm">
                {t.label}
              </button>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {visiblePortals.map(({id,title,description,href,openInNewTab,icon:Icon},index) => (
            <article key={id} data-app={id} className="hub-card group relative flex items-center rounded-3xl border border-green-950/5 shadow-sm"
              style={{animationDelay: index*45+"ms"}}>
              <Link href={href} target={openInNewTab ? "_blank" : undefined} rel={openInNewTab ? "noopener" : undefined}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-3xl py-5 pl-4 pr-1 sm:block sm:p-6">
                <span className="hub-icon grid size-12 shrink-0 place-items-center rounded-2xl sm:size-14">
                  <Icon className="size-6 sm:size-7"/>
                </span>
                <div className="min-w-0 sm:mt-7">
                  <h2 className="flex items-center gap-2 font-extrabold tracking-tight sm:text-xl">
                    {title}<ArrowUpRight size={17} className="shrink-0 transition-transform motion-safe:group-hover:rotate-45"/>
                  </h2>
                  <p className="mt-1 text-xs leading-5 opacity-80 sm:text-sm">{description}</p>
                </div>
              </Link>
              <button onClick={() => handleCopy(id,href)} aria-label={copiedId === id ? "Link copied" : "Copy link for "+title}
                title="Copy link" className="mr-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-black/5 sm:absolute sm:right-3 sm:top-4">
                {copiedId === id ? <Check size={18}/> : <Copy size={16}/>}
              </button>
            </article>
          ))}
        </div>
        {visiblePortals.length === 0 && <p className="rounded-2xl bg-white p-6 text-sm">
          {authProfile ? "No apps available. Ask your manager to check your access." : "Loading apps…"}
        </p>}
      </main>
    </div>
  );
}
