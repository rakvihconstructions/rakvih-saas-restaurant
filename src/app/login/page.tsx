"use client";
import {adminHome} from "@/lib/adminAccess";

import React, { Suspense, useEffect, useState } from "react";

import { useSearchParams } from "next/navigation";
import {
  Eye, EyeOff, Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { PlatformLogo } from "@/components/ui/PlatformLogo";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthMode = "signin" | "reset" | "bootstrap";

function LoginContent() {

  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "";
  const urlError = searchParams.get("error") || "";

  const [mode, setMode] = useState<AuthMode>("signin");
  const [needsBootstrap, setNeedsBootstrap] = useState(false);

  // Sign-in form
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    } else if(urlError==="no_permissions"){setError("Ask the primary administrator to assign a module.");} else if (urlError === "no_outlet") {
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

    if(me.profile.role==="sub_admin"){
      window.location.replace(adminHome(me.profile));return;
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

  const reset = mode === "reset";
  const handleReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const result = await getSupabaseBrowserClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: location.origin + "/set-password",
      });
      if (result.error) throw result.error;
      setNotice("Check your email for a password reset link.");
    } catch {
      setError("Unable to send a reset link. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-stage grid min-h-[100svh] bg-[#f7f8ef] lg:grid-cols-2">
      <div className="login-scene relative isolate flex flex-col justify-between overflow-hidden bg-[#07281e] px-6 py-4 sm:px-10 lg:p-14">
        <img src="/images/outlets/restaurant.webp" alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#031c17]/95 via-[#062818]/30 to-[#021d14]/95"/>
        <PlatformLogo />
        <p className="hidden text-6xl font-extrabold leading-[1.06] tracking-tight text-white lg:block xl:text-7xl">
          Your restaurant.<br/><em className="font-serif font-normal text-[#c7ffa5]">Your workspace.</em>
        </p>
      </div>
      <div className="flex items-center justify-center px-5 py-9 sm:p-12">
        <div className="login-panel w-full max-w-[420px] space-y-5">
          <div className="space-y-5">
            {error && (
              <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {mode !== "bootstrap" && (
              <form onSubmit={reset ? handleReset : handleSignIn} className="space-y-6">
                <div>
                  <h1 className="text-4xl font-extrabold tracking-tight text-[#0b3525] sm:text-5xl">
                    {reset ? "Reset password" : "Welcome back"}
                  </h1>
                  <p className="mt-3 text-sm text-[#50665a]">
                    {reset ? "Enter your email to get a password reset link." : "Sign in to open your restaurant apps."}
                  </p>
                </div>
                <div>
                  <label htmlFor="login-email" className="text-sm font-bold">Email address</label>
                  <div className="relative mt-2">
                    <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-green-900"/>
                    <input id="login-email" type="email" required autoComplete="email" value={email}
                      onChange={e => setEmail(e.target.value)} placeholder="you@restaurant.com" />
                  </div>
                </div>
                {!reset && <div>
                  <label htmlFor="login-password" className="text-sm font-bold">Password</label>
                  <div className="relative mt-2">
                    <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-green-900"/>
                    <input id="login-password" type={showPassword ? "text" : "password"} required autoComplete="current-password"
                      value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-green-900">
                      {showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}
                    </button>
                  </div>
                </div>}
                <button type="submit" disabled={submitting}
                  className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-[#0b402c] py-4 font-bold text-white shadow-lg shadow-green-950/15 transition-colors hover:bg-[#1b5838] disabled:opacity-60">
                  {reset ? submitting ? "Sending…" : "Send reset link" : submitting ? "Signing in…" : "Sign in"}
                  <ArrowRight size={19} className="text-[#baff97] transition-transform motion-safe:group-hover:translate-x-1"/>
                </button>
                <button type="button" disabled={submitting} className="mx-auto block min-h-11 text-sm font-bold text-[#216640] hover:underline"
                  onClick={() => {
                    setMode(reset ? "signin" : "reset");
                    setShowPassword(false);
                    setError("");
                    setNotice("");
                  }}>
                  {reset ? "Return to sign in" : "Sign-in help"}
                </button>
              </form>
            )}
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

          {needsBootstrap && mode === "signin" && (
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

        </div>
      </div>
    </main>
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
