"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Power,
  Mail,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface SubAdminRecord {
  id: string;
  full_name: string;
  email: string;
  role: string;
  active: boolean;
  admin_title?: string;
  admin_permissions: string[];
  created_at: string;
}

const PERMISSION_MODULES = [
  { id: "overview", label: "Overview & Reports" },
  { id: "sales", label: "Sales & Demo Leads" },
  { id: "enquiries", label: "Contact Enquiries" },
  { id: "tickets", label: "Support & Plan Requests" },
  { id: "outlets", label: "Brands & Outlets" },
  { id: "themes", label: "Themes & Branding" },
  { id: "invoices", label: "Invoices & Billing" },
  { id: "settings", label: "Website & Settings" },
];

export default function SuperAdminSubAdminsPage() {
  const [subAdmins, setSubAdmins] = useState<SubAdminRecord[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Create Form State
  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("Operations Sub-Admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState<string[]>([
    "overview",
    "sales",
    "enquiries",
    "tickets",
    "themes",
  ]);

  const loadSubAdmins = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/sub-admins", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load sub-admins.");
      setSubAdmins(Array.isArray(json.subAdmins) ? json.subAdmins : []);
      setCurrentUserId(json.currentUserId || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sub-admins.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSubAdmins();
  }, []);

  const togglePermission = (permId: string) => {
    setPermissions((prev) =>
      prev.includes(permId) ? prev.filter((p) => p !== permId) : [...prev, permId],
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/sub-admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, title, email, password, permissions }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not create sub-admin.");

      setNotice(`Sub-admin account created for ${fullName} (${email}).`);
      setFullName("");
      setEmail("");
      setPassword("");
      await loadSubAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create sub-admin.");
    } finally {
      setCreating(false);
    }
  };

  const changeModules=async (member:SubAdminRecord,id:string)=>{
    if(busyId)return;
    const current=member.admin_permissions;
    const permissions=current.includes(id)?current.filter(p=>p!==id):[...current,id];
    if(!permissions.length){setError("Keep one module or disable the account.");return;}
    setBusyId(member.id);setError("");setNotice("");
    try{
      const res=await fetch("/api/admin/sub-admins",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:member.id,permissions})});
      if(!res.ok)throw Error();
      setSubAdmins(prev=>prev.map(m=>m.id===member.id?{...m,admin_permissions:permissions}:m));
      setNotice("Permissions updated.");
    }catch{setError("Permissions were not saved.");}
    finally{setBusyId(null);}
  };

  const toggleActive = async (member: SubAdminRecord) => {
    if (busyId) return;
    setBusyId(member.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/sub-admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, active: !member.active }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update status.");
      setSubAdmins((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, active: !member.active } : m)),
      );
      setNotice(
        `${member.full_name} is now ${!member.active ? "Active" : "Disabled"}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sub-Admin Team"
        description="Create real Supabase-authenticated SaaS Sub-Admins, assign module access, and manage account status."
        action={
          <button
            type="button"
            onClick={() => void loadSubAdmins()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCEAD5] bg-white px-4 py-2 text-xs font-extrabold text-[#1E873C] hover:bg-[#F4FAF0] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        }
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: CREATE SUB-ADMIN FORM */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 rounded-3xl bg-white border border-[#E3EFE0] shadow-soft p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#EDF4EA]">
            <div className="size-10 rounded-xl bg-[#ECF9E6] text-[#1E873C] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#16212E]">Add New Sub-Admin</h2>
              <p className="text-xs text-[#64748B]">
                Creates a live login in Supabase Auth &amp; user_profiles.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                Full Name
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Karthik Sundaram"
                className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2E9240] focus:bg-white"
              />
            </div>

            <div>
              <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                Role Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Onboarding & Support Manager"
                className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2E9240] focus:bg-white"
              />
            </div>

            <div>
              <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                Login Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8AA092] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="subadmin@rakvih.in"
                  className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2E9240] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-extrabold text-[#16212E] block mb-1">
                Initial Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#8AA092] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2E9240] focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-1">
              <label className="text-xs font-extrabold text-[#16212E] block mb-2">
                Module Permissions
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PERMISSION_MODULES.map((mod) => {
                  const checked = permissions.includes(mod.id);
                  return (
                    <label
                      key={mod.id}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        checked
                          ? "bg-[#ECF9E6] border-[#9AD489] text-[#1A592C]"
                          : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(mod.id)}
                        className="rounded text-[#2E9240]"
                      />
                      <span className="truncate">{mod.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2E9240] to-[#39A94B] hover:brightness-105 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition"
          >
            <UserPlus className="w-4 h-4" />
            {creating ? "Creating Sub-Admin..." : "Create Sub-Admin Account"}
          </button>
        </form>

        {/* RIGHT: EXISTING SUB-ADMINS LIST */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-[#E3EFE0] shadow-soft overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDF4EA] bg-[#FAFDF8] flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#16212E] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1E873C]" />
              Platform Admins &amp; Sub-Admins ({subAdmins.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-[#64748B]">
              Loading admin team from database...
            </div>
          ) : subAdmins.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#64748B]">
              No sub-admins found yet.
            </div>
          ) : (
            <div className="divide-y divide-[#F0F5EE]">
              {subAdmins.map((member) => {
                const isSelf = member.id === currentUserId;
                return (
                  <div
                    key={member.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-[#16212E]">
                          {member.full_name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[10px] font-extrabold">
                          {member.admin_title || "Sub-Admin"}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full bg-[#103D2B] text-white text-[10px] font-extrabold">
                            You
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            member.active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {member.active ? "Active" : "Disabled"}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">{member.email || "Supabase Auth User"}</p>

                      <details className="text-xs"><summary className="cursor-pointer font-bold">Edit access ({member.admin_permissions.length})</summary>
                        <div className="grid gap-2 mt-2">
                          {PERMISSION_MODULES.map(m=><label key={m.id}><input type="checkbox" checked={member.admin_permissions.includes(m.id)} disabled={!!busyId} onChange={()=>void changeModules(member,m.id)}/> {m.label}</label>)}
                        </div>
                      </details>
                    </div>

                    {!isSelf && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {resetId === member.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="password"
                              minLength={8}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="New password (8+ chars)"
                              className="w-44 rounded-xl border border-[#DCEAD5] bg-[#FAFDF8] px-3 py-1.5 text-xs focus:outline-none focus:border-[#2E9240]"
                            />
                            <button
                              type="button"
                              disabled={busyId === member.id || newPassword.length < 8}
                              onClick={async () => {
                                setBusyId(member.id);
                                setError("");
                                setNotice("");
                                try {
                                  const res = await fetch("/api/admin/sub-admins", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: member.id, password: newPassword }),
                                  });
                                  const json = await res.json();
                                  if (!res.ok) throw new Error(json.error || "Reset failed.");
                                  setNotice(`Password updated for ${member.full_name} (${member.email}).`);
                                  setResetId(null);
                                  setNewPassword("");
                                } catch (err) {
                                  setError(err instanceof Error ? err.message : "Reset failed.");
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#103D2B] text-white text-xs font-extrabold disabled:opacity-50"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetId(null);
                                setNewPassword("");
                              }}
                              className="px-2.5 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setResetId(member.id);
                              setNewPassword("");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border border-[#DCEAD5] bg-[#F7FCF4] text-[#1E873C] hover:bg-[#ECF9E6] transition"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Reset Password
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === member.id}
                          onClick={() => void toggleActive(member)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border shrink-0 transition ${
                            member.active
                              ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          {busyId === member.id
                            ? "Updating..."
                            : member.active
                              ? "Disable"
                              : "Activate"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
