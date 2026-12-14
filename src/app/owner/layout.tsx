"use client";

import React from "react";
import Link from "next/link";
import {
  BarChart3,
  UtensilsCrossed,
  Grid,
  Package,
  Users,
  Tag,
  FileSpreadsheet,
  HeartHandshake,
  Settings,
  LayoutGrid,
  ClipboardList,
  ExternalLink,
} from "lucide-react";
import { AdminSidebar, SidebarNavGroup } from "@/components/layout/AdminSidebar";
import { usePos } from "@/context/PosContext";
import { hasModuleAccess } from "@/lib/planFeatures";

export default function OwnerPortalLayout({ children }: { children: React.ReactNode }) {
  const {
    brandOutlets,
    currentBrandOutlet,
    setActiveBrandId,
    inventory,
    orders,
    reservations,
  } = usePos();
  const lowStockCount = inventory.filter((i) => i.currentStock <= i.minThreshold).length;
  const activeOrdersCount = orders.filter((o) => {
    if (o.status === "completed" || o.status === "cancelled") return false;
    if (!currentBrandOutlet) return true;
    return (
      o.outletId === currentBrandOutlet.id ||
      o.outletSlug === currentBrandOutlet.slug ||
      (currentBrandOutlet.id === "bo-1" && o.outletId === "out-1")
    );
  }).length;

  const pendingResCount = reservations.filter(
    (r) =>
      r.status === "pending" &&
      (!currentBrandOutlet ||
        r.outletId === currentBrandOutlet.id ||
        r.outletSlug === currentBrandOutlet.slug)
  ).length;

  const hasInventory = hasModuleAccess(currentBrandOutlet, "inventory");
  const hasCoupons = hasModuleAccess(currentBrandOutlet, "coupons");
  const hasCrm = hasModuleAccess(currentBrandOutlet, "crm");
  const hasStorefront = hasModuleAccess(currentBrandOutlet, "storefront");

  const groups: SidebarNavGroup[] = [
    {
      title: "Overview",
      items: [
        { label: "Dashboard", href: "/owner", icon: BarChart3 },
        {
          label: "Live Orders",
          href: "/owner/orders",
          icon: ClipboardList,
          badge: activeOrdersCount || undefined,
        },
        { label: "Sales & GST Reports", href: "/owner/reports", icon: FileSpreadsheet },
      ],
    },
    {
      title: "Setup & Operations",
      items: [
        { label: "Menu & Pricing", href: "/owner/menu", icon: UtensilsCrossed },
        {
          label: "Tables & Reservations",
          href: "/owner/tables",
          icon: Grid,
          badge: pendingResCount || undefined,
        },
        {
          label: "Inventory & Wastage",
          href: "/owner/inventory",
          icon: Package,
          badge: hasInventory ? lowStockCount || undefined : "LOCKED",
        },
      ],
    },
    {
      title: "People & Growth",
      items: [
        { label: "Staff & Roles", href: "/owner/staff", icon: Users },
        {
          label: "Coupons & Offers",
          href: "/owner/coupons",
          icon: Tag,
          badge: hasCoupons ? undefined : "LOCKED",
        },
        {
          label: "CRM & Loyalty",
          href: "/owner/customers",
          icon: HeartHandshake,
          badge: hasCrm ? undefined : "LOCKED",
        },
        { label: "Website Studio & Settings", href: "/owner/settings", icon: Settings },
      ],
    },
  ];

  return (
    <AdminSidebar
      brandTitle={currentBrandOutlet?.brandName || "Spice Route"}
      brandSubtitle={currentBrandOutlet?.outletName || "Owner Back Office"}
      groups={groups}
      headerSlot={
        <div className="space-y-1">
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#6D8276]">
            Active Brand Workspace
          </label>
          <select
            value={currentBrandOutlet?.id || "bo-1"}
            onChange={(e) => setActiveBrandId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCEAD5] text-xs font-extrabold text-[#16212E] focus:outline-none focus:border-[#2E9240]"
          >
            {brandOutlets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.brandName} ({b.plan})
              </option>
            ))}
          </select>
        </div>
      }
      userName={`${currentBrandOutlet?.brandName || "Brand"} Admin`}
      userRole={`${currentBrandOutlet?.plan || "Enterprise"} · ${currentBrandOutlet?.city || "India"}`}
      headerRight={
        <div className="flex items-center gap-2">
          {currentBrandOutlet?.slug && hasStorefront && (
            <Link
              href={`/r/${currentBrandOutlet.slug}`}
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECF9E6] hover:bg-[#DCF2D1] border border-[#C6E8B8] text-xs font-extrabold text-[#1E873C] transition"
            >
              <span>Website</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          )}
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-xs font-extrabold text-brand-700 transition"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>All 9 Portals</span>
          </Link>
        </div>
      }
    >
      {children}

      {/* Floating WhatsApp Support / Chat Icon for Business Owners */}
      <a
        href={`https://wa.me/${(currentBrandOutlet?.websiteConfig?.whatsappNumber || "919845000000").replace(/\D/g, "") || "919845000000"}?text=${encodeURIComponent(
          `Hi RAKVIH Support, I need assistance with ${currentBrandOutlet?.brandName || "my restaurant"} (${currentBrandOutlet?.outletName || "Admin Panel"}).`
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-[0_12px_28px_-6px_rgba(37,211,102,0.6)] hover:scale-105 transition-all duration-200"
      >
        <span className="relative flex h-6 w-6 items-center justify-center">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white/40 opacity-75" />
          <svg
            viewBox="0 0 32 32"
            fill="currentColor"
            className="relative w-6 h-6"
            aria-hidden="true"
          >
            <path d="M16.002 3.2c-7.058 0-12.8 5.742-12.8 12.8 0 2.256.59 4.456 1.712 6.394L3.2 28.8l6.588-1.726A12.74 12.74 0 0016.002 28.8c7.058 0 12.8-5.742 12.8-12.8s-5.742-12.8-12.8-12.8zm7.484 18.084c-.314.884-1.832 1.69-2.526 1.794-.644.096-1.464.136-2.364-.148-.548-.174-1.252-.406-2.154-.796-3.792-1.638-6.268-5.46-6.458-5.714-.188-.252-1.54-2.05-1.54-3.91 0-1.862.976-2.776 1.322-3.154.346-.378.756-.472 1.008-.472.252 0 .504.002.724.014.232.012.544-.088.85.648.314.756 1.07 2.612 1.164 2.802.094.188.158.41.032.662-.126.252-.188.41-.378.63-.188.22-.398.492-.568.66-.188.188-.384.394-.166.772.22.378.976 1.61 2.096 2.608 1.44 1.284 2.654 1.682 3.032 1.872.378.188.598.158.818-.094.22-.252.944-1.102 1.196-1.48.252-.378.504-.314.85-.188.346.126 2.204 1.04 2.582 1.228.378.188.63.284.724.44.094.158.094.914-.22 1.798z" />
          </svg>
        </span>
        <span className="text-xs font-extrabold tracking-wide hidden sm:inline">WhatsApp Chat</span>
      </a>
    </AdminSidebar>
  );
}
