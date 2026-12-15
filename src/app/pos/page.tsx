"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Wifi,
  WifiOff,
  RefreshCw,
  Printer,
  Plus,
  Minus,
  Split,
  Merge,
  CreditCard,
  Banknote,
  Smartphone,
  ChefHat,
  CheckCircle2,
  X,
  FileText,
  Sparkles,
  Home,
  LayoutGrid,
  ChevronRight,
  Tag,
  Users,
  UserPlus,
  UserCheck,
  History,
  Phone,
  Award,
  Receipt,
  ShoppingBag,
  ScanBarcode,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StaffPinGate, StaffShiftBadge } from "@/components/auth/StaffPinGate";
import { PosBarcodeScannerModal, getItemSku } from "@/components/pos/PosBarcodeScannerModal";
import { usePos } from "@/context/PosContext";
import {
  CustomerRecord,
  MenuItem,
  Order,
  OrderItem,
  OrderType,
  PaymentMode,
  StaffMember,
} from "@/types/pos";

export default function PosBillingPage() {
  return (
    <StaffPinGate
      portalKey="pos"
      portalTitle="POS Billing Terminal"
      allowedRoles={["Cashier", "Store Manager", "Owner"]}
    >
      {(activeStaff, lockTerminal) => (
        <PosBillingWorkspace activeStaff={activeStaff} lockTerminal={lockTerminal} />
      )}
    </StaffPinGate>
  );
}

