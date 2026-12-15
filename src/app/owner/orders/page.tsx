"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  ChefHat,
  CheckCircle2,
  Truck,
  XCircle,
  MapPin,
  Phone,
  User,
  ExternalLink,
  IndianRupee,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Order, OrderChannel } from "@/types/pos";

const CHANNELS: ("All" | OrderChannel)[] = [
  "All",
  "Storefront",
  "POS",
  "QR",
  "Swiggy",
  "Zomato",
  "Kiosk",
];

export default function OwnerOrdersPage() {
  const {
    orders,
    brandOutlets,
    currentBrandOutlet,
    updateKotStatus,
    settleOrder,
    cancelOrder,
  } = usePos();

  const [scope, setScope] = useState<"current" | "all">("current");
  const [channel, setChannel] = useState<"All" | OrderChannel>("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed" | "cancelled">("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (scope === "current" && currentBrandOutlet) {
        const matchesOutlet =
          o.outletId === currentBrandOutlet.id ||
          o.outletSlug === currentBrandOutlet.slug ||
          (currentBrandOutlet.id === "bo-1" && o.outletId === "out-1");
        if (!matchesOutlet) return false;
      }
      if (channel !== "All" && o.channel !== channel) return false;
      if (statusFilter === "active" && (o.status === "completed" || o.status === "cancelled")) {
        return false;
      }
      if (statusFilter === "completed" && o.status !== "completed" && o.status !== "served") {
        return false;
      }
      if (statusFilter === "cancelled" && o.status !== "cancelled") return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const itemNames = o.items.map((i) => i.name.toLowerCase()).join(" ");
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          (o.customerName || "").toLowerCase().includes(q) ||
          (o.customerPhone || "").toLowerCase().includes(q) ||
          itemNames.includes(q)
        );
      }
      return true;
    });
  }, [orders, scope, currentBrandOutlet, channel, statusFilter, search]);

  const storefrontCount = orders.filter((o) => o.channel === "Storefront").length;
  const activeCount = orders.filter(
    (o) => o.status !== "completed" && o.status !== "cancelled"
  ).length;

  const badgeForOrder = (o: Order) => {
    if (o.status === "cancelled") return "bg-red-50 text-red-700 border-red-200";
    if (o.status === "completed" || o.status === "served") {
      return "bg-[#E6F8EB] text-[#1E873C] border-[#BBE7C6]";
    }
    if (o.kotStatus === "ready") return "bg-teal-50 text-teal-700 border-teal-200";
    if (o.kotStatus === "preparing") return "bg-[#FFF4D6] text-[#B46900] border-[#F6D77E]";
    return "bg-sky-50 text-sky-700 border-sky-200";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Orders & Web Storefront Dispatch"
        description="Manage incoming Direct Website (Storefront), POS, QR, Kiosk, Swiggy, and Zomato orders in real time."
        action={
          currentBrandOutlet && (
            <Link
              href={`/r/${currentBrandOutlet.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#2E9240] hover:bg-[#247634] text-white text-xs sm:text-sm font-extrabold shadow-brand transition"
            >
              <span>Open {currentBrandOutlet.brandName} Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )
        }
      />

      {/* Quick Summary Pills + Brand Scope */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`px-4 py-2 rounded-full text-xs font-extrabold border transition ${
              scope === "all"
                ? "bg-[#16212E] text-white border-[#16212E]"
                : "bg-white border-[#DCEAD5] text-[#2C4736] hover:bg-[#ECF9E6]"
            }`}
          >
            All Outlets ({orders.length})
          </button>
          {currentBrandOutlet && (
            <button
              type="button"
              onClick={() => setScope("current")}
              className={`px-4 py-2 rounded-full text-xs font-extrabold border transition ${
                scope === "current"
                  ? "bg-[#2E9240] text-white border-[#2E9240] shadow-brand"
                  : "bg-white border-[#DCEAD5] text-[#2C4736] hover:bg-[#ECF9E6]"
              }`}
            >
              {currentBrandOutlet.brandName} Only
            </button>
          )}
          <span className="px-3 py-1.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold">
            {activeCount} Active · {storefrontCount} Storefront Web
          </span>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#7C8E84] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, guest, dish..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#DCEAD5] bg-white text-xs sm:text-sm focus:outline-none focus:border-[#43B856]"
          />
        </div>
      </div>

      {/* Channel & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {CHANNELS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setChannel(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                channel === c
                  ? "bg-[#2E9240] text-white shadow-brand"
                  : "bg-white border border-[#DCEAD5] text-[#4A5C52] hover:bg-[#ECF9E6]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 bg-white p-1 rounded-full border border-[#E4F0DF]">
          {(
            [
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "completed", label: "Completed" },
              { id: "cancelled", label: "Cancelled" },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1 rounded-full text-xs font-extrabold transition ${
                statusFilter === st.id
                  ? "bg-[#16212E] text-white"
                  : "text-[#5A6B62] hover:bg-[#ECF9E6]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6F1E0] p-12 text-center space-y-2 text-[#64748B]">
          <ShoppingBag className="w-10 h-10 mx-auto opacity-40" />
          <p className="text-sm font-extrabold text-[#16212E]">No matching orders found</p>
          <p className="text-xs">
            Orders placed from any Restaurant Website (`/r/...`), POS, QR Table, or Kiosk appear here immediately.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((ord) => {
            const brand =
              brandOutlets.find(
                (b) => b.id === ord.outletId || (ord.outletSlug && b.slug === ord.outletSlug)
              ) || (ord.outletId === "out-1" ? brandOutlets[0] : undefined);

            return (
              <div
                key={ord.id}
                className="bg-white rounded-3xl border border-[#E6F1E0] shadow-soft p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-[#16212E]">
                          #{ord.orderNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFF8E2] text-[#1E873C] text-[10px] font-extrabold uppercase">
                          {ord.channel} · {ord.type}
                        </span>
                        {brand && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#334155] text-[10px] font-bold">
                            {brand.brandName}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#7A9183] mt-0.5">
                        Token #{ord.tokenNumber} ·{" "}
                        {new Date(ord.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full border text-[10px] font-extrabold uppercase ${badgeForOrder(
                          ord
                        )}`}
                      >
                        {ord.status.replace(/_/g, " ")}
                      </span>
                      <p className="text-base font-extrabold text-[#16212E] mt-1">₹{ord.total}</p>
                    </div>
                  </div>

                  {/* Customer & Delivery Info */}
                  <div className="rounded-2xl bg-[#F8FCF5] border border-[#E6F1E0] p-3 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold text-[#16212E]">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#2E9240]" />
                        {ord.customerName || "Walk-in Guest"}
                      </span>
                      {ord.customerPhone && (
                        <span className="inline-flex items-center gap-1 text-[#546B5D]">
                          <Phone className="w-3 h-3" /> {ord.customerPhone}
                        </span>
                      )}
                      {ord.tableNumber && (
                        <span className="text-[#1E873C]">Table {ord.tableNumber}</span>
                      )}
                    </div>
                    {ord.deliveryAddress && (
                      <p className="text-[11px] text-[#546B5D] flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#2E9240] shrink-0 mt-0.5" />
                        <span>{ord.deliveryAddress}</span>
                      </p>
                    )}
                  </div>

                  {/* Items Breakdown */}
                  <div className="space-y-1 text-xs text-[#334155]">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span>
                          <strong className="text-[#16212E]">{it.quantity}×</strong> {it.name}
                        </span>
                        <span className="font-bold">₹{it.price * it.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Dispatch & Billing Controls */}
                <div className="pt-3 border-t border-[#EFF6EA] flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#546B5D]">
                    <IndianRupee className="w-3.5 h-3.5 text-[#2E9240]" />
                    {ord.paymentMode} ({ord.paymentStatus})
                  </span>

                  {ord.status !== "cancelled" && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ord.kotStatus === "pending" && (
                        <button
                          type="button"
                          onClick={() => updateKotStatus(ord.id, "preparing")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF4D6] hover:bg-[#FDE68A] text-[#92400E] text-xs font-extrabold transition"
                        >
                          <ChefHat className="w-3.5 h-3.5" /> Preparing
                        </button>
                      )}
                      {(ord.kotStatus === "pending" || ord.kotStatus === "preparing") && (
                        <button
                          type="button"
                          onClick={() => updateKotStatus(ord.id, "ready")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C] text-xs font-extrabold transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                        </button>
                      )}
                      {ord.kotStatus !== "bumped" && (
                        <button
                          type="button"
                          onClick={() => updateKotStatus(ord.id, "bumped")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2E9240] hover:bg-[#247634] text-white text-xs font-extrabold transition"
                        >
                          <Truck className="w-3.5 h-3.5" />{" "}
                          {ord.type === "delivery" ? "Dispatch" : "Complete"}
                        </button>
                      )}
                      {ord.paymentStatus === "pending" && (
                        <button
                          type="button"
                          onClick={() => {if(confirm("Confirm receipt of ₹"+ord.total+" via UPI?"))void settleOrder(ord.id, "UPI")}}
                          className="px-3 py-1.5 rounded-full bg-[#16212E] text-white text-xs font-extrabold"
                        >
                          Record UPI payment
                        </button>
                      )}
                      {ord.status !== "completed" && ord.paymentStatus!=="paid" && (
                        <button
                          type="button"
                          onClick={() => cancelOrder(ord.id, "Cancelled by Owner Admin")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold transition"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
