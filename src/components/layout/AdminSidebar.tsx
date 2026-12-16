"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  Search,
  Bell,
  Crown,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { PlatformLogo } from "@/components/ui/PlatformLogo";
import { usePos } from "@/context/PosContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  links?: { label: string; href: string }[];
}

export interface SidebarNavGroup {
  title: string;
  items: SidebarNavItem[];
}

export interface AdminNotificationItem {
  label: string;
  count: number;
  href: string;
  tone?: "amber" | "emerald" | "purple" | "blue";
}

interface AdminSidebarProps {
  platformBrand?: boolean;
  restaurantLogo?: string;
  brandTitle: string;
  brandSubtitle: string;
  groups: SidebarNavGroup[];
  notifications?: AdminNotificationItem[];
  headerSlot?: React.ReactNode;
  headerRight?: React.ReactNode;
  userName: string;
  userRole: string;
  children: React.ReactNode;
}

export function AdminSidebar({
  platformBrand = false,
  restaurantLogo,
  brandTitle,
  brandSubtitle,
  groups,
  notifications = [],
  headerSlot,
  headerRight,
  userName,
  userRole,
  children,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { authProfile, outletAccess } = usePos();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = groups
      .flatMap((group) => group.items)
      .find((item) => item.links?.some((link) => link.href === pathname));
    if (section) setExpanded(section.href);
  }, [pathname, groups]);

  useEffect(() => {
    if (!notifOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [notifOpen]);

  const activeNotifications = notifications.filter((n) => n.count > 0);
  const totalNotifications = activeNotifications.reduce((sum, n) => sum + n.count, 0);

  const displayName = authProfile?.fullName || userName;
  const displayRole =
    authProfile?.role === "super_admin"
      ? "Super Admin"
      : authProfile?.role === "owner"
        ? "Restaurant Owner"
        : authProfile?.role === "staff"
          ? "Staff"
          : userRole;

  const brandInitials =
    brandTitle
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "R";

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
      {/* Subtle botanical leaf accent in top-right of sidebar */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle, #DFF4CE 0%, rgba(223,244,206,0) 70%)",
        }}
      />

      <div className="relative z-10 shrink-0 border-b border-[#EDF5E8] p-3">
        <div
          className={
            platformBrand
              ? "admin-brand-surface relative rounded-2xl py-3"
              : "space-y-2"
          }
        >
          {platformBrand ? (
            <Link
              href="/super-admin"
              onClick={() => setMobileOpen(false)}
              className="flex flex-col items-center gap-2 pr-7 lg:pr-0"
            >
              <PlatformLogo compact />
              <span className="border-t border-white/15 pt-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#c3efa9]">
                {brandSubtitle}
              </span>
            </Link>
          ) : (
            <Link
              href="/owner"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-[#E2F0DA] bg-[#F4FBF0] p-2.5 leading-tight pr-9 lg:pr-2.5 transition hover:border-[#C5E4B6]"
            >
              {restaurantLogo ? (
                <img
                  className="size-12 shrink-0 rounded-xl bg-white object-contain p-1 shadow-sm border border-[#E6F1DF]"
                  src={restaurantLogo}
                  alt={brandTitle}
                />
              ) : (
                <div className="size-11 shrink-0 rounded-xl bg-gradient-to-br from-[#2E9240] to-[#1A6329] text-white flex items-center justify-center text-sm font-extrabold shadow-sm">
                  {brandInitials}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#16212E] break-words">
                  {brandTitle}
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#2E9240] break-words">
                  {brandSubtitle}
                </p>
              </div>
            </Link>
          )}
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className={`absolute rounded-full p-2 lg:hidden ${
              platformBrand
                ? "top-1 right-1 bg-white/10 text-white"
                : "top-3 right-3 text-[#4B6355]"
            }`}
          >
            <X size={18} />
          </button>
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
                if (item.links) {
                  const open = expanded === item.href;
                  return (
                    <div key={item.href}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpanded(open ? null : item.href)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition ${
                          active || open
                            ? "bg-[#ecf9e6] text-[#196630]"
                            : "text-[#4A5C52] hover:bg-[#F5FBF1]"
                        }`}
                      >
                        <Icon className="size-4" />
                        {item.label}
                        <ChevronDown
                          className={`ml-auto size-4 motion-safe:transition-transform ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {open && (
                        <div className="ml-5 mt-1 border-l border-green-900/15 pl-2">
                          {item.links.map((link) => (
                            <Link
                              href={link.href}
                              key={link.href}
                              onClick={() => setMobileOpen(false)}
                              aria-current={pathname === link.href ? "page" : undefined}
                              className="flex min-h-11 items-center rounded-xl px-3 text-[13px] font-bold text-[#506454] hover:bg-green-50 aria-[current=page]:bg-[#103d2b] aria-[current=page]:text-white"
                            >
                              {link.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }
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
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#1EA84B] text-white">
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

      {/* Plan Status Card — shown ONLY for Restaurant Owner panels, never Super Admin */}
      {!platformBrand && (
        <div className="px-3.5 pb-3 shrink-0 relative z-10">
          <div className="rounded-2xl bg-[#F7FCF4] border border-[#E2F2DA] p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#1A2E22] flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#F5B025] shrink-0" />
                <span>{outletAccess?.isTrial ? "Trial Plan" : "Active Plan"}</span>
              </p>
              <p className="text-[10px] font-semibold text-[#7A9183] mt-0.5">
                {outletAccess?.daysRemaining !== null && outletAccess?.daysRemaining !== undefined
                  ? `${outletAccess.daysRemaining} days remaining`
                  : "Subscription Active"}
              </p>
            </div>
            <Link
              href="/owner/plan"
              onClick={() => setMobileOpen(false)}
              className="px-2.5 py-1 rounded-full bg-white border border-[#C6E8B8] text-[#1E873C] hover:bg-[#ECF9E6] text-[10px] font-extrabold transition shrink-0"
            >
              Plan &amp; Add-ons
            </Link>
          </div>
        </div>
      )}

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

  const toneBadgeClass = (tone?: AdminNotificationItem["tone"]) => {
    if (tone === "purple") return "bg-purple-100 text-purple-700";
    if (tone === "blue") return "bg-blue-100 text-blue-700";
    if (tone === "emerald") return "bg-emerald-100 text-emerald-700";
    return "bg-amber-100 text-amber-800";
  };

  return (
    <div className="min-h-screen bg-[#F8FCF5] text-[#16212E] relative overflow-x-clip">
      <div
        className="pointer-events-none fixed top-0 right-0 w-[420px] h-[420px] opacity-45 z-0"
        style={{
          background:
            "radial-gradient(circle at top right, #E2F5D1 0%, rgba(226,245,209,0) 68%)",
        }}
      />

      {/* Desktop Fixed Sidebar */}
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

      {/* Main Content Area */}
      <div className="lg:pl-64 min-h-screen flex flex-col relative z-10">
        <header className="sticky top-0 z-30 h-16 bg-[#FBFDF9]/90 backdrop-blur-md border-b border-[#EAF3E4] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-full bg-[#ECF9E6] text-[#1E873C] hover:bg-[#DFF3D6]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden lg:block">
              <Search className="w-4 h-4 text-[#8AA092] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={
                  platformBrand
                    ? "Search outlets, requests, or tickets..."
                    : "Search orders, customers, or menu items..."
                }
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#E5EFE0] text-xs sm:text-sm text-[#16212E] placeholder:text-[#8AA092] focus:outline-none focus:border-[#43B856]"
              />
            </div>

            {platformBrand ? (
              <Link
                href="/super-admin"
                className="admin-brand-surface flex min-w-0 items-center justify-center rounded-xl px-3 py-1 lg:hidden"
              >
                <PlatformLogo compact />
              </Link>
            ) : (
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                {restaurantLogo ? (
                  <img
                    src={restaurantLogo}
                    className="size-8 shrink-0 rounded-lg bg-white object-contain border border-[#E5EFE0] p-0.5"
                    alt={brandTitle}
                  />
                ) : (
                  <span className="size-8 shrink-0 rounded-lg bg-[#2E9240] text-white text-[11px] font-extrabold flex items-center justify-center">
                    {brandInitials}
                  </span>
                )}
                <span className="truncate text-sm font-extrabold text-[#16212E]">
                  {brandTitle}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerRight}

            {/* Live Notification Bell with Numeric Badge + Interactive Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-label={`Notifications${totalNotifications > 0 ? ` (${totalNotifications} pending)` : ""}`}
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((v) => !v)}
                className={`relative p-2 rounded-full border transition ${
                  notifOpen
                    ? "bg-[#ECF9E6] border-[#9CD88F] text-[#1E873C]"
                    : "bg-white border-[#E5EFE0] text-[#4A5C52] hover:bg-[#ECF9E6] hover:text-[#1E873C]"
                }`}
              >
                <Bell className="w-4 h-4" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white tabular-nums">
                    {totalNotifications > 99 ? "99+" : totalNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white border border-[#DCEAD5] shadow-elevated overflow-hidden z-50">
                  <div className="px-4 py-3 bg-[#F6FBF2] border-b border-[#E5EFE0] flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A3A2A]">
                      Notifications
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#1E873C] text-white text-[10px] font-extrabold tabular-nums">
                      {totalNotifications} pending
                    </span>
                  </div>

                  {activeNotifications.length === 0 ? (
                    <div className="p-6 text-center space-y-1.5">
                      <CheckCircle2 className="w-6 h-6 text-[#1E873C] mx-auto" />
                      <p className="text-xs font-extrabold text-[#16212E]">All caught up!</p>
                      <p className="text-[11px] text-[#64748B]">
                        No new requests or pending items right now.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F0F5EE] max-h-80 overflow-y-auto">
                      {activeNotifications.map((item) => (
                        <Link
                          key={item.href + item.label}
                          href={item.href}
                          onClick={() => setNotifOpen(false)}
                          className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F7FCF4] transition"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#16212E] truncate">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-[#64748B] mt-0.5">
                              Click to review and respond
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${toneBadgeClass(
                                item.tone,
                              )}`}
                            >
                              {item.count}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#8AA092]" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border border-[#E5EFE0]">
              <span className="w-7 h-7 rounded-full bg-[#52B778] text-white flex items-center justify-center text-xs font-extrabold">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-xs font-bold text-[#1A2E22]">
                {displayName.split(" ")[0]}
              </span>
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
