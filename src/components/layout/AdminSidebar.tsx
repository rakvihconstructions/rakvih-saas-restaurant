"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, Search, Bell, Crown, ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { usePos } from "@/context/PosContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

export interface SidebarNavGroup {
  title: string;
  items: SidebarNavItem[];
}

interface AdminSidebarProps {
  brandTitle: string;
  brandSubtitle: string;
  groups: SidebarNavGroup[];
  headerSlot?: React.ReactNode;
  headerRight?: React.ReactNode;
  userName: string;
  userRole: string;
  children: React.ReactNode;
}

export function AdminSidebar({
  brandTitle,
  brandSubtitle,
  groups,
  headerSlot,
  headerRight,
  userName,
  userRole,
  children,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { authProfile, outletAccess } = usePos();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName = authProfile?.fullName || userName;
  const displayRole =
    authProfile?.role === "super_admin"
      ? "Super Admin"
      : authProfile?.role === "owner"
        ? "Restaurant Owner"
        : authProfile?.role === "staff"
          ? "Staff"
          : userRole;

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

  const navContent = (
    <div className="flex flex-col h-full bg-white text-[#1A2E22] relative overflow-hidden">
      {/* Subtle botanical leaf accent in top-right of sidebar matching reference */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle, #DFF4CE 0%, rgba(223,244,206,0) 70%)",
        }}
      />

      {/* Brand Header (Stacked layout so Rakvih Software logo & console title are both 100% visible) */}
      <div className="px-4 py-3.5 border-b border-[#EDF5E8] shrink-0 relative z-10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo variant="light" size="sm" subtitle="Restaurant SaaS OS" />
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-xl text-[#4B6355] hover:bg-[#ECF9E6] shrink-0"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-2.5 py-1.5 rounded-xl bg-[#F4FBF0] border border-[#E2F0DA] leading-tight">
          <p className="text-xs font-extrabold text-[#16212E] truncate">{brandTitle}</p>
          {brandSubtitle && (
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#2E9240] truncate mt-0.5">
              {brandSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* Optional Outlet Selector or Quick Status */}
      {headerSlot && (
        <div className="px-4 py-3 border-b border-[#EDF5E8] bg-[#FAFDF7] relative z-10">
          {headerSlot}
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5 relative z-10">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-[#8AA092]">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isRoot = item.href === "/super-admin" || item.href === "/owner";
                const active = isRoot ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition ${
                      active
                        ? "bg-[#ECF9E6] text-[#1E873C]"
                        : "text-[#4A5C52] hover:bg-[#F5FBF1] hover:text-[#1A2E22]"
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-[#1E873C]" : "text-[#6D8276]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          active
                            ? "bg-[#1EA84B] text-white"
                            : "bg-[#1EA84B] text-white"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Plan / Trial Status Card */}
      <div className="px-3.5 pb-3 shrink-0 relative z-10">
        <div className="rounded-2xl bg-[#F7FCF4] border border-[#E2F2DA] p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#1A2E22] flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-[#F5B025] shrink-0" />
              <span>{outletAccess?.isTrial ? "30-Day Trial" : "Active Plan"}</span>
            </p>
            <p className="text-[10px] font-semibold text-[#7A9183] mt-0.5">
              {outletAccess?.daysRemaining !== null && outletAccess?.daysRemaining !== undefined
                ? `${outletAccess.daysRemaining} days remaining`
                : "Platform Access"}
            </p>
          </div>
          <Link
            href="/pricing"
            className="px-2.5 py-1 rounded-full bg-white border border-[#C6E8B8] text-[#1E873C] hover:bg-[#ECF9E6] text-[10px] font-extrabold transition shrink-0"
          >
            Upgrade
          </Link>
        </div>
      </div>

      {/* Account Footer */}
      <div className="p-3.5 border-t border-[#EDF5E8] shrink-0 bg-white relative z-10">
        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#52B778] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#1A2E22] truncate">{displayName}</p>
              <p className="text-[11px] text-[#7A9183] truncate">{displayRole}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            className="p-2 rounded-xl text-[#6D8276] hover:text-[#1A2E22] hover:bg-[#ECF9E6] transition shrink-0 disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FCF5] text-[#16212E] relative overflow-x-clip">
      {/* Subtle pastel leaf background accents matching reference */}
      <div
        className="pointer-events-none fixed top-0 right-0 w-[420px] h-[420px] opacity-45 z-0"
        style={{
          background:
            "radial-gradient(circle at top right, #E2F5D1 0%, rgba(226,245,209,0) 68%)",
        }}
      />

      {/* Desktop Fixed Sidebar (stays pinned at viewport top on scroll) */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 border-r border-[#EAF3E4] bg-white z-30">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1A2E22]/25 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-elevated z-10">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content Area (offset by fixed sidebar width on desktop) */}
      <div className="lg:pl-64 min-h-screen flex flex-col relative z-10">
        {/* Top Bar (Desktop + Mobile, Matching Reference Image) */}
        <header className="sticky top-0 z-30 h-16 bg-[#FBFDF9]/90 backdrop-blur-md border-b border-[#EAF3E4] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-full bg-[#ECF9E6] text-[#1E873C] hover:bg-[#DFF3D6]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-[#8AA092] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search orders, customers, or menu items..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#E5EFE0] text-xs sm:text-sm text-[#16212E] placeholder:text-[#8AA092] focus:outline-none focus:border-[#43B856]"
              />
            </div>

            <span className="sm:hidden text-sm font-extrabold text-[#16212E] truncate">
              {brandTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerRight}
            <button
              type="button"
              aria-label="Notifications"
              className="relative p-2 rounded-full bg-white border border-[#E5EFE0] text-[#4A5C52] hover:bg-[#ECF9E6] hover:text-[#1E873C] transition"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F5B025]" />
            </button>
            <div className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border border-[#E5EFE0]">
              <span className="w-7 h-7 rounded-full bg-[#52B778] text-white flex items-center justify-center text-xs font-extrabold">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-xs font-bold text-[#1A2E22]">{displayName.split(" ")[0]}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8AA092]" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