function PosBillingWorkspace({
  activeStaff,
  lockTerminal,
}: {
  activeStaff: StaffMember;
  lockTerminal: () => void;
}) {
  const {
    categories,
    menuItems,
    tables,
    orders,
    customers,
    coupons,
    currentBrandOutlet,
    offlineMode,
    toggleOfflineMode,
    syncOfflineOrders,
    createOrder,
    settleOrder,
    mergeTables,
    appendItemsToOrder,

  } = usePos();

  const [posView, setPosView] = useState<"menu" | "customers">("menu");
  const [orderType, setOrderType] = useState<OrderType>("dine-in");
  const [selectedTableId, setSelectedTableId] = useState<string>(tables.find(t=>!t.activeOrderId)?.id||tables[0]?.id||"");
  const [pendingId,setPendingId]=useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);

  const [cart, setCart] = useState<OrderItem[]>([]);

  // Customer selection: Existing Customer vs New Customer
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("existing");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Customers & Order History tab state
  const [customerSearch, setCustomerSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<"All" | "Platinum" | "Gold" | "Silver">("All");
  const [historyCustomerId, setHistoryCustomerId] = useState<string>(customers[0]?.id || "");

  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [couponCode, setCouponCode] = useState("");
  const [showVoucherInput, setShowVoucherInput] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");

  const [toast, setToast] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [splitWays, setSplitWays] = useState(2);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [mergeSrc, setMergeSrc] = useState("");
  const [mergeTgt, setMergeTgt] = useState("");
  const [showDayClose, setShowDayClose] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const selectedCustomerRecord = customers.find((c) => c.id === selectedCustomerId);
  const resolvedCustomerName =
    customerMode === "existing"
      ? selectedCustomerRecord?.name || undefined
      : customerName.trim() || undefined;
  const resolvedCustomerPhone =
    customerMode === "existing"
      ? selectedCustomerRecord?.phone || undefined
      : customerPhone.trim() || undefined;

  const getOrdersForCustomer = (c: CustomerRecord) => {
    const cDigits = c.phone.replace(/\D/g, "").slice(-10);
    return orders.filter((o) => {
      const oDigits = (o.customerPhone || "").replace(/\D/g, "").slice(-10);
      if (cDigits.length >= 8 && oDigits === cDigits) return true;
      return (o.customerName || "").toLowerCase() === c.name.toLowerCase();
    });
  };

  const filteredCustomers = customers.filter((c) => {
    if (tierFilter !== "All" && c.tier !== tierFilter) return false;
    const q = customerSearch.toLowerCase().trim();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
  });

  const activeHistoryCustomer =
    customers.find((c) => c.id === historyCustomerId) || filteredCustomers[0] || customers[0];
  const activeHistoryOrders = activeHistoryCustomer
    ? getOrdersForCustomer(activeHistoryCustomer)
    : [];

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const pendingBills=orders.filter(o=>o.type===orderType&&o.paymentStatus==="pending"&&o.status!=="cancelled"&&!o.offlineQueued);
  const activeTableOrder=pendingId?pendingBills.find(o=>o.id===pendingId):orderType==="dine-in"?orders.find(o=>o.id===selectedTable?.activeOrderId):undefined;

  const filteredMenu = menuItems.filter((m) => {
    if (!m.available) return false;
    if (selectedCategory !== "all" && m.categoryId !== selectedCategory) return false;
    if (vegOnly && m.vegType !== "veg") return false;
    if (search && !m.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const getCartQty = (menuItemId: string) =>
    cart.find((c) => c.menuItemId === menuItemId)?.quantity || 0;

  const addToCart = (item: MenuItem) => {
    if(orderType!=="dine-in"&&activeTableOrder)return showToast("Select New order to start another bill.");
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) => (c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          id: `ci-${Date.now()}-${Math.random()}`,
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          vegType: item.vegType,
          station: item.station,
        },
      ];
    });
  };

  const decrementByMenuItem = (menuItemId: string) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeByMenuItem = (menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  };

  const displayItems = cart.length > 0 ? cart : activeTableOrder?.items || [];
  const totalItemCount = displayItems.reduce((s, i) => s + i.quantity, 0);
  const subtotal = displayItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const discountAmount = !cart.length && activeTableOrder && discountPercent===0 ? activeTableOrder.discountAmount : Math.round((subtotal * discountPercent) / 100);
  const taxable = Math.max(0, subtotal - discountAmount);
  const cgst = Number((taxable * ((currentBrandOutlet?.gstRate??5)/200)).toFixed(2));
  const sgst = Number((taxable * ((currentBrandOutlet?.gstRate??5)/200)).toFixed(2));
  const packaging = !cart.length && activeTableOrder ? activeTableOrder.packagingCharge : orderType === "dine-in" ? 0 : 20;
  const grandTotal = Math.round(taxable + cgst + sgst + packaging);

  const applyCoupon = () => {
    const found = coupons.find((c) => c.active && c.code.toLowerCase() === couponCode.trim().toLowerCase());
    if (!found) {
      showToast("Invalid or inactive coupon code");
      return;
    }
    if (subtotal < found.minOrder) {
      showToast(`Min order ₹${found.minOrder} required for ${found.code}`);
      return;
    }
    if (found.type === "percent") {
      setDiscountPercent(found.value);
    } else {
      setDiscountPercent(Math.min(50, Math.round((found.value / Math.max(1, subtotal)) * 100)));
    }
    showToast(`Applied voucher ${found.code}`);
    setShowVoucherInput(false);
  };

  const handleGenerateKot = async () => {
    if (cart.length === 0) {
      showToast("Add items to generate KOT");
      return;
    }
    if(orderType==="dine-in"&&!selectedTable&&!activeTableOrder)return showToast("Choose a table first.");
    if(activeTableOrder){
      if(orderType!=="dine-in")return showToast("Start a new order first.");
      if(await appendItemsToOrder(activeTableOrder.id,cart,"POS")){
        setCart([]);setDiscountPercent(0);showToast("Dishes added to the open bill.");
      }
      return;
    }
    const created = await createOrder({
      type: orderType,
      channel: "POS",
      tableId: orderType === "dine-in" ? selectedTable?.id : undefined,
      tableNumber: orderType === "dine-in" ? selectedTable?.number : undefined,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      items: cart,
      discountAmount,
      discountLabel: discountPercent > 0 ? `${discountPercent}% OFF` : undefined,
      packagingCharge: packaging,
      paymentMode: "Unpaid",
      paymentStatus: "pending",
    });
    if(!created)return;
    setCart([]);
    if (customerMode === "new" && customerName.trim()) {
      setCustomerName("");
      setCustomerPhone("");
    }
    showToast(created.offlineQueued?"Queued offline":`KOT #${created.tokenNumber} sent to Kitchen Display (KDS)!`);
  };

  const handleSettleAndPrint = async () => {
    if(orderType==="dine-in"&&!selectedTable&&!activeTableOrder)return showToast("Choose a table first.");
    if(cart.length&&activeTableOrder)return showToast("Send the new dishes to the kitchen before settling the running bill.");
    if (cart.length > 0) {
      const created = await createOrder({
        type: orderType,
        channel: "POS",
        tableId: orderType === "dine-in" ? selectedTable?.id : undefined,
        tableNumber: orderType === "dine-in" ? selectedTable?.number : undefined,
        customerName: resolvedCustomerName,
        customerPhone: resolvedCustomerPhone,
        items: cart,
        discountAmount,
        discountLabel: discountPercent > 0 ? `${discountPercent}% OFF` : undefined,
        packagingCharge: packaging,
        paymentMode,
        paymentStatus: "paid",
      });
      if(!created)return;
      setReceiptOrder(created);
      setCart([]);
      setDiscountPercent(0);
      if (customerMode === "new" && customerName.trim()) {
        setCustomerName("");
        setCustomerPhone("");
      }
      showToast(created.offlineQueued?"Queued offline":`Settled via ${paymentMode} & synced to CRM + thermal bill!`);
    } else if (activeTableOrder) {
      const settled=await settleOrder(activeTableOrder.id,paymentMode,discountAmount);
      if(!settled)return;
      setReceiptOrder(settled);
      setDiscountPercent(0);
      setPendingId("");showToast(`Bill ${settled.orderNumber} settled via ${paymentMode}!`);
    } else {
      showToast("No items to settle");
    }
  };

  const todayOrders=orders.filter(o=>new Date(o.createdAt).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})===new Date().toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"}));
  const offlineCount = orders.filter((o) => o.offlineQueued).length;
  const occupiedTables = tables.filter((t) => t.status !== "free");
  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name || "Menu";

  return (
    <div
      className="min-h-screen flex flex-col p-2.5 sm:p-4 gap-3.5"
      style={{
        background: "linear-gradient(115deg, #D9EE9B 0%, #E7F3C9 45%, #D6E4F0 100%)",
      }}
    >
      {/* Top Floating POS Navigation Pill Bar */}
      <header className="max-w-[1640px] w-full mx-auto bg-white/85 backdrop-blur-md rounded-full px-3 sm:px-5 h-15 py-2 border border-white/90 shadow-soft flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <BrandLogo
            variant="light"
            size="sm"
            title={currentBrandOutlet ? `${currentBrandOutlet.brandName} POS` : "DinePulse POS"}
            subtitle={currentBrandOutlet?.outletName || "Cashier Terminal"}
          />

          <nav className="flex items-center gap-1 bg-[#F2F5EC] p-1 rounded-full">
            <Link
              href="/portal"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-slate-600 hover:text-[#1A3A2A] transition"
            >
              <Home className="w-3.5 h-3.5" /> Home
            </Link>
            <button
              onClick={() => setPosView("menu")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                posView === "menu"
                  ? "bg-[#CFC5FF] text-[#2B1D73] shadow-xs"
                  : "text-slate-600 hover:text-[#1A3A2A]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Menu
            </button>
            <button
              onClick={() => {
                setPosView("customers");
                if (!historyCustomerId && customers[0]) setHistoryCustomerId(customers[0].id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                posView === "customers"
                  ? "bg-[#CFC5FF] text-[#2B1D73] shadow-xs"
                  : "text-slate-600 hover:text-[#1A3A2A]"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Customers ({customers.length})</span>
            </button>
            <button
              onClick={() => window.location.assign("/pos/operations")}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-slate-600 hover:text-[#1A3A2A] transition"
            >
              <FileText className="w-3.5 h-3.5" /> Orders ({orders.length})
            </button>
          </nav>
        </div>

        {/* Center Search / Barcode Input */}
        <div className="hidden lg:flex items-center flex-1 max-w-xs relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
          <input
            value={posView === "menu" ? search : customerSearch}
            onChange={(e) =>
              posView === "menu" ? setSearch(e.target.value) : setCustomerSearch(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" && posView === "menu" && search.trim()) {
                const q = search.trim().toLowerCase();
                const idx = menuItems.findIndex(
                  (m, i) =>
                    getItemSku(m, i).toLowerCase() === q || m.id.toLowerCase() === q
                );
                if (idx >= 0) {
                  e.preventDefault();
                  const item = menuItems[idx];
                  addToCart(item);
                  showToast(`Scanned ${getItemSku(item, idx)}: Added ${item.name}!`);
                  setSearch("");
                }
              }
            }}
            placeholder={
              posView === "menu" ? "Search dish or scan SKU (DP-101)..." : "Search customer name or phone..."
            }
            className="w-full pl-9 pr-4 py-1.5 rounded-full bg-[#F4F7EF] border border-white text-xs text-[#1A3A2A] focus:outline-none focus:bg-white focus:border-[#B5A5FF]"
          />
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setShowScanner(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2B1D73] hover:bg-[#3F2DA3] text-white text-xs font-extrabold shadow-xs transition"
            title="Open Barcode / QR Item Scanner"
          >
            <ScanBarcode className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Scan Item</span>
          </button>
          <button
            onClick={toggleOfflineMode}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              offlineMode
                ? "bg-amber-100 text-amber-900 border-amber-300"
                : "bg-[#EAF8EA] text-[#227D34] border-[#C5E9C8]"
            }`}
          >
            {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{offlineMode ? "Offline" : "Live"}</span>
          </button>
          {offlineCount > 0 && (
            <button
              onClick={async () => {
                const n = await syncOfflineOrders();
                showToast(`Synced ${n} offline order(s) to cloud!`);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2E9240] text-white text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync ({offlineCount})
            </button>
          )}
          <StaffShiftBadge staff={activeStaff} onLock={lockTerminal} />
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-white text-[#1D1645] px-4 py-3 rounded-2xl shadow-elevated text-xs sm:text-sm font-bold flex items-center gap-2 border border-[#D4CAFF]">
          <CheckCircle2 className="w-4 h-4 text-[#2E9240] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {posView === "customers" ? (
        /* CUSTOMERS & ORDER HISTORY WORKSPACE */
        <div className="flex-1 max-w-[1640px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Searchable Customer Directory */}
          <div className="lg:col-span-5 bg-white/95 backdrop-blur rounded-3xl border border-white shadow-soft p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#16212E] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#2E9240]" />
                  <span>Customers &amp; History</span>
                </h2>
                <p className="text-xs text-[#64748B]">
                  Live synced from POS Billing, QR Table Ordering &amp; Storefront
                </p>
              </div>
              <button
                onClick={() => {
                  setCustomerMode("new");
                  setPosView("menu");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-xs font-extrabold hover:bg-[#DCF2D1]"
              >
                <UserPlus className="w-3.5 h-3.5" /> New Guest
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search by customer name or phone..."
                className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F7FCF4] border border-[#DCEAD5] text-xs font-semibold focus:outline-none focus:border-[#43B856]"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(["All", "Platinum", "Gold", "Silver"] as const).map((tier) => (
                <button
                  key={tier}
                  onClick={() => setTierFilter(tier)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                    tierFilter === tier
                      ? "bg-[#CFC5FF] text-[#2B1D73]"
                      : "bg-[#F4F7EF] text-slate-600 hover:bg-[#ECF9E6]"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[62vh] overflow-y-auto pr-1">
              {filteredCustomers.map((c) => {
                const isSelected = activeHistoryCustomer?.id === c.id;
                const billCount = getOrdersForCustomer(c).length;
                return (
                  <button
                    key={c.id}
                    onClick={() => setHistoryCustomerId(c.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-[#F3EEFF] border-[#B9AAFF] ring-1 ring-[#D7CCFF]"
                        : "bg-[#FAFDFA] border-[#E8F2E4] hover:bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-extrabold text-[#16212E] truncate">{c.name}</p>
                        <span className="px-2 py-0.5 rounded-full bg-[#FFF4D6] text-[#92400E] text-[10px] font-extrabold shrink-0">
                          {c.tier}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-[#2E9240]" /> {c.phone}
                      </p>
                      <p className="text-[11px] text-[#5A6B62] mt-1 font-semibold">
                        {c.visits} Visits · {c.loyaltyPoints} pts · {billCount} Live Bill{billCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-[#1E873C]">
                        ₹{c.totalSpent.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[10px] text-[#7C8E84] mt-0.5">{c.lastVisit}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Customer Full Order History */}
          <div className="lg:col-span-7 bg-white/95 backdrop-blur rounded-3xl border border-white shadow-soft p-5 sm:p-6 space-y-5">
            {activeHistoryCustomer ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDF4EA]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-extrabold text-[#16212E]">
                        {activeHistoryCustomer.name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFF4D6] text-[#92400E] text-xs font-extrabold">
                        {activeHistoryCustomer.tier}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {activeHistoryCustomer.phone}
                      {activeHistoryCustomer.email ? ` · ${activeHistoryCustomer.email}` : ""} · Last visit:{" "}
                      {activeHistoryCustomer.lastVisit}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setCustomerMode("existing");
                      setSelectedCustomerId(activeHistoryCustomer.id);
                      setPosView("menu");
                      showToast(`Selected ${activeHistoryCustomer.name} for new order!`);
                    }}
                    className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-xs font-extrabold shadow-brand inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Start Order for {activeHistoryCustomer.name.split(" ")[0]}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#F7FCF4] border border-[#DCEFD3] text-center">
                    <p className="text-[10px] font-bold uppercase text-[#64748B]">Total Visits</p>
                    <p className="text-xl font-extrabold text-[#16212E] mt-0.5">
                      {activeHistoryCustomer.visits}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#E7F9EC] border border-[#BFEAC9] text-center">
                    <p className="text-[10px] font-bold uppercase text-[#1E873C]">Lifetime Spend</p>
                    <p className="text-xl font-extrabold text-[#1E873C] mt-0.5">
                      ₹{activeHistoryCustomer.totalSpent.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F3EEFF] border border-[#DFD2FF] text-center">
                    <p className="text-[10px] font-bold uppercase text-[#5B3EE8]">Loyalty Points</p>
                    <p className="text-xl font-extrabold text-[#5B3EE8] mt-0.5">
                      {activeHistoryCustomer.loyaltyPoints}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-extrabold text-[#16212E] flex items-center gap-2">
                    <History className="w-4 h-4 text-[#2E9240]" />
                    <span>Order History ({activeHistoryOrders.length} Bills)</span>
                  </h4>

                  {activeHistoryOrders.length === 0 ? (
                    <div className="py-12 text-center bg-[#F7FCF4] rounded-2xl border border-[#E4F0DF] space-y-2 text-[#64748B]">
                      <ShoppingBag className="w-8 h-8 mx-auto opacity-40" />
                      <p className="text-sm font-bold text-[#16212E]">No live bills in this session yet</p>
                      <p className="text-xs">
                        Click &ldquo;Start Order&rdquo; above or place a QR order with this phone number to record bills here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
                      {activeHistoryOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-4 rounded-2xl bg-[#FAFDFA] border border-[#E4F0DF] space-y-2"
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
                          <p className="text-xs text-[#4A5C52] font-semibold">
                            {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(" · ")}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-[#7C8E84]">
                            <span>
                              {ord.tableNumber ? `Table ${ord.tableNumber}` : ord.type.toUpperCase()} ·{" "}
                              {ord.paymentMode} ({ord.paymentStatus})
                            </span>
                            <button
                              onClick={() => setReceiptOrder(ord)}
                              className="font-extrabold text-[#5B3EE8] hover:underline"
                            >
                              View Thermal Bill →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#64748B] py-12 text-center">Select a customer to view history.</p>
            )}
          </div>
        </div>
      ) : (
        /* MAIN POS BILLING WORKSPACE: Left (Order Line + Explore Menu) | Right (Pastel Lavender Order Details) */
        <div className="flex-1 max-w-[1640px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT COLUMN (8 Cols) */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* SECTION 1: ORDER LINE */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#16212E]">Order Line</h2>
                  <div className="inline-flex items-center gap-1 bg-white/75 backdrop-blur-sm p-1 rounded-full border border-white">
                    {(["dine-in", "takeaway", "delivery"] as OrderType[]).map((t) => {
                      const count =
                        t === "dine-in"
                          ? occupiedTables.length
                          : orders.filter((o) => o.type === t).length;
                      const active = orderType === t;
                      return (
                        <button
                          key={t}
                          onClick={() => {setOrderType(t);setPendingId("");setDiscountPercent(0)}}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold capitalize transition ${
                            active
                              ? "bg-[#CFC5FF] text-[#2B1D73] shadow-xs"
                              : "text-slate-600 hover:text-[#16212E]"
                          }`}
                        >
                          <span>{t.replace("-", " ")}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              active ? "bg-white text-[#2B1D73]" : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => setShowMergeModal(true)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/80 hover:bg-white text-xs font-bold text-[#35238A] border border-white transition"
                >
                  <Merge className="w-3.5 h-3.5" /> Merge Tables <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Horizontal Order / Table Cards Strip */}
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {tables.map((t) => {
                  const selected = orderType === "dine-in" && t.id === selectedTableId;
                  const linkedOrder = t.activeOrderId
                    ? orders.find((o) => o.id === t.activeOrderId)
                    : undefined;
                  const pillStyle =
                    t.status === "free"
                      ? "bg-[#EFF3F6] text-slate-500"
                      : t.status === "bill_requested"
                        ? "bg-[#8BD3F7] text-[#0D3E5C]"
                        : "bg-[#CCF056] text-[#294000]";
                  const statusLabel =
                    t.status === "free"
                      ? "Available"
                      : t.status === "bill_requested"
                        ? "Ready to Settle"
                        : "In Progress";

                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setOrderType("dine-in");
                        setSelectedTableId(t.id);setPendingId("");
                        setCart([]);
                      }}
                      className={`min-w-[205px] bg-white/95 rounded-2xl p-3 text-left border transition shrink-0 shadow-xs hover:shadow-soft ${
                        selected
                          ? "border-[#7E63F9] ring-2 ring-[#CFC5FF]"
                          : "border-white hover:border-[#CFC5FF]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#16212E] truncate">
                          {linkedOrder?.customerName || `Guest · ${t.section}`}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                          {linkedOrder ? `#${linkedOrder.tokenNumber}` : `${t.seats} Seats`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                        <span>
                          {linkedOrder
                            ? `${linkedOrder.items.reduce((s, i) => s + i.quantity, 0)} Items`
                            : "No active KOT"}
                        </span>
                        <span className="font-bold text-[#16212E]">
                          {linkedOrder ? `₹${linkedOrder.total}` : "—"}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#EDF4FA] text-[10px] font-extrabold text-slate-700">
                          Table {t.number}
                        </span>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${pillStyle}`}>
                          {statusLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* SECTION 2: EXPLORE MENU */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#16212E] shrink-0">
                    Explore Menu
                  </h2>
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-white/80 backdrop-blur-sm p-1 rounded-full border border-white">
                    <button
                      onClick={() => setSelectedCategory("all")}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                        selectedCategory === "all"
                          ? "bg-[#CFC5FF] text-[#2B1D73] shadow-xs"
                          : "text-slate-600 hover:text-[#16212E]"
                      }`}
                    >
                      <span>All</span>
                      {selectedCategory === "all" && (
                        <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] text-[#2B1D73]">
                          {menuItems.filter((m) => m.available).length}
                        </span>
                      )}
                    </button>
                    {categories.map((cat) => {
                      const active = selectedCategory === cat.id;
                      const catCount = menuItems.filter(
                        (m) => m.available && m.categoryId === cat.id
                      ).length;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                            active
                              ? "bg-[#CFC5FF] text-[#2B1D73] shadow-xs"
                              : "text-slate-600 hover:text-[#16212E]"
                          }`}
                        >
                          <span>{cat.name}</span>
                          {active && (
                            <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] text-[#2B1D73]">
                              {catCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setVegOnly((v) => !v)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                      vegOnly
                        ? "bg-[#EAF8EA] border-[#39A94B] text-[#227D34]"
                        : "bg-white/85 border-white text-slate-600 hover:bg-white"
                    }`}
                  >
                    ● Veg Only
                  </button>
                </div>
              </div>

              {/* Mobile Search */}
              <div className="lg:hidden relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dish or code..."
                  className="w-full pl-9 pr-4 py-2 rounded-full bg-white/90 border border-white text-xs focus:outline-none focus:border-[#B5A5FF]"
                />
              </div>

              {/* 3-Column Horizontal Dish Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {filteredMenu.map((item) => {
                  const qty = getCartQty(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`bg-white/95 rounded-2xl p-2.5 border shadow-xs hover:shadow-soft transition flex items-center gap-3 ${
                        qty > 0 ? "border-[#B9AAFF] ring-1 ring-[#DFD8FF]" : "border-white"
                      }`}
                    >
                      <div
                        onClick={() => addToCart(item)}
                        className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 cursor-pointer"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover hover:scale-105 transition duration-300"
                        />
                        <span
                          className={`absolute top-1.5 left-1.5 w-4 h-4 rounded bg-white/95 flex items-center justify-center border ${
                            item.vegType === "veg" ? "border-emerald-600" : "border-amber-600"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              item.vegType === "veg" ? "bg-emerald-600" : "bg-amber-600"
                            }`}
                          />
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-400 truncate">
                              {getCategoryName(item.categoryId)} · <span className="font-mono text-[#5B3EE8]">{getItemSku(item, menuItems.findIndex((m) => m.id === item.id))}</span>
                            </span>
                            <span className="text-xs sm:text-sm font-extrabold text-[#16212E] shrink-0">
                              ₹{item.price}
                            </span>
                          </div>
                          <p
                            onClick={() => addToCart(item)}
                            className="text-xs sm:text-sm font-extrabold text-[#16212E] leading-snug line-clamp-2 mt-0.5 cursor-pointer"
                          >
                            {item.name}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => decrementByMenuItem(item.id)}
                              disabled={qty === 0}
                              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                                qty > 0
                                  ? "bg-[#2B1D73] text-white hover:bg-[#3F2DA3]"
                                  : "bg-slate-100 text-slate-300 cursor-not-allowed"
                              }`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-extrabold text-[#16212E] w-4 text-center">
                              {qty}
                            </span>
                            <button
                              onClick={() => addToCart(item)}
                              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                                qty > 0
                                  ? "bg-[#2B1D73] text-white hover:bg-[#3F2DA3]"
                                  : "bg-slate-100 text-slate-500 hover:bg-[#CFC5FF] hover:text-[#2B1D73]"
                              }`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {qty > 0 ? (
                            <button
                              onClick={() => removeByMenuItem(item.id)}
                              title="Remove item"
                              className="w-7 h-7 rounded-full bg-[#F3F0FF] hover:bg-[#E2DBFF] text-[#4B36C7] flex items-center justify-center transition"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => addToCart(item)}
                              title="Add to order"
                              className="w-7 h-7 rounded-full bg-[#CFC5FF] hover:bg-[#BDB0FF] text-[#2B1D73] flex items-center justify-center shadow-xs transition active:scale-95"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (4 Cols): SOFT PASTEL LAVENDER ORDER DETAILS PANEL */}
          <aside
            className="lg:col-span-4 rounded-3xl border border-[#C6B9FF] shadow-elevated flex flex-col justify-between lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] overflow-hidden"
            style={{
              background: "linear-gradient(180deg, #DFD8FF 0%, #D3C9FF 55%, #E0DAFF 100%)",
            }}
          >
            {/* Header */}
            <div className="p-4 pb-3 space-y-2.5 border-b border-[#C6B9FF]/70">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#1E1548]">Order Details</h2>
                <button
                  onClick={() => {
                    setCart([]);
                    setDiscountPercent(0);
                    setCouponCode("");
                  }}
                  className="text-xs font-bold text-[#4B36C7] underline underline-offset-2 hover:text-[#2B1D73]"
                >
                  Cancel
                </button>
              </div>

              {/* Order Type Segmented Pill */}
              <div className="grid grid-cols-3 gap-1 bg-white/55 p-1 rounded-full border border-white/70">
                {(["dine-in", "takeaway", "delivery"] as OrderType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => {setOrderType(t);setPendingId("");setDiscountPercent(0)}}
                    className={`py-1.5 rounded-full text-xs font-extrabold capitalize transition ${
                      orderType === t
                        ? "bg-[#3C28A8] text-white shadow-xs"
                        : "text-[#3B2E7A] hover:bg-white/60"
                    }`}
                  >
                    {t.replace("-", " ")}
                  </button>
                ))}
              </div>

              {/* Existing Customer vs New Customer 2-Option Toggle */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1 bg-white/55 p-1 rounded-full border border-white/70">
                  <button
                    type="button"
                    onClick={() => setCustomerMode("existing")}
                    className={`py-1 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition ${
                      customerMode === "existing"
                        ? "bg-white text-[#2B1D73] shadow-xs"
                        : "text-[#4A3D8F] hover:bg-white/40"
                    }`}
                  >
                    <UserCheck className="w-3 h-3" /> Existing Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerMode("new")}
                    className={`py-1 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition ${
                      customerMode === "new"
                        ? "bg-white text-[#2B1D73] shadow-xs"
                        : "text-[#4A3D8F] hover:bg-white/40"
                    }`}
                  >
                    <UserPlus className="w-3 h-3" /> New Customer
                  </button>
                </div>

                {customerMode === "existing" ? (
                  <div className="space-y-1.5">
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-2xl bg-white/85 border border-white text-xs font-bold text-[#1E1548] focus:outline-none focus:bg-white"
                    >
                      <option value="">Select Existing Customer (Walk-in)</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} · {c.phone} ({c.visits} visits)
                        </option>
                      ))}
                    </select>
                    {selectedCustomerRecord && (
                      <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/80 border border-white text-[11px]">
                        <span className="font-bold text-[#1E873C] inline-flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" /> {selectedCustomerRecord.loyaltyPoints} pts ·{" "}
                          {selectedCustomerRecord.tier}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setHistoryCustomerId(selectedCustomerRecord.id);
                            setPosView("customers");
                          }}
                          className="font-extrabold text-[#4B36C7] inline-flex items-center gap-1 hover:underline"
                        >
                          <History className="w-3 h-3" /> History
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Guest Name"
                      className="w-full px-3 py-2 rounded-2xl bg-white/85 border border-white text-xs font-semibold text-[#1E1548] placeholder:text-[#786BB8] focus:outline-none focus:bg-white"
                    />
                    <input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Mobile No."
                      className="w-full px-3 py-2 rounded-2xl bg-white/85 border border-white text-xs font-semibold text-[#1E1548] placeholder:text-[#786BB8] focus:outline-none focus:bg-white"
                    />
                  </div>
                )}

                {pendingBills.length>0&&(
                 <select aria-label="Pending bills" value={pendingId} disabled={cart.length>0}
                 onChange={e=>{setPendingId(e.target.value);setDiscountPercent(0)}}
                 className="w-full rounded-2xl bg-white px-3 py-2 text-xs font-bold">
                   <option value="">New order</option>
                   {pendingBills.map(o=><option key={o.id} value={o.id}>{o.orderNumber} · {o.channel} · ₹{o.total}</option>)}
                 </select>)}
                {orderType === "dine-in" && (
                  <select
                    value={selectedTableId}
                    onChange={(e) => {
                      setSelectedTableId(e.target.value);setPendingId("");
                      setCart([]);
                    }}
                    className="w-full px-3.5 py-2 rounded-2xl bg-white/75 border border-white text-xs font-bold text-[#1E1548] focus:outline-none focus:bg-white"
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        Table {t.number} · {t.section} ({t.status.replace("_", " ")})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center justify-between pt-0.5 text-[11px] font-bold text-[#4A3D8F]">
                <span>
                  {activeTableOrder && cart.length === 0
                    ? `Order ${activeTableOrder.orderNumber}`
                    : `New Order · ${(orderType==="dine-in"&&selectedTable?.number) || orderType.toUpperCase()}`}
                </span>
                <span>{totalItemCount} Items</span>
              </div>
            </div>

            {/* Scrollable White Floating Cart Cards */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[170px]">
              {displayItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 text-[#5B4F9E]">
                  <ChefHat className="w-10 h-10 mb-2 opacity-50" />
                  <p className="text-sm font-extrabold text-[#2B1D73]">No items added yet</p>
                  <p className="text-xs opacity-80">Tap + on any dish or pick a running table</p>
                </div>
              ) : (
                displayItems.map((it) => (
                  <div
                    key={it.id}
                    className="bg-white rounded-2xl p-3 shadow-xs border border-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#16212E] leading-snug">
                        {it.name}
                      </p>
                      {cart.length > 0 && (
                        <button
                          onClick={() => removeItem(it.id)}
                          className="w-5 h-5 rounded-full bg-[#F3F0FF] hover:bg-[#E3DCFF] text-[#4B36C7] flex items-center justify-center shrink-0"
                          title="Remove"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {cart.length > 0 ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => updateQty(it.id, -1)}
                            className="w-6 h-6 rounded-full bg-[#2B1D73] text-white flex items-center justify-center hover:bg-[#3F2DA3]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold text-[#16212E] w-4 text-center">
                            {it.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(it.id, 1)}
                            className="w-6 h-6 rounded-full bg-[#2B1D73] text-white flex items-center justify-center hover:bg-[#3F2DA3]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold text-slate-500">
                          Qty {it.quantity} × ₹{it.price}
                        </span>
                      )}
                      <span className="px-3.5 py-1 rounded-full bg-[#E1F2FE] text-xs font-extrabold text-[#16212E]">
                        ₹{it.price * it.quantity}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-3.5 pt-3 border-t border-[#C6B9FF]/80 bg-[#D7CEFF]/60 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setShowSplitModal(true)}
                  className="py-1.5 px-3 rounded-full border border-[#9E8DF5] bg-white/50 hover:bg-white text-[11px] font-extrabold text-[#2B1D73] inline-flex items-center justify-center gap-1 transition"
                >
                  <Split className="w-3.5 h-3.5" /> Split Bill
                </button>
                <button
                  onClick={() => setShowVoucherInput((v) => !v)}
                  className="py-1.5 px-3 rounded-full border border-[#9E8DF5] bg-white/50 hover:bg-white text-[11px] font-extrabold text-[#2B1D73] inline-flex items-center justify-center gap-1 transition"
                >
                  <Tag className="w-3.5 h-3.5" /> Voucher Code
                </button>
              </div>

              {showVoucherInput && (
                <div className="flex gap-1.5">
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="WELCOME10"
                    className="flex-1 px-3 py-1.5 rounded-full bg-white text-xs uppercase text-[#1E1548] border border-white focus:outline-none"
                  />
                  <button
                    onClick={applyCoupon}
                    className="px-3.5 py-1.5 rounded-full bg-[#3C28A8] text-white text-xs font-bold"
                  >
                    Apply
                  </button>
                  <button
                    onClick={() => setDiscountPercent(discountPercent === 10 ? 0 : 10)}
                    className={`px-2.5 py-1.5 rounded-full text-xs font-bold ${
                      discountPercent === 10
                        ? "bg-[#2E9240] text-white"
                        : "bg-white text-[#2B1D73]"
                    }`}
                  >
                    10%
                  </button>
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { mode: "UPI" as PaymentMode, icon: Smartphone },
                  { mode: "Cash" as PaymentMode, icon: Banknote },
                  { mode: "Card" as PaymentMode, icon: CreditCard },
                  { mode: "Split" as PaymentMode, icon: Split },
                ].map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.mode}
                      onClick={() => {if(p.mode==="Split"){if(cart.length){showToast("Save the bill with KOT to KDS before recording a split payment.");return;}window.location.assign("/pos/operations");return;}setPaymentMode(p.mode)}}
                      className={`py-1.5 rounded-2xl text-[10px] font-extrabold flex flex-col items-center gap-0.5 border transition ${
                        paymentMode === p.mode
                          ? "bg-[#3C28A8] text-white border-[#3C28A8]"
                          : "bg-white/85 text-[#2B1D73] border-white hover:bg-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{p.mode}</span>
                    </button>
                  );
                })}
              </div>

              <div className="bg-white rounded-2xl px-4 py-2.5 shadow-xs border border-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Total Payment</span>
                  <span className="text-base font-extrabold text-[#16212E]">₹{grandTotal}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>
                    Subtotal ₹{subtotal} + GST ₹{(cgst + sgst).toFixed(2)}
                    {packaging > 0 ? ` + Pkg ₹${packaging}` : ""}
                  </span>
                  {discountAmount > 0 && (
                    <span className="text-[#268B3C] font-bold">-₹{discountAmount}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleGenerateKot}
                  className="py-3 rounded-full bg-[#F5B025] hover:bg-[#E09B14] text-white text-xs sm:text-sm font-extrabold shadow-xs transition"
                >
                  KOT to KDS
                </button>
                <button
                  onClick={handleSettleAndPrint}
                  className="py-3 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-105 text-white text-xs sm:text-sm font-extrabold shadow-brand inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Printer className="w-4 h-4" /> Settle &amp; Print
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 80mm Thermal Receipt Preview Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-[#1D1645]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm max-h-[92vh] overflow-y-auto w-full p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase text-[#268B3C]">{receiptOrder.offlineQueued?"Provisional receipt · queued":receiptOrder.paymentStatus==="paid"?"Payment recorded":"Payment pending"}</span>
              <button onClick={() => setReceiptOrder(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <style>{`@media print{
             body:has(#pos-receipt) *:not(:has(#pos-receipt)):not(#pos-receipt):not(#pos-receipt *){display:none!important}
             body:has(#pos-receipt) *:has(#pos-receipt){display:block!important;position:static!important;padding:0!important;margin:0!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;background:white!important}
             #pos-receipt{width:72mm!important;max-width:100%;color:black!important;background:white!important;padding:2mm!important;border:0!important}
             @page{margin:3mm}
            }`}</style>
            <div id="pos-receipt" className="bg-[#F6FBF2] border border-dashed border-[#B7D9A8] rounded-xl p-4 font-mono text-xs text-ink-900 space-y-2">
              <div className="text-center border-b border-dashed border-[#B7D9A8] pb-2">
                <p className="font-extrabold text-sm">
                  {currentBrandOutlet?.brandName?.toUpperCase() || "DINEPULSE KITCHEN"}
                </p>
                <p className="text-[10px]">{currentBrandOutlet?.outletName || "Koramangala, Bengaluru"}</p>
                <p className="text-[10px]">{currentBrandOutlet?.gstin && "GSTIN "+currentBrandOutlet.gstin} {currentBrandOutlet?.fssai && " FSSAI "+currentBrandOutlet.fssai}</p>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>Bill: {receiptOrder.orderNumber}</span>
                <span>Token: #{receiptOrder.tokenNumber}</span>
              </div>
              <p>{new Date(receiptOrder.createdAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} · {receiptOrder.offlineQueued?"Provisional":receiptOrder.paymentStatus}</p>
              {receiptOrder.customerName && (
                <div className="text-[11px]">
                  Guest: {receiptOrder.customerName}
                  {receiptOrder.customerPhone ? ` (${receiptOrder.customerPhone})` : ""}
                </div>
              )}
              <div className="border-y border-dashed border-[#B7D9A8] py-2 space-y-1">
                {receiptOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.quantity}× {it.name}
                    </span>
                    <span>₹{it.price * it.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{receiptOrder.subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST {(currentBrandOutlet?.gstRate??5)/2}% + SGST {(currentBrandOutlet?.gstRate??5)/2}%</span>
                  <span>₹{(receiptOrder.cgst + receiptOrder.sgst).toFixed(2)}</span>
                </div>
                {receiptOrder.discountAmount>0&&<p>Discount −₹{receiptOrder.discountAmount}</p>}
                {receiptOrder.packagingCharge>0&&<p>Packaging ₹{receiptOrder.packagingCharge}</p>}
                <div className="flex justify-between font-extrabold text-sm pt-1">
                  <span>TOTAL ({receiptOrder.paymentMode})</span>
                  <span>₹{receiptOrder.total}</span>
                </div>
              </div>
              <p className="text-center text-[10px] pt-2 text-slate-500">
                Thank you for dining with us! Powered by DinePulse
              </p>
            </div>

            <button
              onClick={() => {
                window.print();
                setReceiptOrder(null);
              }}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Print Thermal Receipt
            </button>
          </div>
        </div>
      )}

      {/* Split Bill Modal */}
      {showSplitModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1645]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm max-h-[92vh] overflow-y-auto w-full p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1E1548]">Split Bill Calculator</h3>
              <button onClick={() => setShowSplitModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Total Bill: <strong>₹{grandTotal}</strong>
            </p>
            <div className="flex items-center justify-between bg-[#F3F0FF] p-3 rounded-2xl">
              <span className="text-xs font-bold text-[#2B1D73]">Split equally between:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSplitWays(Math.max(2, splitWays - 1))}
                  className="w-7 h-7 rounded-full bg-white border border-[#D4CAFF] font-bold"
                >
                  -
                </button>
                <span className="font-extrabold text-[#1E1548]">{splitWays}</span>
                <button
                  onClick={() => setSplitWays(splitWays + 1)}
                  className="w-7 h-7 rounded-full bg-white border border-[#D4CAFF] font-bold"
                >
                  +
                </button>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#EEF8EA] text-center">
              <p className="text-xs font-bold text-[#227D34]">Per Guest Share</p>
              <p className="text-3xl font-extrabold text-[#268B3C]">₹{Math.ceil(grandTotal / splitWays)}</p>
            </div>
            <button
              onClick={() => setShowSplitModal(false)}
              className="w-full py-2.5 rounded-full bg-[#3C28A8] hover:bg-[#2F1E8B] text-white text-sm font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Merge Tables Modal */}
      {showMergeModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1645]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm max-h-[92vh] overflow-y-auto w-full p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1E1548]">Merge Running Tables</h3>
              <button onClick={() => setShowMergeModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={mergeSrc}
                onChange={(e) => setMergeSrc(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 text-sm bg-white"
              >
                <option value="">Select Source Table</option>
                {occupiedTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number} ({t.section})
                  </option>
                ))}
              </select>
              <select
                value={mergeTgt}
                onChange={(e) => setMergeTgt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 text-sm bg-white"
              >
                <option value="">Merge Into Target Table</option>
                {occupiedTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number} ({t.section})
                  </option>
                ))}
              </select>
              <button
                onClick={async () => {
                  const ok = await mergeTables(mergeSrc, mergeTgt);
                  showToast(ok ? "Tables merged into one combined bill!" : "Select two distinct running tables");
                  setShowMergeModal(false);
                }}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white text-sm font-bold"
              >
                Merge Bills
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Close Modal */}
      {showDayClose && (
        <div className="fixed inset-0 z-50 bg-[#1D1645]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1E1548]">Daily Sales Summary</h3>
              <button onClick={() => setShowDayClose(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm bg-[#F3F0FF] p-4 rounded-2xl text-[#1E1548]">
              <div className="flex justify-between">
                <span>Total Orders Today</span>
                <strong>{todayOrders.length}</strong>
              </div>
              <div className="flex justify-between">
                <span>Confirmed Paid Sales</span>
                <strong>₹{todayOrders.filter(o=>o.paymentStatus==="paid"&&o.status!=="cancelled"&&!o.offlineQueued).reduce((s, o) => s + o.total, 0).toLocaleString("en-IN")}</strong>
              </div>
              <div className="flex justify-between">
                <span>Offline Queue Pending</span>
                <strong>{offlineCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Open Tables</span>
                <strong>{occupiedTables.length}</strong>
              </div>
            </div>
            <button
              onClick={() => {
                const rows=["Bill,Total,Payment,Status",...todayOrders.map(o=>[o.orderNumber,o.total,o.paymentMode,o.paymentStatus].join(","))];
                const url=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="daily-sales.csv";a.click();URL.revokeObjectURL(url);
              }}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] text-white text-sm font-bold"
            >
              Download Daily Sales CSV
            </button>
          </div>
        </div>
      )}

      {/* Barcode & QR Item Scanner Modal */}
      <PosBarcodeScannerModal
        open={showScanner}
        onClose={() => setShowScanner(false)}
        menuItems={menuItems}
        onItemScanned={(item, code) => {
          addToCart(item);
          showToast(`Scanned ${code}: Added ${item.name} to bill!`);
        }}
      />
    </div>
  );
}
