"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Globe, KeyRound, Copy, Check, CheckCircle2, ReceiptText, Store, MessageCircle, Send } from "lucide-react";
import { Invoice, DeskDialog, invoiceFor, money } from "@/components/admin/ClientDesk";
import { annualFees, subscriptionAmount } from "@/lib/subscriptionFees";
import { usePos } from "@/context/PosContext";
import { BrandOutlet } from "@/types/pos";
import { hasModuleAccess } from "@/lib/planFeatures";
import { ActionReview, type Review } from "@/components/admin/ActionReview";
import { supabaseRest } from "@/lib/supabase/client";
import { buildActivationWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function SuperAdminOutletsPage() {
  const { brandOutlets, authProfile } = usePos();
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [invoiceOutlet, setInvoiceOutlet] = useState<BrandOutlet | null>(null);
  const [credentialsOutlet, setCredentialsOutlet] = useState<BrandOutlet | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);

  const OPTIONAL_ADDONS = [
    { id: "KDS", label: "Kitchen Display (KDS)" },
    { id: "Captain App", label: "Captain Waiter App" },
    { id: "Online Storefront", label: "Restaurant Website" },
    { id: "Token Display", label: "Token Display TV" },
    { id: "Self-Order Kiosk", label: "Self-Order Kiosk" },
    { id: "Inventory Pro", label: "Inventory & Recipes" },
  ];
  const empty = {
    brandName: "",
    outletName: "",
    ownerName: "",
    ownerEmail: "",
    phone: "",
    slug: "",
    city: "",
    outletType: "Fine Dine",
    plan: "Growth Suite" as BrandOutlet["plan"],
    cycle: "annual" as "annual" | "monthly",
    paymentRef: "",
    addons: [] as string[],
  };
  const [form, setForm] = useState(empty);
  const [createdWaUrl, setCreatedWaUrl] = useState("");
  const [resendingLink, setResendingLink] = useState(false);
  const [freshLink, setFreshLink] = useState("");
  const [parent, setParent] = useState("");
  const [status, setStatus] = useState("all");
  const [created, setCreated] = useState("");
  const filtered = brandOutlets.filter(
    (o) =>
      (status === "all" || o.status === status) &&
      [o.brandName, o.outletName, o.ownerEmail, o.city, o.slug]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const owners = Array.from(
    new Map(
      brandOutlets
        .filter((o) => o.ownerEmail)
        .map((o) => [JSON.stringify([o.brandName, o.ownerEmail?.toLowerCase()]), o]),
    ).values(),
  );
  function start() {
    setParent("");
    setForm(empty);
    setSlugEdited(false);
    setShowNew(true);
    setNotice("");
  }
  const handleCopyText = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setNotice("Clipboard unavailable. Select and copy the link manually.");
      return;
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const buildWelcomeMessage = (o: BrandOutlet) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://dinepulse.in";

    const hasWebsite = hasModuleAccess(o, "storefront") && o.websiteConfig?.published !== false;
    return [
      `Welcome to Rakvih POS — ${o.brandName} (${o.outletName})`,
      ``,
      `Your restaurant workspace is ready.`,
      `• Login Portal: ${origin}/login`,
      `• Outlet Slug: ${o.slug}`,
      `• Owner email: ${o.ownerEmail || ""}`,
      `• Active Plan: ${o.plan}`,
      hasWebsite ? `• Restaurant Website: ${origin}/r/${o.slug}` : `• Website is currently unavailable.`,
      ``,
      `Use your email invitation to choose a password or sign in with your existing owner account.`,
    ].join("\n");
  };

  const [review, setReview] = useState<Review | null>(null);
  const [notice, setNotice] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const draft = {
      ...form,
      brandName: form.brandName.trim(),
      outletName: form.outletName.trim(),
      ownerName: form.ownerName.trim(),
      city: form.city.trim(),
      ownerEmail: form.ownerEmail.trim().toLowerCase(),
      phone: form.phone.trim(),
      slug: slugify(form.slug),
      paymentRef: form.paymentRef.trim(),
      addons: form.plan === "Core POS" ? form.addons : [],
    };
    if (!draft.brandName || !draft.outletName || !draft.ownerName || !draft.city || !draft.slug) {
      setNotice("Enter a restaurant, branch, owner full name, city and valid outlet ID.");
      return;
    }
    if (draft.phone.replace(/\D/g, "").length < 10) {
      setNotice("Enter a valid 10-digit WhatsApp / phone number.");
      return;
    }
    if (draft.paymentRef.length < 5) {
      setNotice("Enter the verified payment reference (at least 5 characters) to activate this paid plan.");
      return;
    }
    if (brandOutlets.some((o) => o.slug === draft.slug)) {
      setNotice("This outlet ID is taken. Choose another one.");
      return;
    }
    setNotice("");
    const known = owners.some((o) => o.ownerEmail?.toLowerCase() === draft.ownerEmail);
    const payable = Math.round(subscriptionAmount(draft.plan, annualFees[draft.plan], draft.cycle) / 100);
    setShowNew(false);
    setReview({
      title: "Confirm paid outlet setup",
      summary: known
        ? "This owner will see the new outlet in their existing account."
        : "Activates the paid subscription immediately (no free trial) and generates a WhatsApp setup link for the owner.",
      back: () => setShowNew(true),
      details: [
        ["Brand", draft.brandName],
        ["Outlet", draft.outletName + " · " + draft.city],
        ["Restaurant type", draft.outletType],
        ["Owner", `${draft.ownerName} · ${draft.phone}`],
        ["Owner email", draft.ownerEmail],
        ["Paid plan", `${draft.plan} (${draft.cycle}) · ${money(payable)} incl. GST`],
        ...(draft.addons.length ? [["Extra add-ons", draft.addons.join(", ")] as [string, string]] : []),
        ["Payment ref", draft.paymentRef],
        [
          draft.plan === "Core POS" ? "Outlet ID" : "Website (unpublished)",
          (draft.plan === "Core POS" ? "" : "/r/") + draft.slug,
        ],
      ],
      action: "Activate paid outlet",
      run: async () => {
        const response = await fetch("/api/admin/approve-lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...draft, direct: true }),
        });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || "Outlet could not be created.");
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const waMsg = buildActivationWhatsAppMessage({
          brandName: draft.brandName,
          plan: result.plan,
          cycle: result.cycle,
          renewalLabel: result.renewalLabel,
          email: result.email,
          setupLink: result.setupLink || `${origin}/login`,
          loginUrl: `${origin}/login`,
          storefrontUrl: result.plan !== "Core POS" ? `${origin}/r/${result.slug}` : undefined,
        });
        setCreatedWaUrl(buildWhatsAppUrl(draft.phone, waMsg));
        setCreated(draft.brandName + " · " + draft.outletName);
        setNotice(
          (result.existingOwner ? "Added to the existing account for " : "Paid plan active for ") +
            result.email +
            ". Valid until " +
            result.renewalLabel +
            ".",
        );
        setSearch("");
        setStatus("all");
        window.dispatchEvent(new Event("rk-refresh"));
      },
    });
  }

  function reviewOutletStatus(outlet: BrandOutlet) {
    const suspend = outlet.status !== "suspended";
    const status = suspend ? "suspended" : outlet.subscriptionEndsAt ? "active" : "trial";
    setReview({
      title: suspend ? "Review outlet suspension" : "Review outlet restoration",
      summary: suspend
        ? "Suspension blocks the outlet’s restaurant apps and website access."
        : "Restoration makes access available when the outlet has a valid subscription or trial.",
      details: [
        ["Restaurant", outlet.brandName],
        ["Outlet", outlet.outletName],
        ["Access change", outlet.status + " → " + status],
      ],
      action: suspend ? "Suspend outlet" : "Restore outlet",
      danger: suspend,
      run: async () => {
        const result = await supabaseRest<unknown[]>("brand_outlets", {
          method: "PATCH",
          query: new URLSearchParams({ id: "eq." + outlet.id, status: "eq." + outlet.status }).toString(),
          body: { status },
        });
        if (result?.length !== 1) throw Error("The outlet status has changed. Refresh before continuing.");
        await supabaseRest("audit_logs", {
          method: "POST",
          body: {
            id: crypto.randomUUID(),
            actor: authProfile?.email || "Super Admin",
            action: suspend ? "Suspended outlet" : "Restored outlet",
            target: outlet.brandName + " · " + outlet.outletName,
            timestamp_label: new Date().toLocaleString("en-IN"),
          },
        }).catch(() => null);
        setNotice(outlet.outletName + (suspend ? " suspended." : " restored."));
        window.dispatchEvent(new Event("rk-refresh"));
      },
    });
  }

  return (
    <div className="client-desk">
      <header className="desk-hero">
        <div>
          <small>Client management</small>
          <h1>Brands &amp; Outlets</h1>
          <p>
            {brandOutlets.length} {brandOutlets.length === 1 ? "outlet" : "outlets"} ·{" "}
            {brandOutlets.filter((o) => o.status === "active").length} active ·{" "}
            {brandOutlets.filter((o) => o.status === "trial").length} on trial
          </p>
        </div>
        <button className="desk-btn" onClick={start}>
          <Plus size={18} />
          Add client or outlet
        </button>
      </header>
      {notice && !created && !showNew && <p role="status">{notice}</p>}
      <section className="desk-panel">
        <div className="desk-toolbar">
          <input
            type="search"
            aria-label="Find an outlet"
            placeholder="Search restaurant, city or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select aria-label="Outlet status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        {!filtered.length && <p className="p-6 text-center">No outlets found.</p>}
        {filtered.map((o) => (
          <article className="desk-row" key={o.id}>
            <div className="flex gap-3">
              <span className="rounded-2xl bg-green-50 p-3 self-start text-green-800">
                <Store size={21} />
              </span>
              <div className="min-w-0">
                <strong>{o.brandName}</strong>
                <p>
                  {o.outletName} · {o.city}
                </p>
                <p>{o.ownerEmail}</p>
              </div>
            </div>
            <div>
              <span className="desk-tag" data-state={o.status}>
                {o.status}
              </span>
              <p>{o.plan}</p>
              {hasModuleAccess(o, "storefront") && o.websiteConfig?.published !== false ? (
                <Link
                  target="_blank"
                  className="inline-flex gap-1 items-center text-xs font-bold text-green-700"
                  href={"/r/" + o.slug}
                >
                  <Globe size={14} />
                  {o.customDomain || "/r/" + o.slug}
                </Link>
              ) : (
                <p>{hasModuleAccess(o, "storefront") ? "Website draft" : "ID · " + o.slug}</p>
              )}
            </div>
            <div>
              <span className="desk-tag" data-state={o.paymentStatus}>
                {o.paymentStatus}
              </span>
              <p>
                <strong>{money(invoiceFor(o).grandTotal)}</strong> · {o.billingCycle || "annual"}
              </p>
              <p>
                {o.status === "trial" ? "Trial ends" : "Renewal"} {o.renewalDate}
              </p>
            </div>
            <div className="desk-actions">
              <button onClick={() => { setFreshLink(""); setCredentialsOutlet(o); }}>
                <KeyRound size={14} />
                Owner access
              </button>
              <button onClick={() => setInvoiceOutlet(o)}>
                <ReceiptText size={14} />
                Invoice
              </button>
              <button
                className={o.status === "suspended" ? "" : "warn"}
                onClick={() => reviewOutletStatus(o)}
              >
                {o.status === "suspended" ? "Restore" : "Suspend"}
              </button>
            </div>
          </article>
        ))}
      </section>
      {showNew && (
        <DeskDialog title="Add client or outlet" close={() => setShowNew(false)}>
          <form onSubmit={handleCreate}>
            <div className="bg-green-50 p-4 rounded-2xl mb-5">
              <span className="desk-label">01 / Owner account</span>
              <select
                aria-label="Client account"
                className="w-full"
                value={parent}
                onChange={(e) => {
                  const o = owners.find((b) => b.id === e.target.value);
                  setParent(e.target.value);
                  setSlugEdited(false);
                  setNotice("");
                  setForm({
                    ...empty,
                    brandName: o?.brandName || "",
                    ownerEmail: o?.ownerEmail || "",
                    outletType: o?.outletType || empty.outletType,
                  });
                }}
              >
                <option value="">New restaurant client</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    Add branch · {o.brandName} · {o.ownerEmail}
                  </option>
                ))}
              </select>
              <p className="mt-2">
                {parent
                  ? "The selected owner will have access to this branch."
                  : "Enter the owner’s email for an invitation, or select an existing client above to add a branch."}
              </p>
            </div>
            <div className="desk-cols">
              <label>
                Brand name
                <input
                  required
                  placeholder="Royal Biryani"
                  value={form.brandName}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      brandName: e.target.value,
                      slug: slugEdited
                        ? form.slug
                        : slugify(e.target.value + " " + form.outletName).slice(0, 80),
                    })
                  }
                />
              </label>
              <label>
                Outlet / branch
                <input
                  required
                  placeholder="Anna Nagar"
                  value={form.outletName}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      outletName: e.target.value,
                      slug: slugEdited
                        ? form.slug
                        : slugify(form.brandName + " " + e.target.value).slice(0, 80),
                    })
                  }
                />
              </label>
              <label>
                Owner full name
                <input
                  required
                  placeholder="Arjun Kumar"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                />
              </label>
              <label>
                Owner email
                <input
                  type="email"
                  required
                  readOnly={!!parent}
                  placeholder="owner@example.com"
                  value={form.ownerEmail}
                  onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                />
              </label>
              <label>
                WhatsApp / Phone
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
              <label>
                City
                <input
                  required
                  placeholder="Chennai"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </label>
              <label>
                Restaurant type
                <select
                  value={form.outletType}
                  onChange={(e) => setForm({ ...form, outletType: e.target.value })}
                >
                  {Array.from(
                    new Set([
                      "Fine Dine",
                      "QSR & Fast Food",
                      "Cafe & Bakery",
                      "Cloud Kitchen",
                      form.outletType,
                    ]),
                  ).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Unique outlet ID
                <input
                  required
                  maxLength={80}
                  placeholder="royal-biryani-anna-nagar"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") });
                  }}
                />
              </label>
            </div>
            <div className="mt-6 space-y-3">
              <span className="desk-label">02 / Paid Subscription (No Free Trial)</span>
              <div className="desk-cols">
                <label>
                  Package
                  <select
                    aria-label="Subscription plan"
                    className="w-full"
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value as BrandOutlet["plan"] })}
                  >
                    {Object.entries(annualFees).map(([name, fee]) => (
                      <option key={name} value={name}>
                        {name} · {money(fee)}/year + GST
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Billing cycle
                  <select
                    aria-label="Billing cycle"
                    className="w-full"
                    value={form.cycle}
                    onChange={(e) => setForm({ ...form, cycle: e.target.value as "annual" | "monthly" })}
                  >
                    <option value="annual">Annual (12 months)</option>
                    <option value="monthly">Monthly (1 month)</option>
                  </select>
                </label>
              </div>
              {form.plan === "Core POS" && (
                <div className="rounded-xl border border-green-900/10 bg-green-50/50 p-3 space-y-2">
                  <p className="text-xs font-bold text-ink-900">Optional Add-ons for Core POS</p>
                  <div className="flex flex-wrap gap-2">
                    {OPTIONAL_ADDONS.map((addon) => {
                      const active = form.addons.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              addons: active
                                ? form.addons.filter((a) => a !== addon.id)
                                : [...form.addons, addon.id],
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                            active
                              ? "bg-[#1E873C] text-white border-[#1E873C]"
                              : "bg-white text-gray-700 border-gray-200 hover:border-green-400"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {addon.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <label>
                Verified payment reference (UPI / UTR / Razorpay ID)
                <input
                  required
                  minLength={5}
                  placeholder="e.g. UPI-435198201234"
                  value={form.paymentRef}
                  onChange={(e) => setForm({ ...form, paymentRef: e.target.value })}
                />
              </label>
            </div>
            {notice && (
              <p className="mt-3" role="alert">
                {notice}
              </p>
            )}
            <footer>
              <button type="button" className="desk-btn" onClick={() => setShowNew(false)}>
                Cancel
              </button>
              <button className="desk-btn dark">Review outlet</button>
            </footer>
          </form>
        </DeskDialog>
      )}
      <ActionReview review={review} close={() => setReview(null)} />
      {created && (
        <DeskDialog
          title="Outlet created"
          close={() => {
            setCreated("");
            setNotice("");
          }}
        >
          <div className="rounded-2xl bg-green-50 p-5">
            <CheckCircle2 className="mb-3 text-green-700" />
            <strong>{created}</strong>
            <p className="mt-2">{notice}</p>
          </div>
          <footer>
            {createdWaUrl && (
              <a
                href={createdWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="desk-btn"
                style={{ background: "#25D366", color: "#fff", borderColor: "#25D366" }}
              >
                <MessageCircle size={15} />
                Send Link via WhatsApp
              </a>
            )}
            <button
              className="desk-btn dark"
              onClick={() => {
                setCreated("");
                setCreatedWaUrl("");
                setNotice("");
              }}
            >
              Done
            </button>
          </footer>
        </DeskDialog>
      )}
      {invoiceOutlet && <Invoice outlet={invoiceOutlet} close={() => setInvoiceOutlet(null)} />}
      {/* Client Credentials Ready Modal */}
      {credentialsOutlet && (
        <DeskDialog title="Owner access" close={() => setCredentialsOutlet(null)}>
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">
                  {credentialsOutlet.brandName} — {credentialsOutlet.outletName}
                </p>
                <p className="text-emerald-700 mt-0.5">
                  Share the login address with the owner. They can sign in at{" "}
                  <span className="font-mono font-bold">/login</span> to manage their outlet.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                {
                  id: "slug",
                  label: "Outlet Slug",
                  value: credentialsOutlet.slug,
                },
                {
                  id: "key",
                  label: "Owner email",
                  value: credentialsOutlet.ownerEmail || "Unassigned",
                },
                {
                  id: "login",
                  label: "Owner Login URL",
                  value: typeof window !== "undefined" ? `${window.location.origin}/login` : "/login",
                },
                ...(hasModuleAccess(credentialsOutlet, "storefront") &&
                credentialsOutlet.websiteConfig?.published !== false
                  ? [
                      {
                        id: "website",
                        label: "Branded Restaurant Website",
                        value:
                          typeof window !== "undefined"
                            ? `${window.location.origin}/r/${credentialsOutlet.slug}`
                            : `/r/${credentialsOutlet.slug}`,
                      },
                    ]
                  : []),
              ].map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-gray-50 border border-gray-200"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                      {row.label}
                    </p>
                    <p className="font-mono font-bold text-ink-950 truncate mt-0.5">{row.value}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(row.id, row.value)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:border-brand-400 text-[11px] font-bold text-ink-900 shrink-0"
                  >
                    {copiedField === row.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-gray-500" /> Copy
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>

            {freshLink && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
                <p className="font-extrabold text-emerald-900">Fresh setup link ready:</p>
                <p className="font-mono text-[11px] break-all text-emerald-800">{freshLink}</p>
                <a
                  href={buildWhatsAppUrl(
                    credentialsOutlet.websiteConfig?.contactPhone,
                    buildActivationWhatsAppMessage({
                      brandName: credentialsOutlet.brandName,
                      plan: credentialsOutlet.plan,
                      cycle: credentialsOutlet.billingCycle,
                      renewalLabel: credentialsOutlet.renewalDate,
                      email: credentialsOutlet.ownerEmail || "",
                      setupLink: freshLink,
                      loginUrl: typeof window !== "undefined" ? `${window.location.origin}/login` : "/login",
                      storefrontUrl:
                        hasModuleAccess(credentialsOutlet, "storefront") && typeof window !== "undefined"
                          ? `${window.location.origin}/r/${credentialsOutlet.slug}`
                          : undefined,
                      isResend: true,
                    }),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" /> Send Fresh Link on WhatsApp
                </a>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={resendingLink || !credentialsOutlet.ownerEmail}
                onClick={async () => {
                  if (!credentialsOutlet.ownerEmail) return;
                  setResendingLink(true);
                  try {
                    const r = await fetch("/api/admin/resend-link", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: credentialsOutlet.ownerEmail }),
                    });
                    const j = await r.json();
                    if (r.ok && j.setupLink) setFreshLink(j.setupLink);
                    else setNotice(j.error || "Could not generate link.");
                  } finally {
                    setResendingLink(false);
                  }
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60"
              >
                <Send className="w-4 h-4" /> {resendingLink ? "Generating..." : "Resend Link (WhatsApp)"}
              </button>
              <button
                type="button"
                onClick={() => handleCopyText("welcome", buildWelcomeMessage(credentialsOutlet))}
                className="py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-brand transition"
              >
                {copiedField === "welcome" ? (
                  <>
                    <Check className="w-4 h-4" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" /> Copy Message
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCredentialsOutlet(null)}
                className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-ink-900 text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </DeskDialog>
      )}
    </div>
  );
}
