"use client";

import React, { useState } from "react";
import {
  ReceiptIndianRupee,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Printer,
  CreditCard,
  Banknote,
  Smartphone,
  Building2,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { BrandOutlet } from "@/types/pos";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";

interface EnrichedInvoice extends BrandOutlet {
  invoiceNo: string;
  gstAmount: number;
  grandTotal: number;
}

export default function SuperAdminInvoicesPage() {
  const { brandOutlets, markOutletInvoicePaid } = usePos();
  const [filter, setFilter] = useState<"all" | "paid" | "due" | "overdue">("all");
  const [remindedId, setRemindedId] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<EnrichedInvoice | null>(null);
  const [payModalInvoice, setPayModalInvoice] = useState<EnrichedInvoice | null>(null);
  const [payMethod, setPayMethod] = useState<"UPI" | "NEFT / IMPS" | "Card" | "Razorpay Link">("UPI");
  const [payRef, setPayRef] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const enriched:EnrichedInvoice[]=brandOutlets.map(o=>{
    const fee=o.billingCycle==="monthly"?{"Core POS":1099,"Growth Suite":1899,Enterprise:2999}[o.plan]:o.annualFee;
    return {...o,annualFee:fee,invoiceNo:"RK-"+o.id+"-"+o.renewalDate.replaceAll(" ",""),gstAmount:Number((fee*.18).toFixed(2)),grandTotal:Number((fee*1.18).toFixed(2))};
  });

  const filtered = enriched.filter((i) => (filter === "all" ? true : i.paymentStatus === filter));
  const collected = enriched
    .filter((i) => i.paymentStatus === "paid")
    .reduce((s, i) => s + i.grandTotal, 0);
  const pending = enriched
    .filter((i) => i.paymentStatus !== "paid")
    .reduce((s, i) => s + i.grandTotal, 0);
  const pendingCount = enriched.filter((i) => i.paymentStatus !== "paid").length;

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInvoice) return;
    if(!await markOutletInvoicePaid(payModalInvoice.id, payMethod, payRef.trim()))return;
    showToast(
      `Invoice ${payModalInvoice.invoiceNo} (₹${payModalInvoice.grandTotal.toLocaleString("en-IN")}) marked Paid via ${payMethod} & synced across all Super Admin pages!`
    );
    setPayModalInvoice(null);
    setPayRef("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices & Billing Ledger"
        description="Track SaaS subscription invoices, 18% GST tax totals, record payments, download tax invoices, and prepare renewal reminder emails."
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1A3A2A] text-white px-4 py-3 rounded-2xl shadow-elevated text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#7CD85E] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Collected (Incl. GST)"
          value={`₹${collected.toLocaleString("en-IN")}`}
          subtext="Settled annual licenses"
          subtextTone="positive"
          icon={CheckCircle2}
          iconBg="bg-[#D9F8E5]"
          iconColor="text-[#1E873C]"
          sparkColor="green"
        />
        <StatCard
          label="Pending / Overdue"
          value={`₹${pending.toLocaleString("en-IN")}`}
          subtext={`${pendingCount} invoice(s) awaiting payment`}
          subtextTone={pending > 0 ? "warning" : "positive"}
          icon={Clock}
          iconBg="bg-[#FFDF8E]"
          iconColor="text-[#D97706]"
          sparkColor="gold"
        />
        <StatCard
          label="Total GST Invoices"
          value={enriched.length}
          subtext="18% IGST compliant billing"
          icon={ReceiptIndianRupee}
          iconBg="bg-[#E5DCFF]"
          iconColor="text-[#6D4AFF]"
          sparkColor="lavender"
        />
      </div>

      <div className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft overflow-hidden">
        <div className="p-4 border-b border-[#EDF4EA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {(["all", "paid", "due", "overdue"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase transition ${
                  filter === tab
                    ? "bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white shadow-brand"
                    : "bg-[#F2FAE6] text-[#247634] hover:bg-[#E4F5CC]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold text-[#64748B]">
            Showing {filtered.length} of {enriched.length} invoices
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7FCF4] text-[11px] font-extrabold uppercase tracking-wider text-[#5A6B62] border-b border-[#EDF4EA]">
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Brand &amp; Outlet</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Base + 18% GST</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F6ED] text-sm">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#FAFDF8] transition">
                  <td className="py-3.5 px-4 font-mono text-xs font-extrabold text-[#16212E]">
                    {inv.invoiceNo}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-extrabold text-[#16212E]">{inv.brandName}</p>
                    <p className="text-xs text-[#64748B]">
                      {inv.outletName} · {inv.city}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-full bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold">
                      {inv.plan}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-extrabold text-[#16212E]">
                      ₹{inv.grandTotal.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      ₹{inv.annualFee.toLocaleString("en-IN")} + ₹{inv.gstAmount.toLocaleString("en-IN")} GST
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold uppercase ${
                        inv.paymentStatus === "paid"
                          ? "bg-[#E7F9EC] text-[#1E873C]"
                          : inv.paymentStatus === "due"
                            ? "bg-[#FFF4D6] text-[#92400E]"
                            : "bg-[#FFEDD5] text-[#C2410C]"
                      }`}
                    >
                      {inv.paymentStatus === "overdue" && <AlertCircle className="w-3.5 h-3.5" />}
                      {inv.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => setSelectedInvoice(inv)}
                      className="px-3 py-1.5 rounded-full bg-[#F2F7F0] hover:bg-[#E4F0DF] text-xs font-extrabold text-[#16212E] transition"
                    >
                      View Invoice
                    </button>
                    {inv.paymentStatus !== "paid" && (
                      <>
                        <button
                          onClick={() => {
                            if(!inv.ownerEmail)return alert("No billing contact is configured.");
                            location.href="mailto:"+encodeURIComponent(inv.ownerEmail)+"?subject=Subscription%20renewal&body="+encodeURIComponent("Please sign in to renew "+inv.brandName+" at "+location.origin+"/login");
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF4D6] hover:bg-[#FDE8B0] text-[#92400E] text-xs font-extrabold transition"
                        >
                          <Send className="w-3 h-3" />
                          <span>{remindedId === inv.id ? "Sent!" : "Remind"}</span>
                        </button>
                        <button
                          onClick={() => {
                            setPayModalInvoice(inv);
                            setPayRef("");
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
                        >
                          Pay / Mark Paid
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST Tax Invoice Preview & Print Modal */}
      <Modal
        open={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice ? `GST Tax Invoice — ${selectedInvoice.invoiceNo}` : "Tax Invoice"}
        maxWidth="max-w-lg"
      >
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-[#F7FCF4] border border-[#DCEFD3] text-sm space-y-3">
              <div className="flex items-start justify-between pb-3 border-b border-[#DCEFD3]">
                <div>
                  <p className="font-extrabold text-[#16212E] text-base">DinePulse Technologies Pvt. Ltd.</p>
                  <p className="text-[11px] text-[#64748B]">GSTIN: 29AABCD4519K1Z8 · SAC: 998314 (SaaS)</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase ${
                    selectedInvoice.paymentStatus === "paid"
                      ? "bg-[#E7F9EC] text-[#1E873C]"
                      : "bg-[#FFF4D6] text-[#92400E]"
                  }`}
                >
                  {selectedInvoice.paymentStatus}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Billed To</span>
                  <strong className="text-[#16212E]">{selectedInvoice.brandName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Outlet</span>
                  <span className="font-semibold text-[#16212E]">
                    {selectedInvoice.outletName}, {selectedInvoice.city}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Subscription Plan</span>
                  <span className="font-bold text-[#1E873C]">{selectedInvoice.plan} ({selectedInvoice.billingCycle||"annual"})</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E4F0DF]">
                  <span className="text-[#64748B]">License Subtotal</span>
                  <span className="font-bold">₹{selectedInvoice.annualFee.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">IGST (18%)</span>
                  <span className="font-bold">₹{selectedInvoice.gstAmount.toLocaleString("en-IN")}</span>
                </div>
                <div className="pt-2 border-t border-[#CBE7BE] flex justify-between font-extrabold text-base text-[#16212E]">
                  <span>Grand Total</span>
                  <span className="text-[#1E873C]">₹{selectedInvoice.grandTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-4 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </button>
              {selectedInvoice.paymentStatus !== "paid" ? (
                <button
                  type="button"
                  onClick={() => {
                    const inv = selectedInvoice;
                    setSelectedInvoice(null);
                    setPayModalInvoice(inv);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-xs font-extrabold shadow-brand"
                >
                  Collect Payment Now
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="flex-1 py-2.5 px-4 rounded-full bg-[#2E9240] text-white text-xs font-extrabold"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Record / Pay Invoice Modal */}
      <Modal
        open={!!payModalInvoice}
        onClose={() => setPayModalInvoice(null)}
        title={payModalInvoice ? `Settle Invoice ${payModalInvoice.invoiceNo}` : "Settle Invoice"}
      >
        {payModalInvoice && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F7FCF4] border border-[#DCEFD3] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#64748B]">{payModalInvoice.brandName}</p>
                <p className="text-[11px] text-[#7C8E84]">{payModalInvoice.plan} · Incl. 18% GST</p>
              </div>
              <span className="text-2xl font-extrabold text-[#1E873C]">
                ₹{payModalInvoice.grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">Payment Method</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { label: "UPI", icon: Smartphone },
                    { label: "NEFT / IMPS", icon: Building2 },
                    { label: "Card", icon: CreditCard },
                    { label: "Razorpay Link", icon: Banknote },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      type="button"
                      key={m.label}
                      onClick={() => setPayMethod(m.label)}
                      className={`p-3 rounded-2xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                        payMethod === m.label
                          ? "bg-[#E7F9EC] border-[#2E9240] text-[#1E873C]"
                          : "border-[#E4F0DF] text-[#4E6458] hover:bg-[#F7FCF4]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#16212E]">
                Transaction / UTR Reference (Optional)
              </label>
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="e.g. UTR4329810445"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#DCEAD5] text-xs font-semibold focus:outline-none focus:border-[#43B856]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-sm font-extrabold shadow-brand"
            >
              Confirm ₹{payModalInvoice.grandTotal.toLocaleString("en-IN")} Paid ({payMethod})
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
