"use client";

import React from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";

interface AppTopbarProps {
  title: string;
  subtitle?: string;
  badge?: string;
  dark?: boolean;
  logoUrl?: string;
  rightSlot?: React.ReactNode;
}

export function AppTopbar({
  title,
  subtitle = "",
  badge,
  dark = false,
  logoUrl,
  rightSlot,
}: AppTopbarProps) {
  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md ${
        dark
          ? "bg-ink-950/95 border-white/10 text-white"
          : "bg-white/95 border-gray-200/80 text-ink-950"
      }`}
    >
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <BrandLogo
            variant={dark ? "dark" : "light"}
            size="sm"
            title={title}
            subtitle={subtitle}
            logoUrl={logoUrl}
            truncate
          />
          {badge && (
            <span
              className={`hidden md:inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                dark
                  ? "bg-white/10 text-gray-200"
                  : "bg-brand-50 text-brand-700 border border-brand-200/60"
              }`}
            >
              {badge}
            </span>
          )}
        </div>
        {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
      </div>
    </header>
  );
}
