"use client";
import {SecondFactor} from "@/components/auth/SecondFactor";

import React, { useCallback, useEffect, useState } from "react";
import { ShieldCheck, CheckCircle2, UserPlus, Users, AlertCircle, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { usePos } from "@/context/PosContext";
import { UserProfile, UserRole } from "@/types/pos";

export default function SuperAdminSettingsPage() {
  const { platformSettings, updatePlatformSettings, brandOutlets } = usePos();

  const [defaultGst, setDefaultGst] = useState(platformSettings.defaultGst);
  const [autoSuspend, setAutoSuspend] = useState(platformSettings.autoSuspend);
  const [graceDays, setGraceDays] = useState(String(platformSettings.graceDays));
  const [saved, setSaved] = useState(false);

  // Real Supabase Auth users
  const [authUsers, setAuthUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState("");

  // Create user form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("owner");
  const [outletId, setOutletId] = useState(brandOutlets[0]?.id || "bo-1");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");

  useEffect(() => {
    setDefaultGst(platformSettings.defaultGst);
    setAutoSuspend(platformSettings.autoSuspend);
    setGraceDays(String(platformSettings.graceDays));
  }, [platformSettings]);

  const loadAuthUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError("");
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setUsersError(json.error || "Could not load Supabase Auth users.");
      } else {
        setAuthUsers(json.users || []);
      }
    } catch {
      setUsersError("Network error while loading users.");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadAuthUsers();
  }, [loadAuthUsers]);

  const handleSaveSettings = () => {
    updatePlatformSettings({
      defaultGst,
      graceDays: Math.max(0, Number(graceDays) || 7),
      autoSuspend,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    setCreateSuccess("");
    setCreating(true);

    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          outletId: role === "super_admin" ? null : outletId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCreateError(json.error || "Failed to create user.");
      } else {
        setCreateSuccess(`Created ${json.user.email} (${json.user.role}) in Supabase Auth.`);
        setFullName("");
        setEmail("");
        setPassword("");
        await loadAuthUsers();
      }
    } catch {
      setCreateError("Network error while creating user.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (user: UserProfile) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, active: !user.active }),
      });
      if (res.ok) {
        setAuthUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, active: !u.active } : u))
        );
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings & Auth Users"
        description="Configure global GST defaults, subscription grace windows, and real Supabase Auth accounts for Super Admins and Restaurant Owners."
      />
      <SecondFactor/>


      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tax & Subscription Rules */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-soft p-6 space-y-5 h-fit">
          <div className="flex items-center gap-2 text-ink-950 font-extrabold">
            <ShieldCheck className="w-5 h-5 text-brand-600" />
            <h2>Tax &amp; Subscription Rules</h2>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">
                Default Restaurant GST Rule
              </label>
              <select
                value={defaultGst}
                onChange={(e) => setDefaultGst(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
              >
                <option>5% GST (2.5% CGST + 2.5% SGST)</option>
                <option>18% GST (9% CGST + 9% SGST)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">
                Renewal Grace Period (Days)
              </label>
              <input
                type="number"
                value={graceDays}
                onChange={(e) => setGraceDays(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
              />
            </div>

            <label className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-200/70 cursor-pointer">
              <div>
                <p className="text-xs font-extrabold text-ink-950">
                  Auto-Suspend Expired Trials &amp; Subscriptions
                </p>
                <p className="text-[11px] text-gray-500">
                  Automatically lock POS &amp; portals when 30-day trial or annual plan ends
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoSuspend}
                onChange={(e) => setAutoSuspend(e.target.checked)}
                className="rounded text-brand-600"
              />
            </label>

            <button
              type="button"
              onClick={handleSaveSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 shadow-brand"
            >
              {saved && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
              <span>{saved ? "Saved to Supabase" : "Save Changes"}</span>
            </button>
          </div>
        </div>

        {/* Supabase Auth Users */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-soft p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-ink-950 font-extrabold">
                <Users className="w-5 h-5 text-brand-600" />
                <h2>Supabase Auth Accounts</h2>
              </div>
              <button
                type="button"
                onClick={loadAuthUsers}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {usersError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{usersError}</span>
              </div>
            )}

            {loadingUsers ? (
              <p className="text-xs text-gray-500 py-4">Loading accounts from Supabase Auth...</p>
            ) : authUsers.length === 0 ? (
              <p className="text-xs text-gray-500 py-4">No accounts found in user_profiles yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {authUsers.map((usr) => {
                  const linkedOutlet = usr.outletId
                    ? brandOutlets.find((b) => b.id === usr.outletId)
                    : null;
                  return (
                    <div
                      key={usr.id}
                      className="p-3.5 rounded-xl border border-gray-200/80 bg-gray-50/70 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-ink-950">
                          {usr.fullName}{" "}
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-brand-50 text-brand-700 ml-1">
                            {usr.role.replace("_", " ")}
                          </span>
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {usr.email}
                          {linkedOutlet
                            ? ` · ${linkedOutlet.brandName} (${linkedOutlet.outletName})`
                            : usr.role === "super_admin"
                              ? " · Global Platform Access"
                              : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(usr)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                          usr.active
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-gray-200 bg-white text-gray-500 hover:bg-gray-100"
                        }`}
                      >
                        {usr.active ? "Active" : "Disabled"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Create New Supabase Auth User */}
          <form
            onSubmit={handleCreateUser}
            className="bg-white rounded-2xl border border-gray-200/80 shadow-soft p-6 space-y-4"
          >
            <h3 className="text-sm font-extrabold text-ink-950 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-brand-600" /> Create Real Login Account (Supabase Auth)
            </h3>

            {createError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {createError}
              </div>
            )}
            {createSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                {createSuccess}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name (e.g. Arjun Menon)"
                className="px-3.5 py-2.5 rounded-xl border border-gray-200"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (e.g. owner@restaurant.in)"
                className="px-3.5 py-2.5 rounded-xl border border-gray-200"
              />
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 8 characters)"
                className="px-3.5 py-2.5 rounded-xl border border-gray-200"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
              >
                <option value="owner">Restaurant Owner</option>
                <option value="staff">Restaurant Staff / Cashier</option>
                <option value="super_admin">Super Admin</option>
              </select>

              {role !== "super_admin" && (
                <select
                  value={outletId}
                  onChange={(e) => setOutletId(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
                >
                  {brandOutlets.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.brandName} — {b.outletName} ({b.city})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 shadow-brand disabled:opacity-60"
            >
              <span>{creating ? "Creating Account..." : "Create Supabase Auth User"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
