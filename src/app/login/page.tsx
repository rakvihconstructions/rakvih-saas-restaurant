"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthMode = "signin" | "bootstrap";

function LoginContent() {

  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "";
  const urlError = searchParams.get("error") || "";

  const [mode, setMode] = useState<AuthMode>("signin");
  const [needsBootstrap, setNeedsBootstrap] = useState(false);

  // Sign-in form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // First-time Super Admin bootstrap form (only visible if 0 super_admins exist)
  const [setupKey,setSetupKey]=useState("");
  const [bootName, setBootName] = useState("");
  const [bootEmail, setBootEmail] = useState("");
  const [bootPassword, setBootPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (urlError === "inactive") {
      setError("Your account has been deactivated or is missing an active profile. Contact your administrator.");
    } else if (urlError === "no_outlet") {
      setError("Your account is not linked to an active restaurant outlet. Contact support.");
    }
  }, [urlError]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (json?.needsBootstrap) {
          setNeedsBootstrap(true);
        }
      })
      .catch(() => {
        // ignore
      });
  }, []);

  const routeAfterSignIn = async () => {
    const assurance=await getSupabaseBrowserClient().rpc("session_verified");
    if(assurance.error){setError("Could not verify this session. Check the database setup.");return;}
    if(!assurance.data){location.assign("/verify");return;}
    const meRes = await fetch("/api/auth/me", { cache: "no-store" });
    const me = await meRes.json();

    if (!me?.authenticated || !me?.profile) {
      setError("Signed in, but no user profile was found. Please contact support.");
      return;
    }

    if (!me.profile.active) {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
      setError("This account has been disabled by an administrator.");
      return;
    }

    if (me.profile.role === "super_admin") {
      const target = nextPath && nextPath.startsWith("/super-admin") ? nextPath : "/super-admin";
      window.location.replace(target);
      return;
    }

    if (me.access && !me.access.allowed) {
      window.location.replace("/subscription-expired");
      return;
    }

    const safeNext =
      nextPath && !nextPath.startsWith("/super-admin") && /^\/[a-z][a-z0-9/-]*$/i.test(nextPath)
        ? nextPath
        : "/portal";
    window.location.replace(safeNext);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInErr) {
        setError(signInErr.message || "Invalid email or password.");
        setSubmitting(false);
        return;
      }

      await routeAfterSignIn();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer "+setupKey },
        body: JSON.stringify({
          fullName: bootName.trim(),
          email: bootEmail.trim().toLowerCase(),
          password: bootPassword,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Could not initialize admin account.");
        setSubmitting(false);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: bootEmail.trim().toLowerCase(),
        password: bootPassword,
      });

      if (signInErr) {
        setNotice("Account created! Sign in with your email and password.");
        setEmail(bootEmail.trim().toLowerCase());
        setNeedsBootstrap(false);
        setMode("signin");
        setSubmitting(false);
        return;
      }

      window.location.replace("/super-admin");
    } catch {
      setError("Setup failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FCF5] flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link href="/">
          <BrandLogo variant="light" size="sm" subtitle="Restaurant SaaS OS" />
        </Link>
        <Link
          href="/"
          className="text-xs font-bold text-[#4A5C52] hover:text-[#1E873C] transition"
        >
          Back to Website
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5">
          <div className="bg-white rounded-3xl border border-[#E5EFE0] shadow-card p-7 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {/* SIGN IN ONLY */}
            {mode === "signin" && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-[#16212E]">
                    Sign in to your workspace
                  </h1>
                  <p className="text-xs text-gray-500 mt-1">
                    Enter your approved email ID and password to access your portal.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1E873C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1E873C]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#1E873C] hover:bg-[#176E30] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  <span>{submitting ? "Signing in..." : "Sign In"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode==="signin"&&<button type="button" className="text-sm text-green-800 mt-4" onClick={async()=>{
              if(!email.trim())return setError("Enter your email above first.");
              const {error}=await getSupabaseBrowserClient().auth.resetPasswordForEmail(email.trim(),{redirectTo:location.origin+"/set-password"});
              if(error)setError("Unable to send a reset link. Try later.");else{setError("");setNotice("Check your email for a password reset link.")}
            }}>Forgot password?</button>}
            {/* ONE-TIME INITIALIZATION (Only if 0 super_admins exist) */}
            {mode === "bootstrap" && needsBootstrap && (
              <form onSubmit={handleBootstrap} className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                    <ShieldCheck className="w-3.5 h-3.5" /> One-Time Platform Initialization
                  </span>
                  <h1 className="text-xl font-extrabold text-[#16212E] mt-2">
                    Initialize Primary Admin
                  </h1>
                  <p className="text-xs text-gray-500 mt-1">
                    Create your primary platform account. This option permanently locks once completed.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                  <input
                    required
                    value={bootName}
                    onChange={(e) => setBootName(e.target.value)}
                    placeholder="Admin Name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1E873C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={bootEmail}
                    onChange={(e) => setBootEmail(e.target.value)}
                    placeholder="admin@rakvih.in"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1E873C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Password (min. 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={bootPassword}
                    onChange={(e) => setBootPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1E873C]"
                  />
                </div>

                <input className="border w-full rounded-xl p-3" type="password" autoComplete="off" required placeholder="Private setup token" value={setupKey} onChange={e=>setSetupKey(e.target.value)} />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#16212E] hover:bg-black text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  <span>{submitting ? "Initializing..." : "Initialize Account"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          {needsBootstrap && mode !== "bootstrap" && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#1E873C] shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-[#16212E]">First-Time Setup</p>
                  <p className="text-[11px] text-gray-500">Initialize platform account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("bootstrap");
                  setError("");
                  setNotice("");
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold hover:bg-[#DFF3D6] transition shrink-0"
              >
                Setup Now
              </button>
            </div>
          )}

          <p className="text-center text-[11px] text-gray-400">
            Protected by Supabase Authentication · Encrypted Sessions
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FCF5] flex items-center justify-center text-sm font-semibold text-gray-500">
          Loading authentication...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
