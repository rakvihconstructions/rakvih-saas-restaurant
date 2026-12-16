"use client";
import {OutletSwitcher} from "@/components/auth/OutletSwitcher";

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
  Sparkles,
} from "lucide-react";
import { AdminSidebar, SidebarNavGroup } from "@/components/layout/AdminSidebar";
import { usePos } from "@/context/PosContext";
import { hasModuleAccess } from "@/lib/planFeatures";

export default function OwnerPortalLayout({ children }: { children: React.ReactNode }) {
  const {
    authProfile,
    brandOutlets,
    currentBrandOutlet,
    setActiveBrandId,
    inventory,
    orders,
    reservations,
  } = usePos();
  const isStoreManager = authProfile?.role === "staff" && authProfile?.staffRole === "Store Manager";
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

  const groups: SidebarNavGroup[] = isStoreManager
    ? [
        {
          title: "Manager Operations",
          items: [
            { label: "Dashboard", href: "/owner", icon: BarChart3 },
            {
              label: "Live Orders",
              href: "/owner/orders",
              icon: ClipboardList,
              badge: activeOrdersCount || undefined,
            },
            { label: "Sales & GST Reports", href: "/owner/reports", icon: FileSpreadsheet },
            {
              label: "Tables & Reservations",
              href: "/owner/tables",
              icon: Grid,
              badge: pendingResCount || undefined,
            },
          ],
        },
      ]
    : [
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
            {
              label: "Menu & Pricing", href: "/owner/menu", icon: UtensilsCrossed,
              links: [
                { label: "Categories", href: "/owner/menu" },
                { label: "Subcategories", href: "/owner/menu/subcategories" },
                { label: "Add Menu Item", href: "/owner/menu/add" },
                { label: "Menu List", href: "/owner/menu/list" },
                { label: "Menu Stock", href: "/owner/menu/stock" },
              ],
            },
            {
              label: "Tables & Reservations",
              href: "/owner/tables",
              icon: Grid,
              badge: pendingResCount || undefined,
            },
            ...(hasInventory
              ? [
                  {
                    label: "Inventory & Wastage",
                    href: "/owner/inventory",
                    icon: Package,
                    badge: lowStockCount || undefined,
                  },
                ]
              : []),
          ],
        },
        {
          title: "People & Growth",
          items: [
            { label: "Staff & Roles", href: "/owner/staff", icon: Users },
            ...(hasCoupons
              ? [{ label: "Coupons & Offers", href: "/owner/coupons", icon: Tag }]
              : []),
            { label: "Customers", href: "/owner/customers", icon: Users },
            { label: "Operations", href: "/owner/operations", icon: ClipboardList },
            { label: "Plan & Add-ons", href: "/owner/plan", icon: Sparkles },
            { label: "Support", href: "/owner/support", icon: ClipboardList },
            { label: "Settings", href: "/owner/settings", icon: Settings },
          ],
        },
      ];

  return (
    <AdminSidebar
      restaurantLogo={currentBrandOutlet?.websiteConfig?.logoUrl}
      brandTitle={currentBrandOutlet?.brandName || "Restaurant Workspace"}
      brandSubtitle={currentBrandOutlet?.outletName || "Owner Back Office"}
      groups={groups}
      headerSlot={
        brandOutlets.length > 1 ? (
          <div className="space-y-1">
            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#6D8276]">
              Active Brand Workspace
            </label>
            <select
              value={currentBrandOutlet?.id || ""}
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
        ) : <OutletSwitcher/>
      }
      userName={`${currentBrandOutlet?.brandName || "Restaurant"} Admin`}
      userRole={`${currentBrandOutlet?.plan || "Core POS"} · ${currentBrandOutlet?.city || "India"}`}
      headerRight={
        <div className="flex items-center gap-2">
          {currentBrandOutlet?.slug && hasStorefront && currentBrandOutlet.websiteConfig?.published!==false && (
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
            <span>My Apps</span>
          </Link>
        </div>
      }
    >
      <div className="owner-workspace">{children}</div>

    </AdminSidebar>
  );
}
