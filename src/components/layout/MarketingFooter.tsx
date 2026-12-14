"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Award,
  Globe,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function MarketingFooter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const [failed,setFailed]=useState(false);
  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setFailed(false);
    const response=await fetch("/api/newsletter",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})}).catch(()=>null);
    if(!response?.ok){setFailed(true);return}
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer
      style={{
        background:
          "linear-gradient(180deg, #092416 0%, #071B11 58%, #05130C 100%)",
      }}
      className="relative overflow-hidden text-emerald-100/80 border-t border-emerald-400/20"
    >
      {/* Subtle Ambient Emerald Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[680px] h-[260px] rounded-full bg-[#2E9240]/20 blur-3xl"
      />

      {/* Top Luxury CTA Strip */}
      <div className="relative border-b border-emerald-300/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#7CE88F] mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#F5B025]" />
              Ready to elevate your restaurant?
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Run billing, kitchen, inventory &amp; online orders from one POS.
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact"
              className="btn-shimmer inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#7CE88F] via-[#5CD975] to-[#43C45B] hover:brightness-105 text-[#072013] font-extrabold text-sm shadow-[0_12px_30px_-8px_rgba(92,217,117,0.5)] transition"
            >
              <span>Schedule Free Demo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-white font-bold text-sm border border-emerald-300/25 transition"
            >
              View Plans
            </Link>
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="lg:col-span-4 space-y-5">
          <Link href="/" className="inline-block">
            <BrandLogo variant="dark" size="lg" subtitle="Restaurant POS Platform" />
          </Link>
          <p className="text-sm text-emerald-100/75 leading-relaxed">
            India&apos;s cloud &amp; offline-first restaurant operating system. Powering fine-dine restaurants, QSRs, cafes, cloud kitchens, and multi-city chains with fast GST billing and real-time kitchen control.
          </p>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center gap-2.5 text-white font-medium">
              <Phone className="w-4 h-4 text-[#6CE082] shrink-0" />
              <span>+91 1800-212-8900 (Sales &amp; Onboarding)</span>
            </div>
            <div className="flex items-center gap-2.5 text-white font-medium">
              <Mail className="w-4 h-4 text-[#6CE082] shrink-0" />
              <span>hello@dinepulse.in · sales@dinepulse.in</span>
            </div>
            <div className="flex items-start gap-2.5 text-emerald-100/70">
              <MapPin className="w-4 h-4 text-[#6CE082] shrink-0 mt-0.5" />
              <span>
                HQ: 100 Feet Road, Indiranagar, Bengaluru 560038
                <br />
                Offices: Chennai · Mumbai · Delhi NCR · Hyderabad
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-emerald-300/20 text-[11px] font-bold text-emerald-100">
              <ShieldCheck className="w-3.5 h-3.5 text-[#6CE082]" /> GST Ready
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-amber-300/25 text-[11px] font-bold text-amber-200">
              <Award className="w-3.5 h-3.5 text-[#F5B025]" /> Role-based access
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-emerald-300/20 text-[11px] font-bold text-emerald-100">
              <Globe className="w-3.5 h-3.5 text-[#6CE082]" /> Cloud POS
            </span>
          </div>
        </div>

        {/* Product */}
        <div className="lg:col-span-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Product</h4>
          <ul className="space-y-2.5 text-sm font-medium text-emerald-100/75">
            <li><Link href="/features" className="hover:text-[#7CE88F] transition">POS Billing</Link></li>
            <li><Link href="/features" className="hover:text-[#7CE88F] transition">Inventory &amp; Recipes</Link></li>
            <li><Link href="/features" className="hover:text-[#7CE88F] transition">Online Order Sync</Link></li>
            <li><Link href="/features" className="hover:text-[#7CE88F] transition">Kitchen Display (KDS)</Link></li>
            <li><Link href="/features" className="hover:text-[#7CE88F] transition">Captain &amp; QR Ordering</Link></li>
            <li><Link href="/pricing" className="hover:text-[#7CE88F] transition">Plans &amp; Pricing</Link></li>
          </ul>
        </div>

        {/* Outlet Types */}
        <div className="lg:col-span-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Outlet Types</h4>
          <ul className="space-y-2.5 text-sm font-medium text-emerald-100/75">
            <li><Link href="/outlets" className="hover:text-[#7CE88F] transition">Fine Dine</Link></li>
            <li><Link href="/outlets" className="hover:text-[#7CE88F] transition">QSR &amp; Fast Food</Link></li>
            <li><Link href="/outlets" className="hover:text-[#7CE88F] transition">Cafes &amp; Bakeries</Link></li>
            <li><Link href="/outlets" className="hover:text-[#7CE88F] transition">Cloud Kitchens</Link></li>
            <li><Link href="/outlets" className="hover:text-[#7CE88F] transition">Food Courts</Link></li>
            <li><Link href="/outlets" className="hover:text-[#7CE88F] transition">Multi-Outlet Chains</Link></li>
          </ul>
        </div>

        {/* Company */}
        <div className="lg:col-span-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Company</h4>
          <ul className="space-y-2.5 text-sm font-medium text-emerald-100/75">
            <li><Link href="/" className="hover:text-[#7CE88F] transition">Home</Link></li>
            <li><Link href="/contact" className="hover:text-[#7CE88F] transition">Book a Demo</Link></li>
            <li><Link href="/#blog" className="hover:text-[#7CE88F] transition">Blog &amp; Playbooks</Link></li>
            <li><Link href="/integrations" className="hover:text-[#7CE88F] transition">Integrations</Link></li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="lg:col-span-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Restaurateur Digest</h4>
          <p className="text-xs text-emerald-100/70 leading-relaxed mb-3">
            Request playbooks on food-cost control, Swiggy/Zomato margins, and GST updates.
          </p>
          {subscribed ? (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-[#7CE88F] text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Your request was saved.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@restaurant.in"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.07] border border-emerald-300/20 text-sm text-white placeholder:text-emerald-200/45 focus:outline-none focus:border-[#6CE082]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-110 text-white text-xs font-extrabold transition shadow-brand"
              >
                Subscribe Free
              </button>
              {failed&&<p role="alert" className="text-xs">Could not save your request. Try again later.</p>}
            </form>
          )}
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="relative border-t border-emerald-300/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-emerald-200/60">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
            <p>© {new Date().getFullYear()} RAKVIH Solutions Pvt. Ltd. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/policies#privacy" className="hover:text-[#7CE88F] transition">Privacy Policy</Link>
              <Link href="/policies#terms" className="hover:text-[#7CE88F] transition">Terms of Service</Link>
              <Link href="/policies#refunds" className="hover:text-[#7CE88F] transition">Refund Policy</Link>
              <Link href="/policies#security" className="hover:text-[#7CE88F] transition">Security &amp; SLA</Link>
            </div>
          </div>

          <a
            href="https://www.rakvih.in"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-emerald-300/20 text-emerald-100/90 font-semibold shrink-0 transition-all duration-300 hover:border-[#FACC15]/80 hover:bg-[#FACC15]/10 hover:text-white hover:shadow-[0_0_20px_rgba(250,204,21,0.45)]"
          >
            <span>Developed &amp; powered by:-</span>
            <span className="font-extrabold tracking-wide text-[#FACC15] transition-all duration-300 group-hover:text-[#FEF08A] group-hover:drop-shadow-[0_0_10px_rgba(250,204,21,0.95)]">
              RAKVIH
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
