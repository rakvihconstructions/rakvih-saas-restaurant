"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChefHat,
  CheckCircle2,
  Clock,
  UtensilsCrossed,
  Star,
  ArrowLeft,
  Receipt,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { usePos } from "@/context/PosContext";

export default function LiveOrderTrackingPage() {
  const params = useParams<{ orderId: string }>();
  const { orders, currentBrandOutlet } = usePos();
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const orderId = typeof params?.orderId === "string" ? params.orderId : "";
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F7FCF4] flex flex-col">
        <AppTopbar title="Live Order Tracking" badge="TRACKING" />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 border border-[#E6F1E0] shadow-soft text-center max-w-md w-full space-y-4">
            <h1 className="text-xl font-extrabold text-[#16212E]">No Active Order Found</h1>
            <p className="text-sm text-[#64748B]">Place an order from POS, QR Menu, or Storefront to track it live here.</p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2E9240] text-white text-xs font-extrabold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const steps = [
    { label: "Order Confirmed", done: true, icon: CheckCircle2 },
    { label: "Preparing in Kitchen", done: order.kotStatus !== "pending", icon: ChefHat },
    { label: "Ready to Serve", done: order.kotStatus === "ready" || order.kotStatus === "bumped", icon: Clock },
    { label: "Served / Handed Over", done: order.kotStatus === "bumped", icon: UtensilsCrossed },
  ];

  return (
    <div className="min-h-screen bg-[#F7FCF4] text-[#16212E] flex flex-col">
      <AppTopbar
        title="Live Order Tracking"
        subtitle={currentBrandOutlet?.brandName || "Spice Route Hospitality"}
        badge={`#${order.tokenNumber}`}
      />

      <main className="flex-1 max-w-lg w-full mx-auto p-4 sm:p-6 space-y-5">
        <div className="bg-gradient-to-br from-[#ECF9DE] via-[#F7FDF1] to-[#E6F5EC] rounded-3xl p-5 border border-[#DCEFD3] space-y-2">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-white text-[#1E873C] text-[11px] font-extrabold uppercase">
              {order.channel} · {order.tableNumber ? `Table ${order.tableNumber}` : order.type}
            </span>
            <span className="text-xs font-extrabold text-[#1E873C] uppercase">
              KDS: {order.kotStatus}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#16212E]">Token #{order.tokenNumber}</h1>
          <p className="text-xs text-[#5A6B62]">Order {order.orderNumber} · {order.paymentStatus==="paid"?"Paid":"Payment pending"}</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#E6F1E0] shadow-soft space-y-3">
          <h2 className="text-sm font-extrabold text-[#16212E]">Kitchen Progress</h2>
          <div className="space-y-2.5">
            {steps.map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.label}
                  className={`flex items-center gap-3 p-3 rounded-2xl border ${
                    st.done
                      ? "bg-[#E7F9EC] border-[#BFEAC9] text-[#1E873C]"
                      : "bg-[#F9FCF7] border-[#E8F2E4] text-[#94A3B8]"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-xs font-extrabold">{st.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#E6F1E0] shadow-soft space-y-3">
          <h2 className="text-sm font-extrabold text-[#16212E] flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-[#2E9240]" /> Digital GST Bill
          </h2>
          <div className="divide-y divide-[#F0F6ED] text-xs">
            {order.items.map((it) => (
              <div key={it.id} className="py-2 flex justify-between">
                <span className="font-bold text-[#16212E]">
                  {it.quantity}× {it.name}
                </span>
                <span className="font-extrabold text-[#16212E]">₹{it.price * it.quantity}</span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E6F1E0] flex justify-between text-sm font-extrabold text-[#1E873C]">
            <span>Total (Incl. GST)</span>
            <span>₹{order.total}</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#E6F1E0] shadow-soft text-center space-y-3">
          <h2 className="text-sm font-extrabold text-[#16212E]">How was your experience?</h2>
          {submitted ? (
            <p className="text-xs font-extrabold text-[#1E873C]">Thank you for rating us {rating}/5 stars!</p>
          ) : (
            <>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setRating(n)}
                    className={`p-2 rounded-full transition ${
                      n <= rating ? "text-[#F59E0B] bg-[#FFF6DE]" : "text-[#CBD5E1] bg-[#F8FAFC]"
                    }`}
                  >
                    <Star className="w-5 h-5 fill-current" />
                  </button>
                ))}
              </div>
              <button
                disabled={rating === 0}
                onClick={() => setSubmitted(true)}
                className="px-5 py-2 rounded-full bg-[#2E9240] disabled:opacity-40 text-white text-xs font-extrabold"
              >
                Submit Feedback
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
