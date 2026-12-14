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
  ShieldCheck,
  Sparkles,
  LogOut,
  Store,
  Layers,
  Activity,
  LifeBuoy,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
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
  deviceHint: string;
  accessLabel: string;
  accessTone: "amber" | "lavender" | "emerald" | "sky";
  iconBg: string;
  iconColor: string;
  liveMetric: string;
  icon: React.ComponentType<{ className?: string }>;
  openInNewTab?: boolean;
}

export default function ClientPortalHubPage() {
  const router = useRouter();
  const { authProfile, currentBrandOutlet, menuItems, tables, orders } = usePos();
  const [activeTab, setActiveTab] = useState<PortalTab>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const outlet = currentBrandOutlet;
  const slug = outlet?.slug || "restaurant";

  const activeKots = orders.filter((o) => o.status !== "cancelled" && o.kotStatus !== "bumped").length;
  const readyTokens = orders.filter((o) => o.kotStatus === "ready" && o.status !== "cancelled").length;
  const occupiedTables = tables.filter((t) => t.status !== "free").length;
  const latestOrderId = orders[0]?.id || "latest";
  const firstTableId = tables[0]?.id || "t-1";

  const allPortals: ClientPortalCard[] = useMemo(
    () => [
      {
        id: "owner",
        moduleId: "owner",
        title: "Owner Back-Office",
        category: "management",
        href: "/owner",
        description:
          "Manage menus, GST reports, staff access & logins, tables, and restaurant settings.",
        deviceHint: "Laptop / Desktop",
        accessLabel: "Owner Account",
        accessTone: "lavender",
        iconBg: "bg-[#E9E2FF]",
        iconColor: "text-[#5B3BD4]",
        liveMetric: `${menuItems.length} Menu Items`,
        icon: LayoutDashboard,
      },
      {
        id: "pos",
        moduleId: "pos",
        title: "POS Billing Terminal",
        category: "management",
        href: "/pos",
        description:
          "Fast cashier billing for Dine-In, Takeaway & Delivery with GST, split bills, offline queue, and thermal print.",
        deviceHint: "Counter PC / Touch POS",
        accessLabel: "Owner / Cashier Login",
        accessTone: "amber",
        iconBg: "bg-[#FFF1CC]",
        iconColor: "text-[#B46900]",
        liveMetric: `${orders.length} Orders Today`,
        icon: Monitor,
      },
      {
        id: "owner-mobile",
        moduleId: "owner_mobile",
        title: "Owner Mobile Pulse",
        category: "management",
        href: "/owner-mobile",
        description:
          "Real-time mobile sales pulse, live void/discount alerts, and instant outlet monitoring on your phone.",
        deviceHint: "Owner Mobile Phone",
        accessLabel: "Enterprise Mobile",
        accessTone: "lavender",
        iconBg: "bg-[#E9E2FF]",
        iconColor: "text-[#5B3BD4]",
        liveMetric: "Live Alerts Active",
        icon: Activity,
      },
      {
        id: "captain",
        moduleId: "captain",
        title: "Captain Waiter App",
        category: "floor",
        href: "/captain",
        description:
          "Tableside order punching, running-bill KOT additions, live food-ready alerts, and table settlement.",
        deviceHint: "Waiter Phone / Tablet",
        accessLabel: "Staff / Owner Access",
        accessTone: "amber",
        iconBg: "bg-[#D9F7E4]",
        iconColor: "text-[#1E873C]",
        liveMetric: `${occupiedTables}/${tables.length} Tables Active`,
        icon: Smartphone,
      },
      {
        id: "kds",
        moduleId: "kds",
        title: "Kitchen Display (KDS)",
        category: "floor",
        href: "/kds",
        description:
          "Live station-wise KOT queue with All-Day batch counts, prep progress bars, recall tickets, and chimes.",
        deviceHint: "Kitchen Screen / iPad",
        accessLabel: "Kitchen Terminal",
        accessTone: "sky",
        iconBg: "bg-[#DFF1FE]",
        iconColor: "text-[#0B6BA8]",
        liveMetric: `${activeKots} Live KOTs`,
        icon: ChefHat,
        openInNewTab: true,
      },
      {
        id: "token",
        moduleId: "token",
        title: "Token & Rider TV",
        category: "floor",
        href: "/token-display",
        description:
          "Lobby TV display showing preparation and pickup tokens without customer details.",
        deviceHint: "Lobby / Counter TV",
        accessLabel: "Counter Screen",
        accessTone: "sky",
        iconBg: "bg-[#E9E2FF]",
        iconColor: "text-[#5B3BD4]",
        liveMetric: `${readyTokens} Ready for Pickup`,
        icon: Tv,
        openInNewTab: true,
      },
      {
        id: "kiosk",
        moduleId: "kiosk",
        title: "Self-Order Kiosk",
        category: "floor",
        href: "/kiosk",
        description:
          "Touchscreen self-ordering for guests with Veg filter, combo customization, pay-at-counter checkout and auto-reset.",
        deviceHint: "Floor Stand Kiosk",
        accessLabel: "Kiosk Mode",
        accessTone: "sky",
        iconBg: "bg-[#FFF1CC]",
        iconColor: "text-[#B46900]",
        liveMetric: "Auto-Reset Ready",
        icon: Tablet,
        openInNewTab: true,
      },
      {
        id: "storefront",
        moduleId: "storefront",
        title: "Brand Website & Storefront",
        category: "customer",
        href: `/r/${slug}`,
        description:
          "Your branded restaurant website with direct zero-commission ordering, guest login, and table reservations.",
        deviceHint: "Customer Web & Mobile",
        accessLabel: "Public Guest Link",
        accessTone: "emerald",
        iconBg: "bg-[#D9F7E4]",
        iconColor: "text-[#1E873C]",
        liveMetric: `/r/${slug}`,
        icon: Globe,
        openInNewTab: true,
      },
      {
        id: "qr-table",
        moduleId: "qr",
        title: "QR Table Ordering",
        category: "customer",
        href: `/table/${firstTableId}`,
        description:
          "Scan-at-table digital menu allowing guests to order dishes, call a waiter, and request the bill.",
        deviceHint: "Table Tent QR Code",
        accessLabel: "Public Guest Scan",
        accessTone: "emerald",
        iconBg: "bg-[#DFF1FE]",
        iconColor: "text-[#0B6BA8]",
        liveMetric: `${tables.length} Table QRs Ready`,
        icon: QrCode,
        openInNewTab: true,
      },
      {
        id: "support",
        title: "Help & Support Desk",
        category: "management",
        href: "/support",
        description:
          "Raise printer, GST, or menu support tickets directly with your onboarding and support team.",
        deviceHint: "Any Device",
        accessLabel: "24×7 Support",
        accessTone: "emerald",
        iconBg: "bg-[#D9F7E4]",
        iconColor: "text-[#1E873C]",
        liveMetric: "Priority Queue",
        icon: LifeBuoy,
      },
    ],
    [activeKots, firstTableId, latestOrderId, menuItems.length, occupiedTables, orders.length, readyTokens, slug, tables.length]
  );

  // STRICT PACKAGE GATING: Only display modules included in this restaurant's purchased package / add-ons
  const purchasedPortals = useMemo(
    () => allPortals.filter((p) => (authProfile?.role !== "staff" || staffCanOpen(authProfile.staffRole,p.href)) && (!p.moduleId || hasModuleAccess(outlet, p.moduleId))),
    [allPortals, outlet, authProfile]
  );

  const allTabs: { id: PortalTab; label: string; count: number }[] = [
    { id: "all", label: "All My Apps", count: purchasedPortals.length },
    {
      id: "management",
      label: "Management & Billing",
      count: purchasedPortals.filter((p) => p.category === "management").length,
    },
    {
      id: "floor",
      label: "Floor & Kitchen Screens",
      count: purchasedPortals.filter((p) => p.category === "floor").length,
    },
    {
      id: "customer",
      label: "Customer & Online",
      count: purchasedPortals.filter((p) => p.category === "customer").length,
    },
  ];
  const tabs = allTabs.filter((t) => t.id === "all" || t.count > 0);

  const visiblePortals =
    activeTab === "all"
      ? purchasedPortals
      : purchasedPortals.filter((p) => p.category === activeTab);

  const handleCopy = (id: string, href: string) => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${href}` : href;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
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

  const accessBadgeStyles: Record<ClientPortalCard["accessTone"], string> = {
    lavender: "bg-[#F1ECFF] text-[#5239D4] border-[#DCD2FF]",
    amber: "bg-[#FFF6DB] text-[#A86200] border-[#F6DF9C]",
    sky: "bg-[#E8F5FE] text-[#0B6BA8] border-[#C4E4FA]",
    emerald: "bg-[#E8F8EC] text-[#1E873C] border-[#C1EBCB]",
  };

  return (
    <div className="min-h-screen bg-[#F8FCF5] text-[#16212E] flex flex-col">
      <header
        style={{
          background:
            "linear-gradient(135deg, #EDF9DE 0%, #F7FDF1 52%, #E8F6E8 100%)",
        }}
        className="border-b border-[#DFEDD4] relative overflow-hidden"
      >
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full opacity-60"
          style={{
            background: "radial-gradient(circle, #D4F1BC 0%, rgba(212,241,188,0) 70%)",
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BrandLogo
              variant="light"
              size="md"
              title={outlet?.brandName || "Restaurant Workspace"}
              subtitle={
                outlet
                  ? `${outlet.outletName} · ${outlet.city}`
                  : "Authorized Restaurant Portal"
              }
            />

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-white border border-[#D8EECD] text-[#1E873C] shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#F5B025]" />
                {outlet?.plan || "Active Plan"} · {purchasedPortals.length} Modules Active
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-red-50 border border-[#D8EECD] hover:border-red-200 text-xs font-extrabold text-[#1A3A2A] hover:text-red-700 shadow-xs transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-white text-[#1E873C] border border-[#D8EECD]">
                <Layers className="w-3.5 h-3.5" />
                {outlet?.plan || "Restaurant"} Package Launchpad
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-[#16212E]">
                All your active restaurant apps,{" "}
                <span className="text-[#2E9240]">one clean dashboard.</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#546B5D] max-w-2xl leading-relaxed">
                Every module included in your <strong>{outlet?.plan || "subscribed"}</strong> package is ready below. Open any screen directly or manage optional staff logins from your Owner Back-Office.
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-2xl bg-white border border-[#E2F0D9] shadow-soft p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6D8276]">Live KOTs</p>
                <p className="text-2xl font-extrabold text-[#16212E] mt-0.5">{activeKots}</p>
              </div>
              <div className="rounded-2xl bg-white border border-[#E2F0D9] shadow-soft p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6D8276]">Tables Busy</p>
                <p className="text-2xl font-extrabold text-[#1E873C] mt-0.5">
                  {occupiedTables}
                  <span className="text-xs font-bold text-[#7A9183]">/{tables.length}</span>
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#E2F0D9] shadow-soft p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6D8276]">Menu Items</p>
                <p className="text-2xl font-extrabold text-[#C47D0E] mt-0.5">{menuItems.length}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-6 pb-14 space-y-6 relative z-20">
        {tabs.length > 1 && (
          <div className="bg-white rounded-full p-1.5 border border-[#E2F0D9] shadow-soft flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition flex items-center gap-2 ${
                    active
                      ? "bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white shadow-brand"
                      : "text-[#4A5C52] hover:bg-[#ECF9E6] hover:text-[#1E873C]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      active ? "bg-white/25 text-white" : "bg-[#F2FAE6] text-[#1E873C]"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePortals.map((portal) => {
            const Icon = portal.icon;
            const isCopied = copiedId === portal.id;

            return (
              <div
                key={portal.id}
                className="group bg-white rounded-3xl border border-[#E6F1DF] shadow-soft hover:shadow-elevated hover:-translate-y-1 transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${portal.iconBg} ${portal.iconColor}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wide ${accessBadgeStyles[portal.accessTone]}`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {portal.accessLabel}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-[#16212E] tracking-tight">
                      {portal.title}
                    </h2>
                    <p className="text-xs text-[#64786C] mt-1.5 leading-relaxed">
                      {portal.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFF6EA] text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-[#16212E]">
                      <span className="w-2 h-2 rounded-full bg-[#2E9240]" />
                      {portal.liveMetric}
                    </span>
                    <span className="font-semibold text-[#7A9183]">{portal.deviceHint}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={portal.href}
                    target={portal.openInNewTab ? "_blank" : undefined}
                    className="flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-105 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition shadow-brand"
                  >
                    <span>Open App</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopy(portal.id, portal.href)}
                    title="Copy direct app link for counter/kitchen device"
                    className="p-2.5 rounded-full border border-[#DDECD3] bg-[#F7FCF4] hover:bg-[#ECF9E6] text-[#4A6B57] hover:text-[#1E873C] transition"
                  >
                    {isCopied ? (
                      <Check className="w-4 h-4 text-[#1E873C]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-3xl border border-[#E6F1DF] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#546B5D] shadow-xs">
          <div className="flex items-center gap-2.5">
            <Store className="w-4 h-4 shrink-0 text-[#2E9240]" />
            <span>
              Signed in as <strong className="text-[#16212E]">{outlet?.brandName || "Your Restaurant"}</strong> ({outlet?.plan || "Active Plan"}). Want to give separate logins to your cashier, captain, or kitchen staff? Manage them anytime in Staff &amp; Access.
            </span>
          </div>
          <Link
            href="/owner/staff"
            className="font-extrabold text-[#1E873C] hover:underline shrink-0"
          >
            Manage Staff Access →
          </Link>
        </div>
      </main>
    </div>
  );
}
