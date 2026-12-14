"use client";
import {payOrder} from "@/lib/checkout";

import React, { useEffect, useState } from "react";
import {
  QrCode,
  Bell,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  CreditCard,
  Search,
  ChefHat,
  X,
  Download,
  Copy,
  Check,
  User,
  Phone,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import { downloadTableQrPng } from "@/lib/qrCode";
import { usePos } from "@/context/PosContext";
import { OrderItem } from "@/types/pos";

interface QrTableOrderingViewProps {
  initialTableId?: string;
}

export function QrTableOrderingView({ initialTableId }: QrTableOrderingViewProps) {
  const {
    currentBrandOutlet,
    categories,
    menuItems,
    tables,
    orders,
    customers,
    createOrder,
    callWaiter,
    settleOrder,
  } = usePos();

  const [tableId, setTableId] = useState(initialTableId || tables[0]?.id || "t-1");
  const [selectedCat, setSelectedCat] = useState("all");
  const [vegOnly, setVegOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [origin, setOrigin] = useState("https://dinepulse.in");

  // Compulsory guest details before placing QR order
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      try {
        const savedName = sessionStorage.getItem("dinepulse_qr_guest_name");
        const savedPhone = sessionStorage.getItem("dinepulse_qr_guest_phone");
        if (savedName) setGuestName(savedName);
        if (savedPhone) setGuestPhone(savedPhone);
      } catch {
        // ignore
      }
      if (!initialTableId) {
        const params = new URLSearchParams(window.location.search);
        const qTable = params.get("table");
        if (qTable) {
          const match = tables.find(
            (t) => t.id === qTable || t.number.toLowerCase() === qTable.toLowerCase()
          );
          if (match) setTableId(match.id);
        }
      }
    }
  }, [initialTableId, tables]);

  useEffect(() => {
    if (initialTableId) {
      const match = tables.find(
        (t) => t.id === initialTableId || t.number.toLowerCase() === initialTableId.toLowerCase()
      );
      if (match) setTableId(match.id);
    }
  }, [initialTableId, tables]);

  // Recognize returning customer automatically when they type their 10-digit phone
  const cleanPhoneDigits = guestPhone.replace(/\D/g, "").slice(-10);
  const matchedCustomer =
    cleanPhoneDigits.length >= 10
      ? customers.find((c) => c.phone.replace(/\D/g, "").slice(-10) === cleanPhoneDigits)
      : undefined;

  useEffect(() => {
    if (matchedCustomer && !guestName.trim()) {
      setGuestName(matchedCustomer.name);
    }
  }, [matchedCustomer, guestName]);

  const selectedTable = tables.find((t) => t.id === tableId);
  if(!selectedTable||!currentBrandOutlet)return <p className="p-8">Scan a valid table QR code to order.</p>;
  const liveOrder = placedOrderId ? orders.find((o) => o.id === placedOrderId) : undefined;
  const brandName = currentBrandOutlet?.brandName || "Spice Route Kitchen";
  const outletName = currentBrandOutlet?.outletName || "Koramangala Flagship";
  const tableScanUrl = `${origin}/table/${selectedTable?.id || "t-1"}`;

  const filtered = menuItems.filter((m) => {
    if (!m.available) return false;
    if (selectedCat !== "all" && m.categoryId !== selectedCat) return false;
    if (vegOnly && m.vegType !== "veg") return false;
    if (search && !m.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const addToCart = (m: (typeof menuItems)[0]) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.menuItemId === m.id);
      if (ex) return prev.map((i) => (i.menuItemId === m.id ? { ...i, quantity: i.quantity + 1 } : i));
      return [
        ...prev,
        {
          id: `qr-${Date.now()}-${Math.random()}`,
          menuItemId: m.id,
          name: m.name,
          price: m.price,
          quantity: 1,
          vegType: m.vegType,
          station: m.station,
        },
      ];
    });
  };

  const updateQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const totalCount = cart.reduce((s, i) => s + i.quantity, 0);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !selectedTable) return;

    const trimmedName = guestName.trim();
    const digits = guestPhone.replace(/\D/g, "");
    if (trimmedName.length < 2) {
      setFormError("Please enter your full name before placing the order.");
      return;
    }
    if (digits.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number to receive live order updates & bill.");
      return;
    }

    setFormError(null);
    try {
      sessionStorage.setItem("dinepulse_qr_guest_name", trimmedName);
      sessionStorage.setItem("dinepulse_qr_guest_phone", guestPhone.trim());
    } catch {
      // ignore
    }

    const ord = await createOrder({
      type: "dine-in",
      channel: "QR",
      tableId: selectedTable.id,
      tableNumber: selectedTable.number,
      customerName: trimmedName,
      customerPhone: guestPhone.trim(),
      items: cart,
    });
    if(!ord)return;
    setPlacedOrderId(ord.id);
    setCart([]);
    setShowCart(false);
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(tableScanUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F7FCF4] flex flex-col">
      <AppTopbar
        title="QR Scan & Order"
        subtitle={`${brandName} · Table ${selectedTable?.number || "T-1"}`}
        badge="DINE-IN QR"
        rightSlot={
          <button
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ECF9E6] hover:bg-[#DCF2D1] border border-[#CBE7BE] text-[#1E873C] text-xs font-extrabold transition"
          >
            <QrCode className="w-3.5 h-3.5" /> Table QR
          </button>
        }
      />

      {/* Mobile-First Centered App Container */}
      <main className="flex-1 w-full max-w-lg mx-auto bg-white shadow-elevated min-h-[calc(100vh-3.5rem)] flex flex-col relative pb-24">
        {/* Pastel Mint-Lime Restaurant Header */}
        <div className="bg-gradient-to-br from-[#ECF9DE] via-[#F7FDF1] to-[#E6F5EC] text-[#16212E] p-5 rounded-b-3xl border-b border-[#DCEFD3] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E873C]">
                {brandName} · {outletName}
              </p>
              <h1 className="text-xl font-extrabold text-[#16212E]">Scan &amp; Order Menu</h1>
            </div>
            <select
              value={selectedTable?.id || ""}
              onChange={(e) => setTableId(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-white text-[#16212E] text-xs font-extrabold border border-[#CBE4BE] shadow-xs"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id} className="text-[#16212E]">
                  Table {t.number}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (!selectedTable) return;
                callWaiter(selectedTable.id);
                setWaiterCalled(true);
                setTimeout(() => setWaiterCalled(false), 3500);
              }}
              className="flex-1 py-2.5 rounded-full bg-white hover:bg-[#FFF6DE] text-[#16212E] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border border-[#DCEAD5] shadow-xs transition"
            >
              <Bell className="w-4 h-4 text-[#D97706]" />
              <span>{waiterCalled ? "Waiter Notified!" : "Call Waiter"}</span>
            </button>
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`px-4 py-2.5 rounded-full text-xs font-extrabold border transition ${
                vegOnly
                  ? "bg-[#2E9240] text-white border-[#2E9240] shadow-brand"
                  : "bg-white border-[#DCEAD5] text-[#247634]"
              }`}
            >
              ● Veg Only
            </button>
          </div>
        </div>

        {/* Live Order Tracker Banner */}
        {liveOrder && (
          <div className="mx-4 mt-4 p-4 rounded-2xl bg-[#E7F9EC] border border-[#BFEAC9] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#1E873C]">
                <ChefHat className="w-4 h-4" />
                <span className="text-xs font-extrabold">
                  Order #{liveOrder.tokenNumber} · {liveOrder.kotStatus.toUpperCase()}
                </span>
              </div>
              <span className="text-xs font-extrabold text-[#16212E]">₹{liveOrder.total}</span>
            </div>
            <p className="text-xs text-[#247634]">
              {liveOrder.customerName ? `For ${liveOrder.customerName} — ` : ""}
              {liveOrder.kotStatus === "ready"
                ? "Your food is ready and being served to your table!"
                : "Sent straight to Kitchen Display (KDS). Chefs are preparing your dishes."}
            </p>
            {liveOrder.paymentStatus === "pending" ? (
              <button
                onClick={() => payOrder(liveOrder.id)}
                className="w-full py-2.5 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-brand"
              >
                <CreditCard className="w-4 h-4" /> Pay Bill Now via UPI (₹{liveOrder.total})
              </button>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E873C]">
                <CheckCircle2 className="w-4 h-4" /> Bill Paid via UPI — Thank you!
              </div>
            )}
          </div>
        )}

        {/* Search & Categories */}
        <div className="p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7C8E84] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search biryani, paneer, cold brew..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F7FCF4] border border-[#DCEAD5] text-sm focus:outline-none focus:border-[#43B856]"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedCat("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                selectedCat === "all" ? "bg-[#2E9240] text-white shadow-brand" : "bg-[#F0F9E8] text-[#247634]"
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                  selectedCat === c.id ? "bg-[#2E9240] text-white shadow-brand" : "bg-[#F0F9E8] text-[#247634]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu List */}
        <div className="px-4 space-y-3">
          {filtered.map((item) => {
            const inCart = cart.find((c) => c.menuItemId === item.id);
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-3xl border border-[#E6F1E0] bg-white shadow-soft"
              >
                <div className="flex-1 min-w-0">
                  <span
                    className={`inline-block text-[10px] font-extrabold uppercase ${
                      item.vegType === "veg" ? "text-[#1E873C]" : "text-[#B45309]"
                    }`}
                  >
                    ● {item.vegType} {item.bestseller ? "· ★ Bestseller" : ""}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#16212E] truncate">{item.name}</h3>
                  <p className="text-xs text-[#64748B] line-clamp-2 mt-0.5">{item.description}</p>
                  <p className="text-sm font-extrabold text-[#1E873C] mt-1.5">₹{item.price}</p>
                </div>

                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 rounded-2xl object-cover border border-[#E6F1E0]"
                  />
                  {inCart ? (
                    <div className="flex items-center gap-2 bg-[#2E9240] text-white px-2.5 py-1 rounded-full -mt-4 shadow">
                      <button onClick={() => updateQty(item.id, -1)}>
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold">{inCart.quantity}</span>
                      <button onClick={() => updateQty(item.id, 1)}>
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(item)}
                      className="px-4 py-1 rounded-full bg-white border border-[#2E9240] text-[#1E873C] text-xs font-extrabold -mt-4 shadow-sm hover:bg-[#ECF9E6]"
                    >
                      ADD
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Bottom Cart Bar */}
        {totalCount > 0 && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[480px] z-30">
            <button
              onClick={() => {
                setFormError(null);
                setShowCart(true);
              }}
              className="w-full py-3.5 px-5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white shadow-elevated flex items-center justify-between font-extrabold text-sm"
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                {totalCount} Item{totalCount > 1 ? "s" : ""} · ₹{subtotal}
              </span>
              <span>View Cart &amp; Order →</span>
            </button>
          </div>
        )}
      </main>

      {/* Cart & Compulsory Guest Details Drawer Modal */}
      {showCart && selectedTable && (
        <div className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handlePlaceOrder}
            className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 shadow-elevated space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#16212E]">
                  Order for Table {selectedTable.number}
                </h3>
                <p className="text-xs text-[#64748B]">Enter your details below to send order to kitchen</p>
              </div>
              <button type="button" onClick={() => setShowCart(false)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            {/* Items List */}
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {cart.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between text-sm bg-[#F7FCF4] border border-[#E6F1E0] p-3 rounded-2xl"
                >
                  <span className="font-bold text-[#16212E]">
                    {c.quantity}× {c.name}
                  </span>
                  <span className="font-extrabold text-[#1E873C]">₹{c.price * c.quantity}</span>
                </div>
              ))}
            </div>

            {/* Compulsory Guest Name & Mobile Number */}
            <div className="p-4 rounded-2xl bg-[#F7FCF4] border border-[#D4EBC8] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E873C]">
                  Guest Details (Required)
                </p>
                <span className="text-[10px] font-bold text-[#64748B]">For live updates &amp; loyalty</span>
              </div>

              <div className="relative">
                <Phone className="w-4 h-4 text-[#5A6B62] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="tel"
                  value={guestPhone}
                  onChange={(e) => {
                    setGuestPhone(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Mobile Number * (e.g. 98450 12345)"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBE7BE] text-sm font-semibold text-[#16212E] focus:outline-none focus:border-[#2E9240]"
                />
              </div>

              <div className="relative">
                <User className="w-4 h-4 text-[#5A6B62] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="text"
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Your Full Name *"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBE7BE] text-sm font-semibold text-[#16212E] focus:outline-none focus:border-[#2E9240]"
                />
              </div>

              {matchedCustomer && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#E7F9EC] border border-[#BFEAC9] text-xs font-extrabold text-[#1E873C]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    Welcome back, {matchedCustomer.name}! {matchedCustomer.loyaltyPoints} pts · {matchedCustomer.tier} Member
                  </span>
                </div>
              )}

              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFF4D6] border border-[#F6D57E] text-xs font-bold text-[#92400E]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#E6F1E0] flex justify-between font-extrabold text-base text-[#16212E]">
              <span>Estimated Total (+5% GST)</span>
              <span>₹{Math.round(subtotal * (1+(currentBrandOutlet?.gstRate??5)/100))}</span>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white font-extrabold text-sm shadow-brand transition"
            >
              Confirm &amp; Send to Kitchen →
            </button>
          </form>
        </div>
      )}

      {/* Real Scannable Table QR Code Modal */}
      {showQrModal && selectedTable && (
        <div className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-elevated space-y-4">
            <div className="flex justify-between items-center">
              <span className="px-3 py-1 rounded-full bg-[#ECF9E6] text-[11px] font-extrabold uppercase text-[#1E873C]">
                Scannable Table QR
              </span>
              <button onClick={() => setShowQrModal(false)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="p-5 rounded-3xl bg-[#F7FCF4] border-2 border-[#CBE7BE] flex flex-col items-center gap-3">
              <div className="p-3 bg-white rounded-2xl border border-[#DCEFD3] shadow-xs">
                <QrCodeSvg value={tableScanUrl} size={188} />
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#16212E]">Table {selectedTable.number}</p>
                <p className="text-xs text-[#5A6B62]">
                  {selectedTable.section} · Scan with phone camera to order
                </p>
              </div>
              <p className="text-[11px] font-mono text-[#64748B] bg-white px-2.5 py-1 rounded-lg border border-[#E4F0DF] break-all">
                {tableScanUrl}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleCopyUrl}
                className="py-2.5 px-3 rounded-full bg-[#F0F9E8] hover:bg-[#E2F4D5] text-[#1E873C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? "Copied!" : "Copy Link"}
              </button>
              <button
                onClick={() =>
                  downloadTableQrPng({
                    url: tableScanUrl,
                    brandName,
                    outletName,
                    tableNumber: selectedTable.number,
                    section: selectedTable.section,
                  })
                }
                className="py-2.5 px-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-brand"
              >
                <Download className="w-3.5 h-3.5" /> Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
