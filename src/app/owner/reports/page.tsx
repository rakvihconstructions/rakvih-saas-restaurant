"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";

export default function OwnerReportsPage() {
  const { orders: allOrders } = usePos();
  const [from, setFrom] = useState(""),
    [until, setUntil] = useState(""),
    [payment, setPayment] = useState("all");
  const orders = allOrders.filter((o) => {
    const date = new Date(o.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    return (
      (!from || date >= from) &&
      (!until || date <= until) &&
      (payment === "all" || o.paymentStatus === payment)
    );
  });

  const net = (o: (typeof orders)[number]) =>
    o.paymentStatus === "paid" && o.status !== "cancelled" ? o.total - (o.refunded || 0) : 0;
  const exportCsv = () => {
    const headers = [
      "OrderNo,Date,Channel,Type,Subtotal,Discount,CGST,SGST,Packaging,Total,Payment,PaymentStatus,Status,Refunded,NetReceived",
    ];
    const rows = orders.map(
      (o) =>
        `${o.orderNumber},${new Date(o.createdAt).toISOString()},${o.channel},${o.type},${o.subtotal},${o.discountAmount},${o.cgst},${o.sgst},${o.packagingCharge},${o.total},${o.paymentMode},${o.paymentStatus},${o.status},${(o.refunded || 0).toFixed(2)},${net(o).toFixed(2)}`,
    );
    const blob = new Blob([[...headers, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dinepulse-sales-gst-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales & GST Reports"
        description="Complete invoice ledger with CGST/SGST splits and CSV exports."
        action={
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-brand transition"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        }
      />

      <p className="text-sm font-semibold">
        Net received ₹{orders.reduce((sum, o) => sum + net(o), 0).toFixed(2)} · Refunds ₹
        {orders.reduce((sum, o) => sum + (o.refunded || 0), 0).toFixed(2)}. Refunds are grouped by original
        bill date.
      </p>
      <div className="flex flex-wrap gap-3 bg-white border rounded-2xl p-4">
        <label>
          From{" "}
          <input
            aria-label="Report start date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Through{" "}
          <input
            aria-label="Report end date"
            type="date"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </label>
        <select
          aria-label="Payment status filter"
          value={payment}
          onChange={(e) => setPayment(e.target.value)}
        >
          <option value="all">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>
        <a href="/owner/operations" className="font-bold text-green-800">
          Refunds and cash reconciliation
        </a>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-extrabold uppercase text-gray-500 border-b border-gray-100">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Subtotal</th>
                <th className="py-3 px-4">GST</th>
                <th className="py-3 px-4">Gross</th>
                <th className="py-3 px-4">Refunded</th>
                <th className="py-3 px-4">Net received</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50/50">
                  <td className="py-3 px-4 font-extrabold text-ink-950">{o.orderNumber}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-xs font-bold">{o.channel}</span>
                  </td>
                  <td className="py-3 px-4 capitalize text-gray-600">{o.type}</td>
                  <td className="py-3 px-4">₹{o.subtotal}</td>
                  <td className="py-3 px-4 text-gray-500">₹{(o.cgst + o.sgst).toFixed(2)}</td>
                  <td className="py-3 px-4 font-extrabold">₹{o.total}</td>
                  <td className="px-4">₹{(o.refunded || 0).toFixed(2)}</td>
                  <td className="px-4">₹{net(o).toFixed(2)}</td>
                  <td className="py-3 px-4 text-xs font-bold">
                    {o.paymentMode} · {o.paymentStatus}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase">
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
