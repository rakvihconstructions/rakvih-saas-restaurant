"use client";

import React, { useState } from "react";
import {
  Bell,
  ChefHat,
  Receipt,
  CheckCircle2,
  Plus,
  Minus,
  ArrowLeft,
  CreditCard,
  Search,
  UtensilsCrossed,
  Clock,
  Banknote,
  Smartphone,
  Users,
  ShoppingBag,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { StaffPinGate, StaffShiftBadge } from "@/components/auth/StaffPinGate";
import { PlanGate } from "@/components/auth/PlanGate";
import { Modal } from "@/components/ui/Modal";
import { usePos } from "@/context/PosContext";
import { DiningTable, MenuItem, OrderItem, PaymentMode, StaffMember } from "@/types/pos";

const SECTIONS = ["All Sections", "Main Hall", "AC Lounge", "Rooftop Patio"] as const;
const QUICK_NOTES = ["Less Spicy", "No Onion/Garlic", "Jain", "Extra Crispy", "Serve First"];

export default function CaptainAppPage() {
  return (
    <PlanGate module="captain">
      <StaffPinGate
        portalKey="captain"
        portalTitle="Captain Waiter App"
        allowedRoles={["Captain", "Store Manager", "Owner"]}
      >
        {(activeStaff, lockTerminal) => (
          <CaptainWorkspace activeStaff={activeStaff} lockTerminal={lockTerminal} />
        )}
      </StaffPinGate>
    </PlanGate>
  );
}

function CaptainWorkspace({
  activeStaff,
  lockTerminal,
}: {
  activeStaff: StaffMember;
  lockTerminal: () => void;
}) {
  const {
    currentBrandOutlet,
    categories,
    tables,
    menuItems,
    orders,
    createOrder,
    appendItemsToOrder,
    requestTableBill,
    settleOrder,
    updateKotStatus,
    clearWaiterCall,
  } = usePos();

  const [sectionFilter, setSectionFilter] = useState<(typeof SECTIONS)[number]>("All Sections");
  const [activeTable, setActiveTable] = useState<DiningTable | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [vegOnly, setVegOnly] = useState(false);

  const [cart, setCart] = useState<OrderItem[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState("");

  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [settleMode, setSettleMode] = useState<PaymentMode>("UPI");
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const currentTable = activeTable ? tables.find((t) => t.id === activeTable.id) || activeTable : null;
  const activeOrder = currentTable?.activeOrderId
    ? orders.find((o) => o.id === currentTable.activeOrderId)
    : undefined;

  const waiterCalls = tables.filter((t) => t.waiterCallPending);

  const visibleTables = tables.filter((t) =>
    sectionFilter === "All Sections" ? true : t.section === sectionFilter
  );

  const occupiedCount = tables.filter((t) => t.status !== "free").length;
  const readyTablesCount = tables.filter((t) => {
    const ord = t.activeOrderId ? orders.find((o) => o.id === t.activeOrderId) : undefined;
    return ord?.kotStatus === "ready";
  }).length;
  const billReqCount = tables.filter((t) => t.status === "bill_requested").length;

  const filteredMenu = menuItems.filter((m) => {
    if (!m.available || m.stockQuantity === 0) return false;
    if (selectedCategory !== "all" && m.categoryId !== selectedCategory) return false;
    if (vegOnly && m.vegType !== "veg") return false;
    if (search.trim() && !m.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const openCustomizeOrAdd = (m: MenuItem) => {
    if (m.variants.length > 1 || m.addons.length > 0) {
      setCustomizingItem(m);
      setSelectedVariantId(m.variants[0]?.id || "");
      setSelectedAddonIds([]);
      setItemNote("");
      return;
    }
    pushItemToCart(m, m.variants[0]?.name, 0, [], "");
  };

  const pushItemToCart = (
    m: MenuItem,
    variantName?: string,
    variantDelta = 0,
    addonList: { name: string; price: number }[] = [],
    notes = ""
  ) => {
    const unitPrice = m.price + variantDelta + addonList.reduce((s, a) => s + a.price, 0);
    const addonNames = addonList.map((a) => a.name);
    const key = `${m.id}|${variantName || ""}|${addonNames.join(",")}|${notes.trim()}`;

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          `${i.menuItemId}|${i.variantName || ""}|${(i.addonNames || []).join(",")}|${(i.notes || "").trim()}` ===
          key
      );
      if (idx >= 0) {
        return prev.map((it, i) => (i === idx ? { ...it, quantity: it.quantity + 1 } : it));
      }
      return [
        ...prev,
        {
          id: `cap-${Date.now()}-${Math.random()}`,
          menuItemId: m.id,
          name: m.name,
          price: unitPrice,
          quantity: 1,
          vegType: m.vegType,
          station: m.station,
          variantName,
          addonNames: addonNames.length ? addonNames : undefined,
          notes: notes.trim() || undefined,
        },
      ];
    });
  };

  const getCartQtyForItem = (menuItemId: string) =>
    cart.filter((c) => c.menuItemId === menuItemId).reduce((s, c) => s + c.quantity, 0);

  const decrementSimpleItem = (menuItemId: string) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === menuItemId);
      if (idx === -1) return prev;
      return prev
        .map((c, i) => (i === idx ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0);
    });
  };

  const handleConfirmCustomize = () => {
    if (!customizingItem) return;
    const variant = customizingItem.variants.find((v) => v.id === selectedVariantId);
    const addons = customizingItem.addons.filter((a) => selectedAddonIds.includes(a.id));
    pushItemToCart(customizingItem, variant?.name, variant?.priceDelta || 0, addons, itemNote);
    setCustomizingItem(null);
  };

  const handleSendKot = async () => {
    if (!currentTable || cart.length === 0) return;

    if (activeOrder) {
      if(!await appendItemsToOrder(activeOrder.id, cart))return;
      notify(`Additional KOT (${cart.reduce((s, c) => s + c.quantity, 0)} items) appended to ${currentTable.number} → KDS!`);
    } else {
      const ord = await createOrder({
        type: "dine-in",
        channel: "Captain",
        tableId: currentTable.id,
        tableNumber: currentTable.number,
        items: cart,
      });
      if(!ord)return;
      notify(`KOT #${ord.tokenNumber} fired for ${currentTable.number} → KDS!`);
    }
    setCart([]);
  };

  const handleCollectPayment = async () => {
    if (!activeOrder || !currentTable) return;
    if(!await settleOrder(activeOrder.id, settleMode))return;
    notify(`Settled ₹${activeOrder.total} via ${settleMode} for ${currentTable.number}!`);
    setSettleModalOpen(false);
    setActiveTable(null);
    setCart([]);
  };

  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F7FCF4] text-[#16212E] flex flex-col">
      <AppTopbar
        title={
          currentBrandOutlet
            ? `${currentBrandOutlet.brandName} · Captain`
            : "Captain Waiter App"
        }
        subtitle={
          currentBrandOutlet
            ? `${currentBrandOutlet.outletName} · Waiter Terminal`
            : "Tableside Service"
        }
        logoUrl={currentBrandOutlet?.websiteConfig?.logoUrl}
        badge={readyTablesCount > 0 ? `${readyTablesCount} FOOD READY` : "TABLESIDE"}
        rightSlot={<StaffShiftBadge staff={activeStaff} onLock={lockTerminal} />}
      />

      {toast && (
        <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#1A3A2A] text-white px-4 py-3 rounded-2xl shadow-elevated text-xs font-bold flex items-center gap-2 max-w-[90vw]">
          <CheckCircle2 className="w-4 h-4 text-[#7CD85E] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 pb-28 lg:pb-8 space-y-5">
        {/* Waiter Call Alert Banner */}
        {waiterCalls.length > 0 && (
          <div className="bg-[#FFF6DE] border border-[#F6D57E] rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-soft">
            <div className="flex items-center gap-2.5 text-[#78350F] text-sm font-extrabold">
              <span className="w-9 h-9 rounded-full bg-[#FDE68A] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-[#B45309] animate-bounce" />
              </span>
              <span>Guest called waiter at: {waiterCalls.map((t) => t.number).join(", ")}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {waiterCalls.map((t) => (
                <button
                  key={t.id}
                  onClick={() => clearWaiterCall(t.id)}
                  className="px-4 py-2 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold transition"
                >
                  Acknowledge {t.number}
                </button>
              ))}
            </div>
          </div>
        )}

        {!currentTable ? (
          /* FLOOR MAP VIEW */
          <div className="space-y-5">
            {/* Pastel Floor Summary Banner */}
            <div className="rounded-3xl bg-gradient-to-br from-[#ECF9DE] via-[#F7FDF1] to-[#E6F5EC] border border-[#DCEFD3] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-[#D4EBC8] text-[11px] font-extrabold text-[#1E873C]">
                  Live Floor Sync
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#16212E] mt-2">
                  Floor &amp; Table View
                </h1>
                <p className="text-xs sm:text-sm text-[#586A60] mt-0.5">
                  Tap any table to punch orders, append running KOTs, serve ready dishes, or collect payment.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
                <div className="bg-white/95 border border-[#E2F0DA] rounded-2xl px-3.5 py-2.5 text-center shadow-soft">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Occupied</p>
                  <p className="text-lg font-extrabold text-[#5B47D6] mt-0.5">
                    {occupiedCount}/{tables.length}
                  </p>
                </div>
                <div className="bg-white/95 border border-[#E2F0DA] rounded-2xl px-3.5 py-2.5 text-center shadow-soft">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Food Ready</p>
                  <p className="text-lg font-extrabold text-[#1E873C] mt-0.5">{readyTablesCount}</p>
                </div>
                <div className="bg-white/95 border border-[#E2F0DA] rounded-2xl px-3.5 py-2.5 text-center shadow-soft">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Bill Req</p>
                  <p className="text-lg font-extrabold text-[#B45309] mt-0.5">{billReqCount}</p>
                </div>
              </div>
            </div>

            {/* Section Tabs + Legend */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {SECTIONS.map((sec) => {
                  const count =
                    sec === "All Sections"
                      ? tables.length
                      : tables.filter((t) => t.section === sec).length;
                  return (
                    <button
                      key={sec}
                      onClick={() => setSectionFilter(sec)}
                      className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                        sectionFilter === sec
                          ? "bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white shadow-brand"
                          : "bg-white border border-[#DCEAD5] text-[#2C4736] hover:bg-[#ECF9E6]"
                      }`}
                    >
                      {sec} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#5A6B62]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white border border-[#CBD5E1]" /> Free
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8B7BFF]" /> Occupied
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22A84B]" /> Food Ready
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E59D1C]" /> Bill Req
                </span>
              </div>
            </div>

            {/* Table Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {visibleTables.map((t) => {
                const tableOrder = t.activeOrderId
                  ? orders.find((o) => o.id === t.activeOrderId)
                  : undefined;
                const isFoodReady = tableOrder?.kotStatus === "ready";

                const cardStyle =
                  t.status === "free"
                    ? "bg-white border-[#E4F0DF] hover:border-[#8AD27B]"
                    : isFoodReady
                      ? "bg-[#E7F9EC] border-[#7EDB9B] ring-1 ring-[#7EDB9B]/50"
                      : t.status === "bill_requested"
                        ? "bg-[#FFF6DE] border-[#F6D57E]"
                        : "bg-[#F3EEFF] border-[#D7C8FF]";

                const statusPill =
                  t.status === "free"
                    ? "bg-[#F3F8F1] text-[#4E6458]"
                    : isFoodReady
                      ? "bg-[#1EA84B] text-white"
                      : t.status === "bill_requested"
                        ? "bg-[#FDE68A] text-[#92400E]"
                        : "bg-[#E2D6FF] text-[#4C35C4]";

                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTable(t)}
                    className={`p-4 rounded-3xl border text-left shadow-soft hover:shadow-elevated hover:-translate-y-0.5 transition relative flex flex-col justify-between min-h-[144px] ${cardStyle}`}
                  >
                    {t.waiterCallPending && (
                      <span className="absolute top-3.5 right-3.5 w-3 h-3 rounded-full bg-[#E59D1C] animate-ping" />
                    )}
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-lg font-extrabold text-[#16212E]">{t.number}</p>
                        {tableOrder ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-xs font-extrabold text-[#16212E] shadow-xs">
                            ₹{tableOrder.total}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#64748B]">
                            <Users className="w-3 h-3" /> {t.seats}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-[#5F7067] mt-0.5">
                        {t.section} · {t.seats} Seats
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${statusPill}`}
                      >
                        {isFoodReady ? "Food Ready" : t.status.replace("_", " ")}
                      </span>
                      {tableOrder && (
                        <span className="text-[11px] font-bold text-[#4B5E54]">
                          {tableOrder.items.reduce((s, i) => s + i.quantity, 0)} items
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* TABLE ORDERING VIEW */
          <div className="space-y-4">
            {/* Table Action Bar */}
            <div className="bg-white rounded-3xl p-4 border border-[#E4F0DF] shadow-soft flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setActiveTable(null);
                    setCart([]);
                  }}
                  className="w-10 h-10 rounded-full bg-[#EDF8E6] hover:bg-[#DCF2D1] text-[#1E873C] flex items-center justify-center transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#16212E]">
                    Table {currentTable.number} · {currentTable.section}
                  </h2>
                  <p className="text-xs text-[#64748B] capitalize">
                    {currentTable.status.replace("_", " ")}
                    {activeOrder
                      ? ` · Token #${activeOrder.tokenNumber} · Running ₹${activeOrder.total}`
                      : " · New Guest"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeOrder && activeOrder.kotStatus === "ready" && (
                  <button
                    onClick={() => {
                      updateKotStatus(activeOrder.id, "bumped");
                      notify(`Marked ${currentTable.number} order as Served!`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E7F9EC] hover:bg-[#D4F4DD] text-[#1E873C] text-xs font-extrabold transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Served
                  </button>
                )}
                {activeOrder && (
                  <>
                    <button
                      onClick={() => {
                        requestTableBill(currentTable.id);
                        notify(`Bill requested for ${currentTable.number} at Cashier POS!`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF4D6] hover:bg-[#FDE8B0] text-[#92400E] text-xs font-extrabold transition"
                    >
                      <Receipt className="w-3.5 h-3.5" /> Request Bill
                    </button>
                    <button
                      onClick={() => setSettleModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> Collect ₹{activeOrder.total}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Searchable Menu with Dish Photos */}
              <div className="lg:col-span-7 space-y-3.5">
                <div className="bg-white p-3.5 rounded-3xl border border-[#E4F0DF] shadow-soft space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="w-4 h-4 text-[#7C8E84] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search dishes, biryani, starters..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F7FCF4] border border-[#DCEAD5] text-xs sm:text-sm focus:outline-none focus:border-[#43B856]"
                      />
                    </div>
                    <button
                      onClick={() => setVegOnly((v) => !v)}
                      className={`px-3.5 py-2.5 rounded-full text-xs font-extrabold border transition ${
                        vegOnly
                          ? "bg-[#E7F9EC] border-[#2E9240] text-[#1E873C]"
                          : "bg-white border-[#DCEAD5] text-[#4E6458]"
                      }`}
                    >
                      ● Veg Only
                    </button>
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      onClick={() => setSelectedCategory("all")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                        selectedCategory === "all"
                          ? "bg-[#2E9240] text-white shadow-brand"
                          : "bg-[#F0F9E8] text-[#247634] hover:bg-[#E2F4D5]"
                      }`}
                    >
                      All Dishes
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCategory(c.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                          selectedCategory === c.id
                            ? "bg-[#2E9240] text-white shadow-brand"
                            : "bg-[#F0F9E8] text-[#247634] hover:bg-[#E2F4D5]"
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredMenu.map((m) => {
                    const qtyInCart = getCartQtyForItem(m.id);
                    const isCustomizable = m.variants.length > 1 || m.addons.length > 0;
                    return (
                      <div
                        key={m.id}
                        className="bg-white p-3 rounded-3xl border border-[#E4F0DF] shadow-soft flex items-center gap-3 hover:border-[#8AD27B] transition"
                      >
                        <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#F1F8EC] shrink-0 border border-[#E6F1E0]">
                          {m.image ? (
                            <img
                              src={m.image}
                              alt={m.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#52B778]">
                              <UtensilsCrossed className="w-5 h-5" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                m.vegType === "veg" ? "bg-[#1EA84B]" : "bg-[#C47D0E]"
                              }`}
                            />
                            <p className="text-sm font-extrabold text-[#16212E] truncate">{m.name}</p>
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                            {m.station}
                            {isCustomizable && " · Customizable"}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#1E873C]">₹{m.price}</span>

                            {qtyInCart > 0 && !isCustomizable ? (
                              <div className="inline-flex items-center gap-1.5 bg-[#F0F9E8] border border-[#CDE9BC] rounded-full px-1.5 py-0.5">
                                <button
                                  onClick={() => decrementSimpleItem(m.id)}
                                  className="w-6 h-6 rounded-full bg-white text-[#1E873C] flex items-center justify-center shadow-xs"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-extrabold text-[#16212E] min-w-[16px] text-center">
                                  {qtyInCart}
                                </span>
                                <button
                                  onClick={() => openCustomizeOrAdd(m)}
                                  className="w-6 h-6 rounded-full bg-[#2E9240] text-white flex items-center justify-center"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => openCustomizeOrAdd(m)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EFEAFF] hover:bg-[#6D4AFF] text-[#5B3EE8] hover:text-white text-xs font-extrabold transition shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                {qtyInCart > 0 ? `Add (${qtyInCart})` : "Add"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Running KOT + New KOT Cart */}
              <div className="lg:col-span-5 space-y-4">
                {/* New KOT Cart (Soft Pastel Lavender Card) */}
                <div className="bg-[#F3EEFF] rounded-3xl p-4 sm:p-5 border border-[#DFD2FF] shadow-soft space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#16212E] flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-[#5B3EE8]" />
                      <span>
                        {activeOrder ? "Add to Running Bill" : "New Table KOT"} ({cartItemCount})
                      </span>
                    </h3>
                    {cart.length > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-white text-xs font-extrabold text-[#1E873C]">
                        ₹{cartSubtotal}
                      </span>
                    )}
                  </div>

                  {cart.length === 0 ? (
                    <div className="bg-white/80 rounded-2xl py-7 px-4 text-center border border-white">
                      <p className="text-xs font-semibold text-[#64748B]">
                        Tap dishes on the left to punch a new KOT for {currentTable.number}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {cart.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded-2xl bg-white border border-[#E7DEFF] space-y-1 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-extrabold text-[#16212E] truncate">{c.name}</p>
                              {(c.variantName || c.addonNames?.length) && (
                                <p className="text-[11px] text-[#64748B]">
                                  {[c.variantName, ...(c.addonNames || [])].filter(Boolean).join(" · ")}
                                </p>
                              )}
                              {c.notes && (
                                <p className="text-[11px] font-bold text-[#B45309]">Note: {c.notes}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() =>
                                  setCart((prev) =>
                                    prev
                                      .map((x) => (x.id === c.id ? { ...x, quantity: x.quantity - 1 } : x))
                                      .filter((x) => x.quantity > 0)
                                  )
                                }
                                className="w-6 h-6 rounded-full bg-[#F3F8F1] border border-[#DCEAD5] flex items-center justify-center"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-extrabold w-4 text-center">{c.quantity}</span>
                              <button
                                onClick={() =>
                                  setCart((prev) =>
                                    prev.map((x) => (x.id === c.id ? { ...x, quantity: x.quantity + 1 } : x))
                                  )
                                }
                                className="w-6 h-6 rounded-full bg-[#2E9240] text-white flex items-center justify-center"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    disabled={cart.length === 0}
                    onClick={handleSendKot}
                    className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] disabled:opacity-40 hover:brightness-105 text-white text-sm font-extrabold shadow-brand inline-flex items-center justify-center gap-2 transition"
                  >
                    <ChefHat className="w-4 h-4" />
                    <span>{activeOrder ? "Fire Additional KOT to Kitchen" : "Send KOT to Kitchen"}</span>
                  </button>
                </div>

                {/* Running Order Panel */}
                {activeOrder && (
                  <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E4F0DF] shadow-soft space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-[#16212E] flex items-center gap-1.5">
                        <UtensilsCrossed className="w-4 h-4 text-[#2E9240]" />
                        <span>Running Order (#{activeOrder.tokenNumber})</span>
                      </h3>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                          activeOrder.kotStatus === "ready"
                            ? "bg-[#E7F9EC] text-[#1E873C]"
                            : activeOrder.kotStatus === "preparing"
                              ? "bg-[#FFF4D6] text-[#92400E]"
                              : "bg-[#F3EEFF] text-[#5B3EE8]"
                        }`}
                      >
                        KDS: {activeOrder.kotStatus}
                      </span>
                    </div>

                    <div className="divide-y divide-[#F0F5EE]">
                      {activeOrder.items.map((it) => (
                        <div key={it.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold text-[#16212E]">
                              {it.quantity}× {it.name}
                            </p>
                            {it.notes && <p className="text-[11px] text-[#B45309]">Note: {it.notes}</p>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                it.prepared
                                  ? "bg-[#E7F9EC] text-[#1E873C]"
                                  : "bg-[#F3F6F2] text-[#64748B]"
                              }`}
                            >
                              {it.prepared ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                              {it.prepared ? "Ready" : "Cooking"}
                            </span>
                            <span className="font-extrabold text-[#16212E]">₹{it.price * it.quantity}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2.5 border-t border-[#EDF4EA] flex items-center justify-between text-xs font-extrabold text-[#16212E]">
                      <span>Running Total (Incl. GST)</span>
                      <span className="text-sm text-[#1E873C]">₹{activeOrder.total}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom KOT Bar */}
      {currentTable && cartItemCount > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#DCEAD5] px-4 py-3 shadow-elevated">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#64748B]">
                {cartItemCount} item{cartItemCount > 1 ? "s" : ""} · {currentTable.number}
              </p>
              <p className="text-base font-extrabold text-[#16212E]">₹{cartSubtotal}</p>
            </div>
            <button
              onClick={handleSendKot}
              className="px-5 py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-xs font-extrabold shadow-brand inline-flex items-center gap-2"
            >
              <ChefHat className="w-4 h-4" />
              <span>{activeOrder ? "Fire Additional KOT" : "Send KOT to Kitchen"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Variant & Add-on Picker Modal */}
      <Modal
        open={!!customizingItem}
        onClose={() => setCustomizingItem(null)}
        title={customizingItem ? `Customize — ${customizingItem.name}` : "Customize"}
      >
        {customizingItem && (
          <div className="space-y-4">
            {customizingItem.variants.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">Portion / Variant</p>
                <div className="grid grid-cols-2 gap-2">
                  {customizingItem.variants.map((v) => (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`p-3 rounded-2xl border text-left text-xs font-bold transition ${
                        selectedVariantId === v.id
                          ? "bg-[#EDF8E6] border-[#2E9240] text-[#1E873C]"
                          : "border-[#E4F0DF] text-[#16212E]"
                      }`}
                    >
                      <p>{v.name}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {v.priceDelta > 0 ? `+₹${v.priceDelta}` : "Base price"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {customizingItem.addons.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">Optional Add-Ons</p>
                <div className="space-y-1.5">
                  {customizingItem.addons.map((a) => {
                    const checked = selectedAddonIds.includes(a.id);
                    return (
                      <label
                        key={a.id}
                        className="flex items-center justify-between p-3 rounded-2xl border border-[#E4F0DF] text-xs font-bold cursor-pointer hover:bg-[#F7FCF4]"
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

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">Kitchen Note</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_NOTES.map((qn) => (
                  <button
                    type="button"
                    key={qn}
                    onClick={() => setItemNote(qn)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      itemNote === qn
                        ? "bg-[#2E9240] text-white border-[#2E9240]"
                        : "bg-[#F7FCF4] border-[#DCEAD5] text-[#4E6458]"
                    }`}
                  >
                    {qn}
                  </button>
                ))}
              </div>
              <input
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder="Custom chef instruction..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#DCEAD5] text-xs focus:outline-none focus:border-[#43B856]"
              />
            </div>

            <button
              onClick={handleConfirmCustomize}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-sm font-extrabold shadow-brand"
            >
              Add to KOT
            </button>
          </div>
        )}
      </Modal>

      {/* Collect Payment Modal */}
      <Modal
        open={settleModalOpen}
        onClose={() => setSettleModalOpen(false)}
        title={currentTable ? `Collect Payment — ${currentTable.number}` : "Collect Payment"}
      >
        {activeOrder && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F3FAF0] border border-[#DCEFD3] flex items-center justify-between">
              <span className="text-xs font-bold text-[#5A6B62]">Total Payable (Incl. GST)</span>
              <span className="text-2xl font-extrabold text-[#16212E]">₹{activeOrder.total}</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { mode: "UPI" as PaymentMode, icon: Smartphone, label: "UPI / QR" },
                { mode: "Cash" as PaymentMode, icon: Banknote, label: "Cash" },
                { mode: "Card" as PaymentMode, icon: CreditCard, label: "Card" },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => setSettleMode(opt.mode)}
                    className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 text-xs font-extrabold transition ${
                      settleMode === opt.mode
                        ? "bg-[#E7F9EC] border-[#2E9240] text-[#1E873C]"
                        : "border-[#E4F0DF] text-[#4E6458]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleCollectPayment}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] hover:brightness-105 text-white text-sm font-extrabold shadow-brand"
            >
              Confirm ₹{activeOrder.total} Paid ({settleMode})
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
