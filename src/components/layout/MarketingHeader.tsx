"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { PlatformLogo } from "@/components/ui/PlatformLogo";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/features" },
  { label: "Outlet Types", href: "/outlets" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
];

export function MarketingHeader() {
  const toggle = useRef<HTMLButtonElement>(null);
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
    <header className="site-mast sticky top-0 z-40" data-scrolled={scrolled}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMobileOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && mobileOpen) {
          setMobileOpen(false);
          toggle.current?.focus();
        }
      }}>
      <div className="mast-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link href="/" className="mast-logo" onClick={() => setMobileOpen(false)}>
            <PlatformLogo />
          </Link>
          <nav aria-label="Main" className="mast-links hidden items-center lg:flex">
            {NAV_LINKS.map(({href,label}) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/#book-demo" onClick={() => setMobileOpen(false)}
              className="demo-link group inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-extrabold sm:px-5 sm:text-sm">
              Book a Demo
              <ArrowUpRight size={17} className="hidden transition-transform motion-safe:group-hover:rotate-45 min-[380px]:block"/>
            </Link>
            <button ref={toggle} type="button" aria-label="Toggle menu" aria-expanded={mobileOpen}
              aria-controls="mobile-links" onClick={() => setMobileOpen(v => !v)}
              className="grid size-11 place-items-center rounded-full border border-white/25 text-white lg:hidden">
              {mobileOpen ? <X size={20}/> : <Menu size={20}/>}
            </button>
          </div>
        </div>
        <nav id="mobile-links" aria-label="Mobile" hidden={!mobileOpen}
          className="absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-6rem)] overflow-auto rounded-3xl border border-white/15 bg-[#06271f] p-3 text-white shadow-2xl lg:hidden">
          {NAV_LINKS.map(({href,label},i) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              onClick={() => setMobileOpen(false)} style={{ animationDelay: i*40+"ms" }}
              className="flex items-center gap-4 rounded-2xl px-4 py-4 font-bold hover:bg-white/10 aria-[current=page]:bg-[#bcf59b] aria-[current=page]:text-green-950">
              <span className="font-mono text-xs opacity-70">0{i+1}</span>{label}<ArrowUpRight className="ml-auto" size={18}/>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
