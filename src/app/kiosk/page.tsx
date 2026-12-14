"use client";

import React, { useEffect, useState } from "react";
import {
  UtensilsCrossed,
  ShoppingBag,
  Plus,
  Minus,
  CreditCard,
  QrCode,
  CheckCircle2,
  RotateCcw,
  Timer,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { DevicePairingGate, PairedOutletBadge } from "@/components/auth/DevicePairingGate";
import { PlanGate } from "@/components/auth/PlanGate";
import { Modal } from "@/components/ui/Modal";
import { usePos } from "@/context/PosContext";
import { BrandOutlet, MenuItem, Order, OrderItem, OrderType } from "@/types/pos";

export default function SelfOrderKioskPage() {
  return (
    <PlanGate module="kiosk">
      <DevicePairingGate
        deviceKey="kiosk"
        deviceLabel="Self-Order Touch Kiosk"
        deviceSubtitle="Pair this kiosk tablet once to a restaurant outlet. Guests order freely with zero login; exiting kiosk mode requires a Manager PIN."
        requireManagerPinOnExit
      >
        {(pairedOutlet, requestUnpair) => (
          <KioskWorkspace pairedOutlet={pairedOutlet} requestUnpair={requestUnpair} />
        )}
      </DevicePairingGate>
    </PlanGate>
  );
}

function KioskWorkspace({
  pairedOutlet,
  requestUnpair,
}: {
  pairedOutlet: BrandOutlet;
  requestUnpair: () => void;
}) {
  const { categories, menuItems, createOrder } = usePos();

  const [step, setStep] = useState<"welcome" | "menu" | "pay" | "done">("welcome");
  const [orderType, setOrderType] = useState<OrderType>("takeaway");
  const [selectedCat, setSelectedCat] = useState("all");
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [issuedOrder, setIssuedOrder] = useState<Order | null>(null);
  const [resetSeconds, setResetSeconds] = useState(15);

  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  useEffect(() => {
    if (step !== "done") return;
    setResetSeconds(15);
    const interval = setInterval(() => {
      setResetSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIssuedOrder(null);
          setStep("welcome");
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [step]);

  const filtered = menuItems.filter((m) => {
    if (!m.available) return false;
    if (selectedCat !== "all" && m.categoryId !== selectedCat) return false;
    if (vegOnly && m.vegType !== "veg") return false;
    return true;
  });

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const cgst = Number((subtotal * 0.025).toFixed(2));
  const sgst = Number((subtotal * 0.025).toFixed(2));
  const packagingCharge = orderType === "takeaway" ? 15 : 0;
  const total = Math.round(subtotal + cgst + sgst + packagingCharge);

  const openOrAddItem = (m: MenuItem) => {
    if (m.variants.length > 1 || m.addons.length > 0) {
      setCustomizingItem(m);
      setSelectedVariantId(m.variants[0]?.id || "");
      setSelectedAddonIds([]);
      return;
    }
    pushItem(m, m.variants[0]?.name, 0, []);
  };

  const pushItem = (
    m: MenuItem,
    variantName?: string,
    variantDelta = 0,
    addonList: { name: string; price: number }[] = []
  ) => {
    const unitPrice = m.price + variantDelta + addonList.reduce((s, a) => s + a.price, 0);
    const addonNames = addonList.map((a) => a.name);
    const key = `${m.id}|${variantName || ""}|${addonNames.join(",")}`;

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => `${i.menuItemId}|${i.variantName || ""}|${(i.addonNames || []).join(",")}` === key
      );
      if (idx >= 0) {
        return prev.map((it, i) => (i === idx ? { ...it, quantity: it.quantity + 1 } : it));
      }
      return [
        ...prev,
        {
          id: `ksk-${Date.now()}-${Math.random()}`,
          menuItemId: m.id,
          name: m.name,
          price: unitPrice,
          quantity: 1,
          vegType: m.vegType,
          station: m.station,
          variantName,
          addonNames: addonNames.length ? addonNames : undefined,
        },
      ];
    });
  };

  const handleConfirmCustomize = () => {
    if (!customizingItem) return;
    const variant = customizingItem.variants.find((v) => v.id === selectedVariantId);
    const addons = customizingItem.addons.filter((a) => selectedAddonIds.includes(a.id));
    pushItem(customizingItem, variant?.name, variant?.priceDelta || 0, addons);
    setCustomizingItem(null);
  };

  const updateCartItemQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleCompletePayment = (mode: "UPI" | "Card") => {
    const ord = createOrder({
      type: orderType,
      channel: "Kiosk",
      customerName: "Kiosk Guest",
      items: cart,
      packagingCharge,
      paymentMode: mode,
      paymentStatus: "paid",
    });
    setIssuedOrder(ord);
    setCart([]);
    setStep("done");
  };

  const brandName = pairedOutlet.brandName;

  return (
    <div
      className="min-h-screen text-[#16212E] flex flex-col"
      style={{
        background: "linear-gradient(135deg, #F3FBE7 0%, #FBFEF7 50%, #EEF8EC 100%)",
      }}
    >
      <AppTopbar
        title={`${brandName} Self-Order Kiosk`}
        subtitle={pairedOutlet.outletName}
        badge="TOUCHSCREEN"
        rightSlot={
          <PairedOutletBadge
            outlet={pairedOutlet}
            onUnpair={requestUnpair}
            label="Manager Exit (PIN)"
          />
        }
      />

      {/* STEP 1: BRIGHT PASTEL WELCOME ATTRACT SCREEN */}
      {step === "welcome" && (
        <main className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 text-center relative overflow-hidden">
          <div className="max-w-xl w-full space-y-7 relative z-10">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#43B856] to-[#268B3C] flex items-center justify-center mx-auto shadow-brand">
              <UtensilsCrossed className="w-10 h-10 text-white" />
            </div>
            <div className="space-y-2.5">
              <span className="inline-flex px-3.5 py-1 rounded-full bg-[#E8F6D5] text-[#1E873C] text-xs font-extrabold uppercase tracking-widest">
                {brandName} Express Kiosk
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-[#16212E]">
                Skip the Queue. Order &amp; Pay in{" "}
                <span className="text-[#2E9240]">Seconds.</span>
              </h1>
              <p className="text-[#546B5D] text-sm sm:text-base">
                Tap where you&apos;d like to eat to begin your self-service order.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <button
                onClick={() => {
                  setOrderType("dine-in");
                  setStep("menu");
                }}
                className="p-6 sm:p-7 rounded-3xl bg-white border-2 border-[#DCEAD0] hover:border-[#38AA4C] text-[#16212E] transition shadow-soft hover:shadow-elevated space-y-2"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#ECF9E6] text-[#1E873C] flex items-center justify-center mx-auto">
                  <UtensilsCrossed className="w-7 h-7" />
                </div>
                <p className="text-xl font-extrabold">Eat Here</p>
                <p className="text-xs text-[#64786C] font-semibold">Dine-In Tray · ₹0 Packaging</p>
              </button>
              <button
                onClick={() => {
                  setOrderType("takeaway");
                  setStep("menu");
                }}
                className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#38AA4C] to-[#268B3C] text-white hover:brightness-105 transition shadow-brand space-y-2"
              >
                <div className="w-14 h-14 rounded-2xl bg-white/20 text-white flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <p className="text-xl font-extrabold">Take Away</p>
                <p className="text-xs text-emerald-50 font-semibold">Packed to Go · +₹15 Pack</p>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* STEP 2: TOUCH MENU */}
      {step === "menu" && (
        <main className="flex-1 flex flex-col">
          <div className="max-w-6xl w-full mx-auto p-4 sm:p-6 flex-1 space-y-5 pb-28">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase text-[#1E873C]">
                  {orderType === "dine-in" ? "Eat Here (Dine-In)" : "Take Away (+₹15 Packaging)"}
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#16212E]">Tap Dishes to Add</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setVegOnly((v) => !v)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold border transition ${
                    vegOnly
                      ? "bg-[#E8F8EC] border-[#38AA4C] text-[#1E873C]"
                      : "bg-white border-[#DCEAD0] text-[#4A5C52]"
                  }`}
                >
                  ● Pure Veg Only
                </button>
                <button
                  onClick={() => {
                    setStep("welcome");
                    setCart([]);
                  }}
                  className="px-4 py-2 rounded-full bg-white border border-[#DCEAD0] hover:bg-[#ECF9E6] text-xs font-bold text-[#1A3A2A]"
                >
                  Start Over
                </button>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                onClick={() => setSelectedCat("all")}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition ${
                  selectedCat === "all"
                    ? "bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white shadow-brand"
                    : "bg-white border border-[#E2F0D9] text-[#4A5C52] hover:bg-[#ECF9E6]"
                }`}
              >
                Popular All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition ${
                    selectedCat === c.id
                      ? "bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white shadow-brand"
                      : "bg-white border border-[#E2F0D9] text-[#4A5C52] hover:bg-[#ECF9E6]"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((item) => {
                const matchingItems = cart.filter((c) => c.menuItemId === item.id);
                const totalQty = matchingItems.reduce((s, c) => s + c.quantity, 0);
                const firstCartItem = matchingItems[0];
                const isCustomizable = item.variants.length > 1 || item.addons.length > 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl overflow-hidden border border-[#E6F1DF] shadow-soft hover:shadow-elevated transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative">
                        <img src={item.image} alt={item.name} className="w-full h-36 object-cover" />
                        <span
                          className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/95 shadow-xs ${
                            item.vegType === "veg" ? "text-[#1E873C]" : "text-[#C47D0E]"
                          }`}
                        >
                          ● {item.vegType}
                        </span>
                      </div>
                      <div className="p-3.5">
                        <p className="text-sm sm:text-base font-extrabold text-[#16212E] leading-tight">
                          {item.name}
                        </p>
                        <p className="text-base font-extrabold text-[#1E873C] mt-1">
                          ₹{item.price}
                          {isCustomizable && (
                            <span className="text-[10px] font-bold text-[#7A9183] ml-1.5">
                              Customizable
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 pt-0">
                      {totalQty > 0 && !isCustomizable && firstCartItem ? (
                        <div className="flex items-center justify-between bg-[#ECF9E6] border border-[#C6E8B8] text-[#1A3A2A] rounded-full p-1.5">
                          <button
                            onClick={() => updateCartItemQty(firstCartItem.id, -1)}
                            className="p-1.5 rounded-full bg-white text-[#1E873C] shadow-xs"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-base font-extrabold">{totalQty}</span>
                          <button
                            onClick={() => updateCartItemQty(firstCartItem.id, 1)}
                            className="p-1.5 rounded-full bg-[#2E9240] text-white shadow-xs"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => openOrAddItem(item)}
                          className="w-full py-2.5 rounded-full bg-[#ECF9E6] hover:bg-[#2E9240] text-[#1E873C] hover:text-white font-extrabold text-sm transition"
                        >
                          {totalQty > 0
                            ? `+ Add More (${totalQty})`
                            : isCustomizable
                              ? "+ Customize"
                              : "+ Add"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Kiosk Sticky Checkout Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E2F0D9] p-3.5 sm:p-4 shadow-elevated z-30">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#64786C]">
                  {cart.reduce((s, i) => s + i.quantity, 0)} Items in Tray
                  {packagingCharge > 0 ? " · Incl. ₹15 Packaging" : ""}
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#16212E]">
                  ₹{total}{" "}
                  <span className="text-xs font-semibold text-[#7A9183]">incl. 5% GST</span>
                </p>
              </div>
              <button
                disabled={cart.length === 0}
                onClick={() => setStep("pay")}
                className="px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] disabled:opacity-40 hover:brightness-105 text-white text-sm sm:text-base font-extrabold shadow-brand transition"
              >
                Review &amp; Pay →
              </button>
            </div>
          </div>
        </main>
      )}

      {/* STEP 3: REVIEW & PAYMENT */}
      {step === "pay" && (
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white text-[#16212E] rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-[#E2F0D9] shadow-elevated space-y-5">
            <div className="text-center">
              <p className="text-xs font-extrabold uppercase text-[#1E873C]">Review Tray &amp; Pay</p>
              <h2 className="text-3xl font-extrabold mt-1">₹{total}</h2>
              <p className="text-xs text-[#64786C] mt-1">
                Scan UPI QR or tap card to receive your token
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FCF5] border border-[#E6F1DF] space-y-2 text-xs max-h-48 overflow-y-auto">
              {cart.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-extrabold text-[#16212E]">
                      {c.quantity}× {c.name}
                    </span>
                    {(c.variantName || c.addonNames?.length) && (
                      <p className="text-[11px] text-[#64786C]">
                        {[c.variantName, ...(c.addonNames || [])].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <span className="font-extrabold shrink-0">₹{c.price * c.quantity}</span>
                </div>
              ))}
              <div className="pt-2 mt-2 border-t border-[#E2F0D9] space-y-1 text-[#546B5D]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span>₹{(cgst + sgst).toFixed(2)}</span>
                </div>
                {packagingCharge > 0 && (
                  <div className="flex justify-between">
                    <span>Take Away Packaging</span>
                    <span>₹{packagingCharge}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-[#16212E] pt-1">
                  <span>Total Payable</span>
                  <span>₹{total}</span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#F8FCF5] border-2 border-dashed border-[#C6E8B8] flex flex-col items-center gap-2">
              <QrCode className="w-28 h-28 text-[#1A3A2A]" />
              <span className="text-xs font-bold text-[#64786C]">
                GPay · PhonePe · Paytm · BHIM UPI
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleCompletePayment("UPI")}
                className="py-3.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-105 text-white font-extrabold text-sm shadow-brand"
              >
                Pay via UPI
              </button>
              <button
                onClick={() => handleCompletePayment("Card")}
                className="py-3.5 rounded-full bg-[#F5B025] hover:bg-[#E09B14] text-white font-extrabold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" /> Pay via Card
              </button>
            </div>

            <button
              onClick={() => setStep("menu")}
              className="w-full text-center text-xs font-bold text-[#64786C] hover:underline"
            >
              ← Back to Menu
            </button>
          </div>
        </main>
      )}

      {/* STEP 4: TOKEN CONFIRMATION WITH AUTO-RESET */}
      {step === "done" && issuedOrder && (
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6 text-center">
          <div className="bg-white text-[#16212E] rounded-3xl max-w-md w-full p-7 sm:p-8 border border-[#E2F0D9] shadow-elevated space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#E8F8EC] text-[#1E873C] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase text-[#1E873C]">Payment Successful!</p>
              <h2 className="text-2xl font-extrabold mt-1">Your Token Number</h2>
            </div>
            <div className="py-6 rounded-3xl bg-[#ECF9E6] border border-[#C6E8B8]">
              <p className="text-6xl font-extrabold tracking-tight text-[#1E873C]">
                #{issuedOrder.tokenNumber}
              </p>
              <p className="text-xs text-[#546B5D] font-semibold mt-2">
                Paid ₹{issuedOrder.total} · Watch the Token TV Display for pickup
              </p>
            </div>
            <p className="text-xs font-bold text-[#64786C] inline-flex items-center gap-1.5 justify-center">
              <Timer className="w-3.5 h-3.5 text-[#1E873C]" />
              Resetting for next guest in {resetSeconds}s
            </p>
            <button
              onClick={() => {
                setIssuedOrder(null);
                setStep("welcome");
              }}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-105 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-brand"
            >
              <RotateCcw className="w-4 h-4" /> Start Next Customer Order
            </button>
          </div>
        </main>
      )}

      {/* Variant / Combo Customization Modal */}
      <Modal
        open={!!customizingItem}
        onClose={() => setCustomizingItem(null)}
        title={customizingItem ? `Customize — ${customizingItem.name}` : "Customize"}
      >
        {customizingItem && (
          <div className="space-y-4 text-[#16212E]">
            {customizingItem.variants.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#64786C]">
                  Choose Size / Combo
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {customizingItem.variants.map((v) => (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`p-3 rounded-2xl border text-left text-xs font-bold transition ${
                        selectedVariantId === v.id
                          ? "bg-[#ECF9E6] border-[#38AA4C] text-[#1E873C]"
                          : "border-[#E2F0D9] text-[#16212E]"
                      }`}
                    >
                      <p>{v.name}</p>
                      <p className="text-[11px] text-[#64786C] mt-0.5">
                        {v.priceDelta > 0 ? `+₹${v.priceDelta}` : "Base price"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {customizingItem.addons.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#64786C]">
                  Add-Ons
                </p>
                <div className="space-y-1.5">
                  {customizingItem.addons.map((a) => {
                    const checked = selectedAddonIds.includes(a.id);
                    return (
                      <label
                        key={a.id}
                        className="flex items-center justify-between p-3 rounded-2xl border border-[#E2F0D9] text-xs font-bold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedAddonIds((prev) =>
                                checked ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                              )
                            }
                            className="rounded text-[#2E9240]"
                          />
                          {a.name}
                        </span>
                        <span className="text-[#1E873C]">+₹{a.price}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              onClick={handleConfirmCustomize}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-105 text-white text-sm font-extrabold shadow-brand"
            >
              Add to Tray
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
