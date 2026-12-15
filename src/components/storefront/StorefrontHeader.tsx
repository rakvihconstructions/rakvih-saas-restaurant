"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  ShoppingBag,
  UserRound,
  UtensilsCrossed,
  Calendar,
  Phone,
  MapPin,
} from "lucide-react";
import type { WebsiteTemplateId } from "@/types/pos";

export type StorefrontPageKey = "home" | "menu" | "about" | "reservations" | "contact";

interface StorefrontHeaderProps {
  template: WebsiteTemplateId;
  brandTitle: string;
  logoUrl?: string;
  basePath: string;
  activePage: StorefrontPageKey;
  showReservations: boolean;
  cartItemCount: number;
  accountName?: string;
  city?: string;
  phone?: string;
  onAccount: () => void;
  onCart: () => void;
}

export function StorefrontHeader({
  template,
  brandTitle,
  logoUrl,
  basePath,
  activePage,
  showReservations,
  cartItemCount,
  accountName,
  city,
  phone,
  onAccount,
  onCart,
}: StorefrontHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark = template === "midnight-lounge";
  const isRoyal = template === "royal-dine";
  const isMinimal = template === "minimal-cafe";
  const isBistro = template === "street-bistro";

  const navItems: Array<{ key: StorefrontPageKey; label: string; href: string }> = [
    { key: "home", label: "Home", href: basePath },
    { key: "menu", label: "Menu", href: `${basePath}/menu` },
    { key: "about", label: "Our Story", href: `${basePath}/about` },
    ...(showReservations
      ? [{ key: "reservations" as StorefrontPageKey, label: "Reservations", href: `${basePath}/reservations` }]
      : []),
    { key: "contact", label: "Contact", href: `${basePath}/contact` },
  ];

  // Theme-tailored header classes
  const headerShellClass = isDark
    ? "bg-[#100f10]/95 border-b border-white/10 text-[#ffe6ce]"
    : isRoyal
    ? "bg-[#261e18]/95 border-b border-[#ebd6a9]/20 text-[#fff9e7]"
    : isMinimal
    ? "bg-[#f5f0df]/95 border-b border-[#1a483c]/15 text-[#1a483c]"
    : "bg-[#ffce47]/95 border-b-2 border-[#231813] text-[#231813]";

  const navLinkClass = (active: boolean) => {
    if (isDark) {
      return active
        ? "text-[#ff9059] border-b-2 border-[#ff9059]"
        : "text-[#ffe6ce]/80 hover:text-white border-b-2 border-transparent";
    }
    if (isRoyal) {
      return active
        ? "text-[#ebd6a9] border-b-2 border-[#ebd6a9]"
        : "text-[#fff9e7]/80 hover:text-[#ebd6a9] border-b-2 border-transparent";
    }
    if (isMinimal) {
      return active
        ? "text-[#1a483c] border-b-2 border-[#1a483c]"
        : "text-[#1a483c]/70 hover:text-[#1a483c] border-b-2 border-transparent";
    }
    return active
      ? "text-[#a52816] border-b-2 border-[#a52816]"
      : "text-[#231813]/85 hover:text-[#a52816] border-b-2 border-transparent";
  };

  const cartBtnClass = isDark
    ? "bg-[#ff9059] hover:bg-[#ff7e3d] text-[#100f10] rounded-sm"
    : isRoyal
    ? "bg-[#ebd6a9] hover:bg-[#f5e5c2] text-[#261e18] rounded-sm"
    : isMinimal
    ? "bg-[#1a483c] hover:bg-[#12352c] text-[#f5f0df] rounded-full"
    : "bg-[#231813] hover:bg-[#a52816] text-[#ffce47] hover:text-white rounded-full";

  const accountBtnClass = isDark
    ? "hover:bg-white/10 text-[#ffe6ce]"
    : isRoyal
    ? "hover:bg-white/10 text-[#fff9e7]"
    : isMinimal
    ? "hover:bg-[#1a483c]/10 text-[#1a483c]"
    : "hover:bg-[#231813]/10 text-[#231813]";

  const mobilePanelClass = isDark
    ? "bg-[#161416] border-b border-white/10 text-[#ffe6ce]"
    : isRoyal
    ? "bg-[#2b221b] border-b border-[#ebd6a9]/20 text-[#fff9e7]"
    : isMinimal
    ? "bg-[#f5f0df] border-b border-[#1a483c]/15 text-[#1a483c]"
    : "bg-[#fff6da] border-b-2 border-[#231813] text-[#231813]";

  const wordmarkFont = isRoyal || isMinimal ? "font-serif font-normal tracking-tight" : "font-extrabold tracking-tight";

  return (
    <header className={`sticky top-0 z-40 w-full backdrop-blur-md shadow-sm transition-colors ${headerShellClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <Link
          href={basePath}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0 shrink-0 group"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={brandTitle}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain shrink-0"
            />
          ) : (
            <span
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isDark
                  ? "bg-[#ff9059]/15 text-[#ff9059]"
                  : isRoyal
                  ? "bg-[#ebd6a9]/15 text-[#ebd6a9]"
                  : isMinimal
                  ? "bg-[#1a483c]/10 text-[#1a483c]"
                  : "bg-[#231813] text-[#ffce47]"
              }`}
            >
              <UtensilsCrossed className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
          )}
          <div className="min-w-0">
            <span className={`block text-base sm:text-lg leading-tight truncate max-w-[160px] sm:max-w-[230px] ${wordmarkFont}`}>
              {brandTitle}
            </span>
            {city && (
              <span className="hidden sm:block text-[10px] font-bold uppercase tracking-widest opacity-65 truncate">
                {city}
              </span>
            )}
          </div>
        </Link>

        {/* Desktop Navigation Tabs */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 lg:gap-8">
          {navItems.map((item) => {
            const active = activePage === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${navLinkClass(active)}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onAccount}
            aria-label="Account"
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm font-bold transition ${accountBtnClass}`}
          >
            <UserRound className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline max-w-[110px] truncate">{accountName || "Sign in"}</span>
          </button>

          <button
            type="button"
            onClick={onCart}
            aria-label={`Cart, ${cartItemCount} items`}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold transition shadow-sm ${cartBtnClass}`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>{cartItemCount}</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className={`md:hidden p-2 rounded-lg transition ${accountBtnClass}`}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className={`md:hidden px-4 pt-3 pb-5 space-y-3 shadow-lg ${mobilePanelClass}`}>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = activePage === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                    active
                      ? isDark
                        ? "bg-[#ff9059]/20 text-[#ff9059]"
                        : isRoyal
                        ? "bg-[#ebd6a9]/20 text-[#ebd6a9]"
                        : isMinimal
                        ? "bg-[#1a483c] text-[#f5f0df]"
                        : "bg-[#231813] text-[#ffce47]"
                      : "hover:bg-black/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-current/10 flex flex-wrap items-center justify-between gap-2 text-xs opacity-80">
            {city && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <MapPin className="w-3.5 h-3.5" /> {city}
              </span>
            )}
            {phone && (
              <a href={`tel:${phone}`} className="inline-flex items-center gap-1 font-bold hover:underline">
                <Phone className="w-3.5 h-3.5" /> {phone}
              </a>
            )}
            {showReservations && (
              <Link
                href={`${basePath}/reservations`}
                onClick={() => setMobileOpen(false)}
                className={`inline-flex items-center gap-1 font-extrabold ${
                  isBistro ? "text-[#a52816]" : isDark ? "text-[#ff9059]" : ""
                }`}
              >
                <Calendar className="w-3.5 h-3.5" /> Book a Table
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
