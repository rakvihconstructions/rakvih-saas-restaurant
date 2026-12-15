"use client";

import React, { useMemo, useState } from "react";
import { Search, History, Phone, Award, Receipt, ShoppingBag, Globe, QrCode, Monitor } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { PlanGate } from "@/components/auth/PlanGate";
import { CustomerRecord } from "@/types/pos";

export default function OwnerCustomersPage() {
  const { customers, orders, currentBrandOutlet } = usePos();
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<"All" | "Platinum" | "Gold" | "Silver">("All");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  const outletCustomers = useMemo(() => {
    if (!currentBrandOutlet) return customers;
    return customers.filter((c) => {
      if (c.outletId && c.outletId === currentBrandOutlet.id) return true;
      if (c.outletSlug && c.outletSlug === currentBrandOutlet.slug) return true;
      if (!c.outletId && !c.outletSlug && currentBrandOutlet.id === "bo-1") return true;
      return false;
    });
  }, [customers, currentBrandOutlet]);

  const outletOrders = useMemo(() => {
    if (!currentBrandOutlet) return orders;
    return orders.filter(
      (o) =>
        o.outletId === currentBrandOutlet.id ||
        o.outletSlug === currentBrandOutlet.slug ||
        (currentBrandOutlet.id === "bo-1" && o.outletId === "out-1"),
    );
  }, [orders, currentBrandOutlet]);

  const filtered = useMemo(() => {
    return outletCustomers.filter((c) => {
      if (tierFilter !== "All" && c.tier !== tierFilter) return false;
      const q = search.toLowerCase().trim();
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
      );
    });
  }, [outletCustomers, search, tierFilter]);

  const getOrdersForCustomer = (c: CustomerRecord) => {
    const cDigits = c.phone.replace(/\D/g, "").slice(-10);
    return outletOrders.filter((o) => {
      const oDigits = (o.customerPhone || "").replace(/\D/g, "").slice(-10);
      if (cDigits.length >= 8 && oDigits === cDigits) return true;
      return (o.customerName || "").toLowerCase() === c.name.toLowerCase();
    });
  };

  const selectedOrders = selectedCustomer ? getOrdersForCustomer(selectedCustomer) : [];

  return (
    <PlanGate module="crm">
      <div className="space-y-6">
        <PageHeader
          title={`Guest CRM & Loyalty — ${currentBrandOutlet?.brandName || "Outlet"}`}
          description="Isolated per restaurant outlet. Auto-synced when guests register or order from your Branded Website, QR Menu, or POS."
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-[#7C8E84] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest by name, phone, or email..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#DCEAD5] bg-white text-sm focus:outline-none focus:border-[#43B856]"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#E4F0DF]">
            {(["All", "Platinum", "Gold", "Silver"] as const).map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                  tierFilter === tier
                    ? "bg-[#2E9240] text-white shadow-brand"
                    : "text-[#5A6B62] hover:bg-[#ECF9E6]"
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        <button
          className="rounded-full border px-5 py-2 bg-white font-bold text-green-800"
          onClick={() => {
            const quote = (v: unknown) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
            const text = [
              ["Name", "Visits", "Spend", "Points", "Tier"],
              ...filtered.map((c) => [c.name, c.visits, c.totalSpent, c.loyaltyPoints, c.tier]),
            ]
              .map((r) => r.map(quote).join(","))
              .join("\n");
            const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = "customer-segment.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Export filtered loyalty segment
        </button>
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E6F1E0] p-12 text-center space-y-2 text-[#64748B]">
            <ShoppingBag className="w-10 h-10 mx-auto opacity-40" />
            <p className="text-sm font-extrabold text-[#16212E]">
              No guests recorded for {currentBrandOutlet?.brandName || "this outlet"} yet
            </p>
            <p className="text-xs">
              When customers register or place an order on /r/{currentBrandOutlet?.slug}, their profile and
              loyalty points appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((c) => {
              const histCount = getOrdersForCustomer(c).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomer(c)}
                  className="text-left bg-white p-5 rounded-3xl border border-[#E6F1E0] shadow-soft hover:shadow-elevated hover:-translate-y-0.5 transition space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-[#16212E] truncate">{c.name}</p>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFF4D6] text-[#92400E] text-[10px] font-extrabold shrink-0">
                      {c.tier}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[#5A6B62] flex items-center gap-1.5 truncate">
                      <Phone className="w-3.5 h-3.5 text-[#2E9240] shrink-0" /> {c.phone}
                    </p>
                    {c.source && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3F8F1] text-[10px] font-bold text-[#4E6458] shrink-0">
                        {c.source === "Storefront" ? (
                          <Globe className="w-2.5 h-2.5" />
                        ) : c.source === "QR" ? (
                          <QrCode className="w-2.5 h-2.5" />
                        ) : (
                          <Monitor className="w-2.5 h-2.5" />
                        )}
                        {c.source}
                      </span>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#EFF6EA] flex justify-between text-xs">
                    <span className="text-[#64748B] font-semibold">{c.visits} Visits</span>
                    <span className="font-extrabold text-[#16212E]">
                      ₹{c.totalSpent.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#1E873C] inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> {c.loyaltyPoints} pts
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B3EE8]">
                      <History className="w-3 h-3" /> {histCount} Bill{histCount === 1 ? "" : "s"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Customer Order History Modal */}
        <Modal
          open={!!selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          title={selectedCustomer ? `${selectedCustomer.name} — Order History` : "Order History"}
          maxWidth="max-w-2xl"
        >
          {selectedCustomer && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 bg-[#F7FCF4] p-4 rounded-2xl border border-[#DCEFD3] text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#64748B]">Visits</p>
                  <p className="text-lg font-extrabold text-[#16212E]">{selectedCustomer.visits}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#64748B]">Lifetime Spend</p>
                  <p className="text-lg font-extrabold text-[#1E873C]">
                    ₹{selectedCustomer.totalSpent.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#64748B]">Loyalty Points</p>
                  <p className="text-lg font-extrabold text-[#5B3EE8]">{selectedCustomer.loyaltyPoints}</p>
                </div>
              </div>

              {selectedOrders.length === 0 ? (
                <div className="py-10 text-center space-y-2 text-[#64748B]">
                  <ShoppingBag className="w-8 h-8 mx-auto opacity-40" />
                  <p className="text-sm font-bold">
                    No live session bills recorded yet for this guest at {currentBrandOutlet?.brandName}.
                  </p>
                  <p className="text-xs">
                    New orders placed via your Website, POS, or QR Table Ordering appear here instantly.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                  {selectedOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 rounded-2xl bg-white border border-[#E6F1E0] shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-[#2E9240]" />
                          <span className="text-sm font-extrabold text-[#16212E]">
                            {ord.orderNumber} (#{ord.tokenNumber})
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[10px] font-extrabold uppercase">
                            {ord.channel}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-[#1E873C]">₹{ord.total}</span>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-[#7C8E84]">
                        <span>
                          {ord.tableNumber ? `Table ${ord.tableNumber}` : ord.type.toUpperCase()} ·{" "}
                          {ord.paymentMode} ({ord.paymentStatus})
                        </span>
                        <span>
                          {new Date(ord.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>
      </div>
    </PlanGate>
  );
}
