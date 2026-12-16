import React from "react";

interface BrandLogoProps {
  variant?: "light" | "dark";
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  title?: string;
  truncate?: boolean;
  logoUrl?: string;
}

export function BrandLogo({
  variant = "light",
  subtitle = "Restaurant SaaS OS",
  size = "md",
  title,
  truncate = false,
  logoUrl,
}: BrandLogoProps) {
  const isDark = variant === "dark";

  // When a restaurant/portal title is provided (e.g. AppTopbar, POS, Storefront), keep logo + divider + title crisp and never clipped
  if (title) {
    const customImgHeight =
      size === "sm"
        ? "h-7 sm:h-9 max-w-[96px] sm:max-w-[132px]"
        : size === "lg"
        ? "h-11 sm:h-13 max-w-[155px] sm:max-w-[195px]"
        : "h-9 sm:h-11 max-w-[125px] sm:max-w-[165px]";
    const markSize =
      size === "sm"
        ? "h-8 sm:h-9 w-auto"
        : size === "lg"
        ? "h-12 sm:h-14 w-auto"
        : "h-10 sm:h-11 w-auto";
    const titleClass =
      size === "sm"
        ? "text-sm sm:text-base"
        : size === "lg"
        ? "text-xl sm:text-2xl"
        : "text-base sm:text-xl";

    return (
      <div
        className={`inline-flex items-center gap-2.5 sm:gap-3 select-none min-w-0 max-w-full ${
          truncate ? "" : "shrink-0"
        }`}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={title}
            className={`${customImgHeight} w-auto object-contain shrink-0`}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`${
              size === "sm"
                ? "size-8 text-xs"
                : size === "lg"
                  ? "size-11 text-base"
                  : "size-9 text-sm"
            } shrink-0 rounded-xl font-extrabold flex items-center justify-center shadow-sm ${
              isDark
                ? "bg-emerald-500/25 text-emerald-100 border border-emerald-400/30"
                : "bg-gradient-to-br from-[#2E9240] to-[#1A6329] text-white"
            }`}
          >
            {title
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase())
              .join("") || "R"}
          </span>
        )}

        <span
          aria-hidden="true"
          className={`w-px h-6 shrink-0 ${
            isDark ? "bg-white/20" : "bg-[#1A3A2A]/15"
          }`}
        />

        <div className="leading-tight min-w-0">
          <span
            className={`font-extrabold ${titleClass} tracking-tight block truncate ${
              isDark ? "text-white" : "text-[#1A3A2A]"
            }`}
          >
            {title}
          </span>
          {subtitle && (
            <span
              className={`text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider block mt-0.5 truncate ${
                isDark ? "text-emerald-200/80" : "text-[#5C7A68]"
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      </div>
    );
  }

  // Primary platform logo (Marketing Header, Footer, Login, Device Pairing, Staff PIN Gate)
  const markSize =
    size === "sm"
      ? "h-9 sm:h-10 w-auto"
      : size === "lg"
      ? "h-12 sm:h-14 w-auto"
      : "h-11 sm:h-12 w-auto";

  const wordmarkClass =
    size === "sm"
      ? "text-base sm:text-[17px]"
      : size === "lg"
      ? "text-[19px] sm:text-[22px]"
      : "text-lg sm:text-xl";

  const subtitleClass =
    size === "sm"
      ? "text-[8.5px] sm:text-[9px]"
      : "text-[9.5px] sm:text-[10px]";

  return (
    <div
      className={`inline-flex items-center gap-2 sm:gap-2.5 select-none ${
        truncate ? "min-w-0 max-w-full" : "shrink-0"
      }`}
    >
      <img
        src="/images/rakvih-mark.svg"
        alt="Rakvih Software"
        className={`${markSize} object-contain shrink-0`}
      />

      <div className="flex flex-col leading-none min-w-0">
        <span
          className={`font-extrabold ${wordmarkClass} tracking-tight whitespace-nowrap ${
            isDark ? "text-white" : "text-[#1A3A2A]"
          }`}
        >
          Rakvih{" "}
          <span className={isDark ? "text-[#FACC15]" : "text-[#4E5B21]"}>
            Software
          </span>
        </span>
        {subtitle && (
          <span
            className={`${subtitleClass} font-extrabold uppercase tracking-[0.14em] mt-1 whitespace-nowrap ${
              isDark ? "text-emerald-200/85" : "text-[#5C7A68]"
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
