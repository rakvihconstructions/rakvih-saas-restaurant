"use client";
import {OutletSwitcher} from "@/components/auth/OutletSwitcher";
import {Renew} from "@/components/auth/Renew";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Clock,
  CreditCard,
  RefreshCw,
  LogOut,
  PhoneCall,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { OutletAccessState } from "@/lib/subscription";

interface AuthMeResponse {
  authenticated: boolean;
  profile: {
    fullName: string;
    email: string;
    role: string;
  } | null;
  outlet: {
    id: string;
    brand_name: string;
    outlet_name: string;
    plan: string;
    status: string;
    annual_fee: number;
    trial_ends_at: string | null;
    subscription_ends_at: string | null;
  } | null;
  access: OutletAccessState | null;
}

export default function SubscriptionExpiredPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [data, setData] = useState<AuthMeResponse | null>(null);

  const checkStatus = useCallback(
    async (manual = false) => {
      if (manual) setChecking(true);
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const json = (await res.json()) as AuthMeResponse;
        setData(json);

        if (!json.authenticated) {
          router.replace("/login");
          return;
        }
        if (json.profile?.role === "super_admin") {
          router.replace("/super-admin");
          return;
        }
        if (json.access?.allowed) {
          router.replace("/portal");
          return;
        }
      } catch {
        // ignore network errors
      } finally {
        setLoading(false);
        setChecking(false);
      }
    },
    [router]
  );

  useEffect(() => {
    checkStatus(false);
  }, [checkStatus]);

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  const reason = data?.access?.reason;
  const title =
    reason === "trial_expired"
      ? "Your 30-Day Free Trial Has Ended"
      : reason === "subscription_expired"
        ? "Your Subscription Has Expired"
        : "Workspace Access Paused";

  const subtitle =
    reason === "trial_expired"
      ? "Your 1-month trial period is complete. Activate a paid subscription plan to immediately restore POS billing, KDS, Owner Back Office, and Direct Storefront access."
      : reason === "subscription_expired"
        ? "Your annual subscription term has ended. Renew your subscription to unlock all restaurant portals with zero data loss."
        : "Your restaurant workspace is currently suspended or pending subscription activation. Please complete your billing payment or contact Rakvih Support.";

  const formattedExpiry = data?.access?.expiresAt
    ? new Date(data.access.expiresAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[#F8FCF5] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="flex justify-center mb-8">
          <BrandLogo variant="light" size="md" subtitle="Restaurant SaaS OS" />
        </div>

        <div className="bg-white rounded-3xl border border-[#E5EFE0] shadow-card p-7 sm:p-9 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              {reason === "suspended" ? (
                <ShieldAlert className="w-6 h-6 text-amber-600" />
              ) : (
                <Lock className="w-6 h-6 text-amber-600" />
              )}
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-800">
                <Clock className="w-3 h-3" />
                {reason === "trial_expired"
                  ? "Trial Ended"
                  : reason === "subscription_expired"
                    ? "Renewal Required"
                    : "Account Paused"}
              </span>
              <h1 className="text-2xl font-extrabold text-[#16212E] mt-2">{title}</h1>
              <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">{subtitle}</p>
            </div>
          </div>

          {!loading && data?.outlet && (
            <div className="rounded-2xl bg-[#F7FCF4] border border-[#E2F2DA] p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-500">Restaurant Workspace</span>
                <span className="font-extrabold text-[#16212E]">
                  {data.outlet.brand_name} — {data.outlet.outlet_name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-500">Plan</span>
                <span className="font-bold text-[#1E873C]">{data.outlet.plan}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-500">Annual Subscription</span>
                <span className="font-extrabold text-[#16212E]">
                  ₹{Number(data.outlet.annual_fee || 15000).toLocaleString("en-IN")} / year
                </span>
              </div>
              {formattedExpiry && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-gray-500">Expired On</span>
                  <span className="font-bold text-red-600">{formattedExpiry}</span>
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 p-5 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#1E873C]" /> How to Restore Access Immediately
            </p>
            <p className="text-xs text-gray-600 leading-relaxed">
              Your menu, orders, customer CRM, and inventory data are safely preserved. Complete
              your subscription payment with Rakvih Billing via UPI / NEFT / Card. As soon as your
              invoice is marked paid by Super Admin, click <strong>Check Status Again</strong> below
              to unlock all portals immediately.
            </p>
            {data?.profile?.role==="owner"&&<><OutletSwitcher/><Renew/></>}
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold text-[#16212E]">
              <a
                href="mailto:billing@rakvih.in?subject=Subscription%20Renewal%20Request"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100"
              >
                <Mail className="w-3.5 h-3.5 text-[#1E873C]" /> billing@rakvih.in
              </a>
              <a
                href="tel:+918045689000"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#1E873C]" /> +91 80 4568 9000
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => checkStatus(true)}
              disabled={checking}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#1E873C] text-white text-sm font-bold hover:bg-[#176E30] transition disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
              <span>{checking ? "Checking Status..." : "Check Status Again"}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-50 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
