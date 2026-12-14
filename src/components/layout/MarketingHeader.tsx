"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, Sparkles, Phone } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/features" },
  { label: "Outlet Types", href: "/outlets" },
  { label: "Integrations", href: "/integrations" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
];

export function MarketingHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-50">
      {/* Slim Luxury Brand Accent Strip */}
      <div
        className={`hidden sm:block bg-[#061A10] border-b border-emerald-400/15 transition-all duration-300 overflow-hidden ${
          scrolled ? "max-h-0 opacity-0 border-b-0" : "max-h-10 opacity-100"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-[11px] font-semibold text-emerald-100/85">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#F5B025] shrink-0" />
            <span>
              India&apos;s Offline-First Restaurant OS · Powering{" "}
              <strong className="text-white font-extrabold">75,000+</strong> Outlets
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5 text-emerald-200/90">
              <Phone className="w-3 h-3 text-[#6CE082]" />
              24×7 Sales: <strong className="text-white">+91 1800-212-8900</strong>
            </span>
            <Link
              href="/pricing"
              className="text-[#F8C146] hover:text-[#FDE047] font-extrabold transition"
            >
              Save 22% on Annual Plans →
            </Link>
          </div>
        </div>
      </div>

      {/* Main Signature Deep-Emerald Glass Navigation Bar */}
      <div
        style={{
          background: scrolled
            ? "linear-gradient(90deg, rgba(8,31,19,0.96) 0%, rgba(14,51,32,0.96) 50%, rgba(9,35,22,0.96) 100%)"
            : "linear-gradient(90deg, #092517 0%, #113D26 50%, #0B2D1B 100%)",
        }}
        className={`backdrop-blur-xl border-b transition-all duration-300 ${
          scrolled
            ? "border-emerald-400/25 shadow-[0_14px_40px_-14px_rgba(4,20,12,0.65)]"
            : "border-emerald-300/15"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] sm:h-[86px] flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo variant="dark" size="lg" subtitle="Restaurant SaaS OS" />
          </Link>

          {/* Desktop Floating Glass Pill Rail */}
          <nav className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-white/[0.06] border border-emerald-200/15 shadow-inner">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 rounded-full text-[13px] transition-all duration-200 ${
                    active
                      ? "bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white font-extrabold shadow-[0_6px_18px_-4px_rgba(56,170,76,0.65)] ring-1 ring-emerald-200/35"
                      : "text-emerald-50/85 font-semibold hover:text-white hover:bg-white/[0.08]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right CTAs */}
          <div className="hidden lg:flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-4 py-2.5 rounded-full text-sm font-bold text-emerald-50 hover:text-white bg-white/[0.07] hover:bg-white/[0.14] border border-emerald-200/20 transition"
            >
              Login
            </Link>
            <Link
              href="/contact"
              className="btn-shimmer group inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-extrabold text-[#072013] bg-gradient-to-r from-[#7CE88F] via-[#5CD975] to-[#43C45B] hover:brightness-105 shadow-[0_10px_28px_-6px_rgba(92,217,117,0.55)] ring-1 ring-white/40 transition"
            >
              <span>Book Free Demo</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Mobile Toggle */}
          <div className="flex lg:hidden items-center gap-2">
            <Link
              href="/login"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold text-emerald-50 bg-white/10 border border-emerald-300/20"
            >
              Login
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="p-2 rounded-xl text-emerald-50 hover:bg-white/10 border border-emerald-300/15 transition"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#082215] border-t border-emerald-400/20 px-4 pt-3 pb-6 space-y-3 shadow-2xl animate-fade-up">
            <div className="flex flex-col space-y-1">
              {NAV_LINKS.map((l) => {
                const active = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-bold transition ${
                      active
                        ? "bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white shadow-brand"
                        : "text-emerald-50/90 hover:bg-white/[0.07]"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </div>
            <div className="pt-3 border-t border-emerald-400/15 flex flex-col gap-2">
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 rounded-full bg-gradient-to-r from-[#7CE88F] to-[#43C45B] text-[#072013] text-center text-sm font-extrabold shadow-brand"
              >
                Book a Free Demo
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 rounded-full bg-white/[0.08] border border-emerald-300/20 text-emerald-50 text-center text-sm font-bold"
              >
                Partner Login
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
