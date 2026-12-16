"use client";

import React, { useState } from "react";
import { ReceiptText, Mail } from "lucide-react";
import { DeskDialog, Invoice, money, invoiceFor } from "@/components/admin/ClientDesk";
import { usePos } from "@/context/PosContext";
type EnrichedInvoice = ReturnType<typeof invoiceFor>;
export default function SuperAdminInvoicesPage() {
  const { brandOutlets } = usePos();
  const [filter, setFilter] = useState<"all" | "paid" | "due" | "overdue">("all");
  const [paymentError, setPaymentError] = useState("");
  const [recording, setRecording] = useState(false);
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<EnrichedInvoice | null>(null);
  const [payModalInvoice, setPayModalInvoice] = useState<EnrichedInvoice | null>(null);
  const [search, setSearch] = useState("");
  const [payRef, setPayRef] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const enriched = brandOutlets.map(invoiceFor);
  const filtered = enriched.filter(
    (i) =>
      (filter === "all" || i.paymentStatus === filter) &&
      [i.brandName, i.outletName, i.invoiceNo, i.ownerEmail]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  function reviewPayment(i: EnrichedInvoice) {
    setSelectedInvoice(null);
    setPayModalInvoice(i);
    setPayRef("");
    setPaymentVerified(false);
    setPaymentError("");
  }
  const collected = enriched.filter((i) => i.paymentStatus === "paid").reduce((s, i) => s + i.grandTotal, 0);
  const pending = enriched.filter((i) => i.paymentStatus !== "paid").reduce((s, i) => s + i.grandTotal, 0);
  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInvoice || recording || !paymentVerified) return;
    setPaymentError("");
    setRecording(true);
    try {
      const response = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manual: true,
          outletId: payModalInvoice.id,
          reference: payRef.trim(),
          cycle: payModalInvoice.billingCycle,
          expectedAmount: Math.round(payModalInvoice.grandTotal * 100),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.error || "Could not record payment.");
      showToast("Payment recorded and subscription renewed.");
      setPayModalInvoice(null);
      window.dispatchEvent(new Event("rk-refresh"));
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Could not record payment.");
    } finally {
      setRecording(false);
    }
  };

  return (
    <div className="client-desk">
      <header className="desk-hero">
        <div>
          <small>Subscription billing</small>
          <h1>Subscription Invoices</h1>
          <p>
            Current plans · {money(collected)} marked paid · {money(pending)} outstanding
          </p>
        </div>
        <a href="/super-admin/reports" className="desk-btn">
          View recorded payments
        </a>
      </header>
      {toast && <p role="status">{toast}</p>}
      <section className="desk-panel">
        <div className="desk-toolbar">
          <input
            aria-label="Find invoice"
            type="search"
            placeholder="Search by client or invoice ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-wrap gap-1">
            {(["all", "paid", "due", "overdue"] as const).map((tab) => (
              <button
                key={tab}
                aria-pressed={filter === tab}
                className="capitalize"
                onClick={() => setFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        {!filtered.length && <p className="p-6 text-center">No matching invoices.</p>}
        {filtered.map((i) => (
          <article key={i.id} className="desk-row">
            <div>
              <strong>{i.brandName}</strong>
              <p>
                {i.outletName} · {i.city}
              </p>
              <p>{i.invoiceNo}</p>
            </div>
            <div>
              <strong>{i.plan}</strong>
              <p className="capitalize">{i.billingCycle || "annual"}</p>
              <p>
                {i.status === "trial" ? "Trial ends" : "Renewal"} {i.renewalDate}
              </p>
            </div>
            <div>
              <span className="desk-tag" data-state={i.paymentStatus}>
                {i.paymentStatus}
              </span>
              <p>
                <strong>{money(i.grandTotal)}</strong>
              </p>
              <p>Includes {money(i.gstAmount)} GST</p>
            </div>
            <div className="desk-actions">
              <button onClick={() => setSelectedInvoice(i)}>
                <ReceiptText size={15} />
                View invoice
              </button>
              {i.paymentStatus !== "paid" && (
                <>
                  {i.ownerEmail && (
                    <button
                      onClick={() => {
                        location.href =
                          "mailto:" +
                          encodeURIComponent(i.ownerEmail!) +
                          "?subject=Subscription%20renewal&body=" +
                          encodeURIComponent(
                            "Please sign in to renew " +
                              i.brandName +
                              " · " +
                              i.outletName +
                              " at " +
                              location.origin +
                              "/login",
                          );
                      }}
                    >
                      <Mail size={15} />
                      Draft reminder
                    </button>
                  )}
                  <button onClick={() => reviewPayment(i)}>Review payment</button>
                </>
              )}
            </div>
          </article>
        ))}
      </section>
      {selectedInvoice && (
        <Invoice
          outlet={selectedInvoice}
          close={() => setSelectedInvoice(null)}
          pay={() => reviewPayment(selectedInvoice)}
        />
      )}
      {payModalInvoice && (
        <DeskDialog
          title="Record verified payment"
          close={() => {
            if (!recording) setPayModalInvoice(null);
          }}
        >
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F7FCF4] border border-[#DCEFD3] flex flex-wrap gap-3 items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#64748B]">
                  {payModalInvoice.brandName} · {payModalInvoice.outletName}
                </p>
                <p className="text-[11px] text-[#7C8E84]">
                  {payModalInvoice.plan} · {payModalInvoice.billingCycle} · Incl. 18% GST
                </p>
              </div>
              <span className="text-2xl font-extrabold text-[#1E873C]">
                ₹{payModalInvoice.grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E]">Transaction / UTR Reference</label>
              <input
                aria-label="Transaction reference"
                required
                minLength={5}
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="e.g. UTR4329810445"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#DCEAD5] text-xs font-semibold focus:outline-none focus:border-[#43B856]"
              />
            </div>

            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={paymentVerified}
                onChange={(e) => setPaymentVerified(e.target.checked)}
              />{" "}
              I verified receipt of the full amount. Recording it extends this outlet’s subscription.
            </label>
            {paymentError && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                {paymentError}
              </p>
            )}
            <button
              type="submit"
              disabled={recording || !paymentVerified || payRef.trim().length < 5}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-sm font-extrabold shadow-brand"
            >
              {recording ? "Recording…" : "Record verified payment"}
            </button>
          </form>
        </DeskDialog>
      )}
    </div>
  );
}
