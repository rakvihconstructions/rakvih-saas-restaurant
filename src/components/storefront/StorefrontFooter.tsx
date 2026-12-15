"use client";

import React from "react";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Phone,
  Mail,
  UtensilsCrossed,
  MessageCircle,
  ArrowUpRight,
  Truck,
  Store,
  Calendar,
} from "lucide-react";
import type { WebsiteTemplateId } from "@/types/pos";

interface StorefrontFooterProps {
  template: WebsiteTemplateId;
  brandTitle: string;
  logoUrl?: string;
  tagline: string;
  addressText: string;
  weekdayHours: string;
  weekendHours: string;
  contactPhone?: string;
  contactEmail?: string;
  whatsappNumber?: string;
  customDomain?: string;
  basePath: string;
  showReservations: boolean;
}

export function StorefrontFooter({
  template,
  brandTitle,
  logoUrl,
  tagline,
  addressText,
  weekdayHours,
  weekendHours,
  contactPhone,
  contactEmail,
  whatsappNumber,
  customDomain,
  basePath,
  showReservations,
}: StorefrontFooterProps) {
  const isDark = template === "midnight-lounge";
  const isRoyal = template === "royal-dine";
  const isMinimal = template === "minimal-cafe";

  const footerBgClass = isDark
    ? "bg-[#090809] border-t border-white/10 text-[#d6c8bc]"
    : isRoyal
    ? "bg-[#231c16] border-t border-[#ebd6a9]/20 text-[#e8dcc6]"
    : isMinimal
    ? "bg-[#1a483c] border-t border-[#1a483c] text-[#e6e0ce]"
    : "bg-[#231813] border-t-4 border-[#a52816] text-[#f5e7d0]";

  const headingColor = isDark
    ? "text-[#ffe6ce]"
    : isRoyal
    ? "text-[#fff9e7] font-serif font-normal"
    : isMinimal
    ? "text-[#f5f0df] font-serif font-normal"
    : "text-[#ffce47]";

  const accentColor = isDark
    ? "text-[#ff9059]"
    : isRoyal
    ? "text-[#ebd6a9]"
    : isMinimal
    ? "text-[#f5f0df]"
    : "text-[#ffce47]";

  const ctaBtnClass = isDark
    ? "bg-[#ff9059] hover:bg-[#ff7b38] text-[#100f10] rounded-sm"
    : isRoyal
    ? "bg-[#ebd6a9] hover:bg-[#f4e4c1] text-[#231c16] rounded-sm"
    : isMinimal
    ? "bg-[#f5f0df] hover:bg-white text-[#1a483c] rounded-full"
    : "bg-[#ffce47] hover:bg-[#ffd96b] text-[#231813] rounded-full";

  return (
    <footer className={`mt-16 ${footerBgClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Column 1: Brand Identity */}
          <div className="lg:col-span-4 space-y-4">
            <Link href={basePath} className="inline-flex items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={brandTitle}
                  className="w-10 h-10 rounded-xl object-contain bg-white/10 p-1"
                />
              ) : (
                <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <UtensilsCrossed className={`w-5 h-5 ${accentColor}`} />
                </span>
              )}
              <span className={`text-xl font-extrabold tracking-tight ${headingColor}`}>
                {brandTitle}
              </span>
            </Link>
            <p className="text-sm leading-relaxed opacity-80 max-w-sm">{tagline}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold">
                <Truck className="w-3.5 h-3.5" /> Direct Delivery
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold">
                <Store className="w-3.5 h-3.5" /> Self Pickup
              </span>
              {showReservations && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold">
                  <Calendar className="w-3.5 h-3.5" /> Dine-In
                </span>
              )}
            </div>
          </div>

          {/* Column 2: Quick Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className={`text-xs font-extrabold uppercase tracking-widest ${accentColor}`}>
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm font-semibold">
              <li>
                <Link href={basePath} className="hover:underline underline-offset-4 opacity-85 hover:opacity-100">
                  Home
                </Link>
              </li>
              <li>
                <Link href={`${basePath}/menu`} className="hover:underline underline-offset-4 opacity-85 hover:opacity-100">
                  Order Menu
                </Link>
              </li>
              <li>
                <Link href={`${basePath}/about`} className="hover:underline underline-offset-4 opacity-85 hover:opacity-100">
                  Our Story
                </Link>
              </li>
              {showReservations && (
                <li>
                  <Link href={`${basePath}/reservations`} className="hover:underline underline-offset-4 opacity-85 hover:opacity-100">
                    Reservations
                  </Link>
                </li>
              )}
              <li>
                <Link href={`${basePath}/contact`} className="hover:underline underline-offset-4 opacity-85 hover:opacity-100">
                  Contact &amp; Location
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Opening Hours */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className={`text-xs font-extrabold uppercase tracking-widest ${accentColor}`}>
              Opening Hours
            </h3>
            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2 opacity-90">
                <Clock className={`w-4 h-4 shrink-0 mt-0.5 ${accentColor}`} />
                <span>{weekdayHours}</span>
              </p>
              <p className="flex items-start gap-2 opacity-90">
                <Clock className={`w-4 h-4 shrink-0 mt-0.5 ${accentColor}`} />
                <span>{weekendHours}</span>
              </p>
            </div>
            <div className="pt-2">
              <Link
                href={`${basePath}/menu`}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold transition ${ctaBtnClass}`}
              >
                <span>Order Online Now</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Column 4: Visit & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className={`text-xs font-extrabold uppercase tracking-widest ${accentColor}`}>
              Visit &amp; Contact
            </h3>
            <div className="space-y-2.5 text-sm">
              <p className="flex items-start gap-2 opacity-90">
                <MapPin className={`w-4 h-4 shrink-0 mt-0.5 ${accentColor}`} />
                <span>{addressText}</span>
              </p>
              {contactPhone && (
                <p className="flex items-center gap-2 opacity-90">
                  <Phone className={`w-4 h-4 shrink-0 ${accentColor}`} />
                  <a href={`tel:${contactPhone}`} className="hover:underline">
                    {contactPhone}
                  </a>
                </p>
              )}
              {contactEmail && (
                <p className="flex items-center gap-2 opacity-90">
                  <Mail className={`w-4 h-4 shrink-0 ${accentColor}`} />
                  <a href={`mailto:${contactEmail}`} className="hover:underline break-all">
                    {contactEmail}
                  </a>
                </p>
              )}
              {customDomain && (
                <p className="text-xs font-mono opacity-75 pt-0.5">{customDomain}</p>
              )}
              {whatsappNumber && (
                <div className="pt-1">
                  <a
                    href={`https://wa.me/${whatsappNumber.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#25D366] hover:bg-[#1EBE5B] text-white text-xs font-extrabold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat on WhatsApp
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-75">
          <p className="font-semibold text-center sm:text-left">
            © {new Date().getFullYear()} {brandTitle}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
            <Link href={`${basePath}/menu`} className="hover:opacity-100 hover:underline">
              Order Direct
            </Link>
            {showReservations && (
              <Link href={`${basePath}/reservations`} className="hover:opacity-100 hover:underline">
                Table Booking
              </Link>
            )}
            <Link href={`${basePath}/about`} className="hover:opacity-100 hover:underline">
              About Us
            </Link>
            <Link href={`${basePath}/contact`} className="hover:opacity-100 hover:underline">
              Support &amp; Directions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
