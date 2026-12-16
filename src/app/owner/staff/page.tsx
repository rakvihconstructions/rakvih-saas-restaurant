"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  KeyRound,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Copy,
  Check,
  Send,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { StaffMember } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface StaffAuthUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  staff_role?: string;
  active: boolean;
  created_at?: string;
}

interface StaffSharePayload {
  fullName: string;
  staffRole: string;
  email: string;
  phone?: string;
  loginUrl: string;
  setupLink?: string;
  hasPassword?: boolean;
}

export default function OwnerStaffPage() {
  const { staff, addStaff, toggleStaff, currentBrandOutlet } = usePos();
  const [form, setForm] = useState({
    name: "",
    role: "Captain" as StaffMember["role"],
    outlet: currentBrandOutlet?.outletName || "Main Branch",
    phone: "",
  });

  // Owner-Controlled Staff Portal Logins (POS / Captain / KDS / Store Manager Sub-Admin)
  const [authUsers, setAuthUsers] = useState<StaffAuthUser[]>([]);
  const [directoryId, setDirectoryId] = useState("");
  const [authForm, setAuthForm] = useState({
    fullName: "",
    staffRole: "Cashier",
    email: "",
    phone: "",
    password: "",
  });
  const [creatingAuth, setCreatingAuth] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [authMsg, setAuthMsg] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [shareCard, setShareCard] = useState<StaffSharePayload | null>(null);
  const [copied, setCopied] = useState(false);

  const loadStaffLogins = () => {
    fetch("/api/owner/staff-auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((json) => {
        if (json?.users) setAuthUsers(json.users);
      })
      .catch(() => setAuthErr("Could not load login accounts. Refresh to retry."));
  };

  useEffect(() => {
    loadStaffLogins();
  }, []);

  const [directoryBusy,setDirectoryBusy]=useState(false);
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if(directoryBusy)return;setDirectoryBusy(true);setAuthErr("");
    try{await addStaff({
      ...form,
      active: true,
      permissions:
        form.role === "Store Manager"
          ? ["Owner Sub-Admin", "Reports", "Orders", "Tables", "POS/KDS"]
          : form.role === "Cashier"
            ? ["POS Billing", "KOT", "Reprint Bill"]
            : form.role==="Head Chef"?["Kitchen Display"]:["Captain App", "Table Orders"],
    });
    }catch{setAuthErr("Could not save staff member.");return}finally{setDirectoryBusy(false)}
    setForm({
      name: "",
      role: "Captain",
      outlet: currentBrandOutlet?.outletName || "Main Branch",
      phone: "",
    });
  };

  const handleCreateStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    setAuthMsg("");
    setShareCard(null);
    setCreatingAuth(true);

    try {
      const res = await fetch("/api/owner/staff-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...authForm, directoryId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthErr(json.error || "Could not create staff login.");
        setCreatingAuth(false);
        return;
      }

      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setShareCard({
        fullName: authForm.fullName.trim(),
        staffRole: authForm.staffRole,
        email: authForm.email.trim().toLowerCase(),
        phone: authForm.phone.trim(),
        loginUrl: json.loginUrl || `${origin}/login`,
        setupLink: json.setupLink,
        hasPassword: Boolean(json.hasPassword),
      });
      setAuthMsg(
        json.hasPassword
          ? `Login created for ${authForm.email}. They can sign in immediately with their email and password.`
          : `Login created for ${authForm.email}. Share their setup link below via WhatsApp.`,
      );
      setDirectoryId("");
      setAuthForm({ fullName: "", staffRole: "Cashier", email: "", phone: "", password: "" });
      loadStaffLogins();
    } catch {
      setAuthErr("Network error while creating staff login.");
    } finally {
      setCreatingAuth(false);
    }
  };

  const handleResendLink = async (u: StaffAuthUser) => {
    if (resendingId) return;
    setResendingId(u.id);
    setAuthErr("");
    setAuthMsg("");
    try {
      const res = await fetch("/api/owner/staff-auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: u.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthErr(json.error || "Could not generate fresh link.");
        return;
      }
      const matchedDir = staff.find((s) => s.authUserId === u.id || s.id === u.id);
      setShareCard({
        fullName: u.full_name,
        staffRole: json.staffRole || u.staff_role || "Staff",
        email: json.email,
        phone: matchedDir?.phone,
        loginUrl: json.loginUrl,
        setupLink: json.setupLink,
      });
    } catch {
      setAuthErr("Network error while generating link.");
    } finally {
      setResendingId(null);
    }
  };

  const handleToggleStaffLogin = async (id: string, currentActive: boolean) => {
    const response = await fetch("/api/owner/staff-auth", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !currentActive }),
    });
    if (!response.ok) {
      setAuthErr("Could not change access. Try again.");
      return;
    }
    window.dispatchEvent(new Event("rk-refresh"));
    loadStaffLogins();
  };

  const buildStaffShareText = (card: StaffSharePayload) => {
    const brand = currentBrandOutlet?.brandName || "Rakvih POS";
    const lines = [
      `Hi ${card.fullName},`,
      ``,
      `Your *${card.staffRole}* login for *${brand}* is ready.`,
      `• Login URL: ${card.loginUrl}`,
      `• Email: ${card.email}`,
    ];
    if (card.setupLink) {
      lines.push(`• Set Password Link: ${card.setupLink}`);
    } else if (card.hasPassword) {
      lines.push(`Use the password shared by your manager to sign in.`);
    }
    return lines.join("\n");
  };

  const copyShareMessage = async () => {
    if (!shareCard) return;
    try {
      await navigator.clipboard.writeText(buildStaffShareText(shareCard));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setAuthErr("Clipboard unavailable. Copy the link manually.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Optional Terminal Logins"
        description="As the Restaurant Owner, you control who gets login access for POS, Captain, KDS, or Store Manager (sub-admin) — create or revoke staff logins anytime."
      />

      {/* Owner-Controlled Real Staff Auth Section */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#DCEAD5] shadow-soft space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[11px] font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5" /> Owner-Controlled Security
            </span>
            <h2 className="text-base font-extrabold text-ink-950 mt-1.5">
              Staff Login Accounts (POS / Captain / KDS / Store Manager Sub-Admin)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Set an initial password or leave it blank to generate a shareable setup link you can send
              directly on WhatsApp. Store Managers also get sub-admin access to Orders, Reports, and Tables.
            </p>
          </div>
        </div>

        {authErr && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authErr}</span>
          </div>
        )}
        {authMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{authMsg}</span>
          </div>
        )}

        {shareCard && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-emerald-950">
                Share Login with {shareCard.fullName} ({shareCard.staffRole})
              </p>
              <button
                type="button"
                onClick={() => setShareCard(null)}
                className="text-xs font-bold text-emerald-800 underline"
              >
                Dismiss
              </button>
            </div>
            <div className="rounded-xl bg-white border border-emerald-200 p-3 text-xs font-mono break-all space-y-1 text-ink-900">
              <p>
                <strong>Email:</strong> {shareCard.email}
              </p>
              <p>
                <strong>Login URL:</strong> {shareCard.loginUrl}
              </p>
              {shareCard.setupLink && (
                <p>
                  <strong>Setup Link:</strong> {shareCard.setupLink}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={buildWhatsAppUrl(shareCard.phone, buildStaffShareText(shareCard))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1FB858] px-4 py-2 text-xs font-extrabold text-white transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send via WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={copyShareMessage}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E873C] hover:bg-[#176E30] px-4 py-2 text-xs font-extrabold text-white transition"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Copied!" : "Copy Message"}</span>
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={handleCreateStaffLogin}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <input
            required
            placeholder="Staff Full Name"
            value={authForm.fullName}
            onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <select
            value={authForm.staffRole}
            onChange={(e) => setAuthForm({ ...authForm, staffRole: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="Cashier">Cashier (POS)</option>
            <option value="Captain">Captain (Waiter)</option>
            <option value="Head Chef">Head Chef (KDS)</option>
            <option value="Store Manager">Store Manager (Sub-Admin)</option>
            <option value="Kiosk">Kiosk</option>
            <option value="Display">Display</option>
          </select>
          <input
            type="email"
            required
            placeholder="Staff Login Email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <input
            type="tel"
            placeholder="WhatsApp Phone (optional)"
            value={authForm.phone}
            onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <input
            type="password"
            minLength={8}
            placeholder="Password (or blank for link)"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />

          <button
            type="submit"
            disabled={creatingAuth}
            className="px-4 py-2.5 rounded-xl bg-[#1E873C] hover:bg-[#176E30] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-brand disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>{creatingAuth ? "Creating..." : "Create Login"}</span>
          </button>
        </form>

        {authUsers.length > 0 && (
          <div className="pt-3 border-t border-gray-100 space-y-2">
            <p className="text-xs font-extrabold text-gray-500 uppercase tracking-wider">
              Active Staff Logins ({authUsers.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {authUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-ink-950 truncate">{u.full_name}</p>
                      <p className="text-[11px] text-gray-500 truncate flex items-center gap-1 mt-0.5">
                        <KeyRound className="w-3 h-3 shrink-0" />
                        <span>{u.email}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleStaffLogin(u.id, u.active)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 ${
                        u.active
                          ? "bg-emerald-50 text-emerald-700 hover:bg-red-50 hover:text-red-700"
                          : "bg-red-50 text-red-700 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                    >
                      {u.active ? "Active" : "Revoked"}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={resendingId === u.id}
                    onClick={() => handleResendLink(u)}
                    className="w-full py-1.5 px-3 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#146c35] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                  >
                    <Send className="w-3 h-3" />
                    <span>{resendingId === u.id ? "Generating..." : "Resend Link (WhatsApp)"}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floor Directory (No login required) */}
      <div className="space-y-4">
        <h2 className="text-sm font-extrabold text-ink-950">Outlet Floor Directory</h2>
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-soft flex flex-wrap items-center gap-3"
        >
          <input
            required
            placeholder="Staff Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as StaffMember["role"] })}
            className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="Store Manager">Store Manager</option>
            <option value="Cashier">Cashier</option>
            <option value="Captain">Captain</option>
            <option value="Head Chef">Head Chef</option>
          </select>
          <input
            placeholder="Phone (+91...)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-44 px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-brand"
          >
            + Add to Directory
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff.map((s) => (
            <div
              key={s.id}
              className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-soft space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-extrabold text-sm text-ink-950">{s.name}</p>
                  <p className="text-xs text-brand-600 font-bold">
                    {s.role} · {s.outlet}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{s.phone}</p>
                </div>
                <button
                  disabled={directoryBusy||s.role==="Owner"}
                  onClick={async()=>{setDirectoryBusy(true);setAuthErr("");try{await toggleStaff(s.id);loadStaffLogins()}catch{setAuthErr("Staff access was not changed.")}finally{setDirectoryBusy(false)}}}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    s.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {s.active ? "Active" : "Disabled"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
                {!s.authUserId && !authUsers.some((u) => u.id === s.id) && s.role !== "Owner" && (
                  <button
                    className="text-xs font-bold text-green-800 underline"
                    onClick={() => {
                      setDirectoryId(s.id);
                      setAuthForm({
                        fullName: s.name,
                        staffRole: s.role,
                        email: "",
                        phone: s.phone || "",
                        password: "",
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Invite login for this staff member
                  </button>
                )}
                {s.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-semibold text-gray-700"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
