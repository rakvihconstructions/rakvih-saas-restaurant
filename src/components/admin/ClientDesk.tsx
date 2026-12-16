"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X, Printer, ReceiptText } from "lucide-react";
import type { BrandOutlet } from "@/types/pos";
import { subscriptionFee, subscriptionAmount } from "@/lib/subscriptionFees";
import "./clientDesk.css";

export function DeskDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="desk-modal"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" aria-label="Close" onClick={close}>
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export const money = (amount: number) => "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function invoiceFor(o: BrandOutlet) {
  const fee = subscriptionFee(o.plan, o.annualFee, o.billingCycle);
  const grandTotal = subscriptionAmount(o.plan, o.annualFee, o.billingCycle || "annual") / 100;
  return {
    ...o,
    fee,
    grandTotal,
    gstAmount: Math.round((grandTotal - fee) * 100) / 100,
    invoiceNo: "RK-" + o.id + "-" + o.renewalDate.replaceAll(" ", ""),
  };
}
export function Invoice({
  outlet,
  close,
  pay,
}: {
  outlet: BrandOutlet;
  close: () => void;
  pay?: () => void;
}) {
  const o = invoiceFor(outlet);
  return (
    <DeskDialog title="Invoice preview" close={close}>
      <article className="desk-paper">
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <b className="flex items-center gap-2 text-lg">
            <ReceiptText />
            Rakvih Software
          </b>
          <span className="desk-tag" data-state={o.paymentStatus}>
            {o.paymentStatus}
          </span>
        </div>
        <h2 className="mt-6">Subscription invoice</h2>
        <p className="text-xs mt-1">{o.invoiceNo}</p>
        <div className="desk-cols my-6">
          <div>
            <small>Billed to</small>
            <strong>{o.brandName}</strong>
            <p>
              {o.outletName} · {o.city}
            </p>
            {o.ownerEmail}
          </div>
          <div>
            <small>{o.status === "trial" ? "Trial ends" : "Renewal date"}</small>
            <strong>{o.renewalDate}</strong>
            <p className="capitalize">{o.billingCycle || "annual"} billing</p>
          </div>
        </div>
        <div className="charge">
          <b>{o.plan}</b>
          <strong>{money(o.fee)}</strong>
        </div>
        <div className="charge">
          GST (18%)<span>{money(o.gstAmount)}</span>
        </div>
        <div className="charge text-lg font-bold">
          Total<strong>{money(o.grandTotal)}</strong>
        </div>
        <p className="text-xs mt-6">
          Current subscription summary · For reference only. This is not a tax invoice.
        </p>
      </article>
      <footer>
        <button className="desk-btn" onClick={() => window.print()}>
          <Printer size={16} />
          Print / Save PDF
        </button>
        {pay && o.paymentStatus !== "paid" && (
          <button className="desk-btn dark" onClick={pay}>
            Review payment
          </button>
        )}
      </footer>
    </DeskDialog>
  );
}
