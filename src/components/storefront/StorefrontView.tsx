"use client";
import { RestaurantHero, designFor } from "./RestaurantHero";
import { StorefrontHeader, type StorefrontPageKey } from "./StorefrontHeader";
import { StorefrontFooter } from "./StorefrontFooter";
import { payOrder } from "@/lib/checkout";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  Truck,
  Store,
  Tag,
  ChefHat,
  Clock,
  X,
  Globe,
  ShieldAlert,
  LogOut,
  Award,
  Receipt,
  Search,
  ExternalLink,
  Calendar,
  Star,
  Phone,
  Mail,
  Sparkles,
  UtensilsCrossed,
  MessageCircle,
  ArrowRight,
  Flame,
  Leaf,
  Users,
  HeartHandshake,
  Send,
  HelpCircle,
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { TableBookingSection } from "@/components/storefront/TableBookingSection";
import { usePos } from "@/context/PosContext";
import { BRAND_APPEARANCE_BY_SLUG } from "@/data/tenantMenus";
import { BRAND_THEMES } from "@/lib/brandThemes";
import { hasModuleAccess } from "@/lib/planFeatures";
import {
  BrandOutlet,
  BrandTheme,
  OrderItem,
  PaymentMode,
} from "@/types/pos";

interface StorefrontViewProps {
  outlet?: BrandOutlet;
  requestedSlug?: string;
  activePage?: StorefrontPageKey;
  initialCategory?: string;
}

export function StorefrontView({
  outlet,
  requestedSlug,
  activePage = "home",
  initialCategory = "all",
}: StorefrontViewProps) {
  const {
    categories,
    getMenuItemsForOutlet,
    orders,
    tables,
    reservations,
    customers,
    coupons,
    createOrder,
    currentStorefrontCustomer,
    registerStorefrontCustomer,
    loginStorefrontCustomer,
    logoutStorefrontCustomer,
    updateStorefrontAddress,
    createReservation,
  } = usePos();

  const storagePrefix = outlet?.id ? `rk_sf_${outlet.id}` : "rk_sf_default";

  const [mode, setMode] = useState<"delivery" | "takeaway">("delivery");
  const [selectedCat, setSelectedCat] = useState(initialCategory || "all");
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Auth & Account Modal States
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regForm, setRegForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    address: "",
  });

  // Checkout Form States
  const [promoCode, setPromoCode] = useState("DIRECT20");
  const [discountPct, setDiscountPct] = useState(0);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [address, setAddress] = useState("");
  const [createAcctPassword, setCreateAcctPassword] = useState("");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("Cash");
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  // Quick-Access Table Booking Modal State
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // Contact Inquiry Form State
  const [inquiryForm, setInquiryForm] = useState({
    name: "",
    phone: "",
    email: "",
    topic: "General Inquiry",
    message: "",
  });
  const [inquirySent, setInquirySent] = useState(false);

  // Sync initialCategory when navigating to /menu?category=...
  useEffect(() => {
    if (initialCategory) {
      setSelectedCat(initialCategory);
    }
  }, [initialCategory]);

  // Hydrate persisted cart, mode & active tracking order across separate storefront pages
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedCart = window.sessionStorage.getItem(`${storagePrefix}_cart`);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedMode = window.sessionStorage.getItem(`${storagePrefix}_mode`);
      if (savedMode === "delivery" || savedMode === "takeaway") setMode(savedMode);
      const savedTrack = window.sessionStorage.getItem(`${storagePrefix}_track`);
      if (savedTrack) setTrackingOrderId(savedTrack);
    } catch {
      // ignore storage errors
    } finally {
      setCartHydrated(true);
    }
  }, [storagePrefix]);

  useEffect(() => {
    if (!cartHydrated || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(`${storagePrefix}_cart`, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, cartHydrated, storagePrefix]);

  useEffect(() => {
    if (!cartHydrated || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(`${storagePrefix}_mode`, mode);
    } catch {
      // ignore
    }
  }, [mode, cartHydrated, storagePrefix]);

  useEffect(() => {
    if (!cartHydrated || typeof window === "undefined") return;
    try {
      if (trackingOrderId) {
        window.sessionStorage.setItem(`${storagePrefix}_track`, trackingOrderId);
      } else {
        window.sessionStorage.removeItem(`${storagePrefix}_track`);
      }
    } catch {
      // ignore
    }
  }, [trackingOrderId, cartHydrated, storagePrefix]);

  // Sync checkout inputs whenever signed-in customer changes
  useEffect(() => {
    if (currentStorefrontCustomer) {
      setCustomerName(currentStorefrontCustomer.name);
      setCustomerPhone(currentStorefrontCustomer.phone);
      setCustomerEmail(currentStorefrontCustomer.email);
      setAddress(currentStorefrontCustomer.address);
    }
  }, [currentStorefrontCustomer]);

  // Match CRM loyalty record for the signed-in customer
  const signedInCrmProfile = useMemo(() => {
    if (!currentStorefrontCustomer) return null;
    const digits = currentStorefrontCustomer.phone.replace(/\D/g, "").slice(-10);
    return (
      customers.find((c) => {
        const cDigits = c.phone.replace(/\D/g, "").slice(-10);
        return (
          (digits.length >= 8 && cDigits === digits) ||
          (currentStorefrontCustomer.email &&
            c.email.toLowerCase() === currentStorefrontCustomer.email.toLowerCase())
        );
      }) || null
    );
  }, [currentStorefrontCustomer, customers]);

  const myOrders = useMemo(() => {
    if (!currentStorefrontCustomer) return [];
    const digits = currentStorefrontCustomer.phone.replace(/\D/g, "").slice(-10);
    return orders.filter((o) => {
      const oDigits = (o.customerPhone || "").replace(/\D/g, "").slice(-10);
      if (digits.length >= 8 && oDigits === digits) return true;
      if (
        currentStorefrontCustomer.email &&
        o.customerEmail?.toLowerCase() === currentStorefrontCustomer.email.toLowerCase()
      ) {
        return true;
      }
      return false;
    });
  }, [currentStorefrontCustomer, orders]);

  const myReservations = useMemo(() => {
    if (!currentStorefrontCustomer) return [];
    const digits = currentStorefrontCustomer.phone.replace(/\D/g, "").slice(-10);
    return reservations.filter((r) => {
      const rDigits = (r.guestPhone || "").replace(/\D/g, "").slice(-10);
      if (digits.length >= 8 && rDigits === digits) return true;
      if (
        currentStorefrontCustomer.email &&
        r.guestEmail?.toLowerCase() === currentStorefrontCustomer.email.toLowerCase()
      ) {
        return true;
      }
      return false;
    });
  }, [currentStorefrontCustomer, reservations]);

  if (!outlet) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <AppTopbar title="Online Ordering Storefront" badge="NOT FOUND" />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-200 shadow-soft text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-ink-950">Restaurant Website Not Found</h1>
            <p className="text-sm text-gray-600">
              No active restaurant storefront matches{" "}
              <code className="px-1.5 py-0.5 rounded bg-gray-100 text-xs">/r/{requestedSlug}</code>.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold transition"
            >
              Back to Home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (outlet && outlet.status === "suspended") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <AppTopbar title={outlet.brandName} badge="PAUSED" />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-200 shadow-soft text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-ink-950">{outlet.brandName} is Temporarily Offline</h1>
            <p className="text-sm text-gray-600">
              Online ordering for <strong>{outlet.outletName}</strong> is currently paused. Please check back later.
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (outlet && !hasModuleAccess(outlet, "storefront")) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <AppTopbar title={outlet.brandName} badge={`${outlet.plan.toUpperCase()} PLAN`} />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-200 shadow-soft text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Globe className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-ink-950">Branded Website Not Included in {outlet.plan}</h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              <strong>{outlet.brandName}</strong> is currently on the <strong>{outlet.plan}</strong> plan, which includes Counter POS &amp; Owner Billing only. Upgrade to <strong>Growth Suite</strong> or <strong>Enterprise</strong> (or activate the <strong>Online Storefront</strong> add-on) to publish this restaurant website &amp; table booking portal.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <Link
                href="/pricing"
                className="px-5 py-2.5 rounded-full bg-[#2E9240] hover:bg-[#247634] text-white text-xs font-extrabold transition"
              >
                Compare Plans →
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Plan-Based Feature Entitlements
  const hasCoupons = outlet ? hasModuleAccess(outlet, "coupons") : true;
  const hasCustomDomain = outlet ? hasModuleAccess(outlet, "custom_domain") : true;

  // Resolve Theme, Template & Website Studio Config
  const appearance = outlet?.slug ? BRAND_APPEARANCE_BY_SLUG[outlet.slug] : undefined;
  const themeKey: BrandTheme = outlet?.theme || appearance?.theme || "crimson";
  const theme = BRAND_THEMES[themeKey];

  const cfg = outlet?.websiteConfig;
  const template = designFor(cfg?.template).id;
  const isDark = template === "midnight-lounge";
  const isRoyal = template === "royal-dine";
  const isMinimal = template === "minimal-cafe";
  const isBistro = template === "street-bistro";

  const basePath = `/r/${encodeURIComponent(outlet.slug || requestedSlug || "spice-route")}`;

  const brandTitle = outlet ? outlet.brandName : "Spice Route Kitchen";
  const branchLocation = outlet ? `${outlet.outletName}, ${outlet.city}` : "Koramangala 4th Block, Bengaluru";
  const tagline = outlet?.tagline || appearance?.tagline || "Freshly prepared dishes delivered direct to your door";
  const aboutTitleText = cfg?.aboutTitle || `Crafted Fresh Every Day at ${brandTitle}`;
  const aboutStoryText =
    cfg?.aboutStory ||
    `Located at ${branchLocation}, ${brandTitle} blends time-honored recipes with seasonal ingredients sourced fresh each morning. Whether you dine in with family or order direct from our website, every plate is cooked to order in our kitchen.`;
  const weekdayHours = cfg?.openingHoursWeekday || "Monday – Friday: 11:30 AM – 11:00 PM";
  const weekendHours = cfg?.openingHoursWeekend || "Saturday – Sunday: 11:00 AM – 11:30 PM";
  const contactPhoneText = cfg?.contactPhone || "";
  const contactEmailText = cfg?.contactEmail || "";
  const addressText = cfg?.addressLine || branchLocation;
  const whatsappNumber = cfg?.whatsappNumber;

  const showGallery = cfg?.showGallery ?? true;
  const showReservations = cfg?.showReservations ?? true;
  const customDomain = hasCustomDomain ? outlet?.customDomain : undefined;

  const outletMenu = getMenuItemsForOutlet(outlet?.id || "bo-1");
  const availableMenu = outletMenu.filter((m) => m.available);
  const availableCategories = categories.filter((c) =>
    availableMenu.some((m) => m.categoryId === c.id)
  );

  // Featured dishes for Home page (bestsellers first, fallback to top available)
  const featuredDishes = [
    ...availableMenu.filter((m) => m.bestseller),
    ...availableMenu.filter((m) => !m.bestseller),
  ].slice(0, 6);

  const activePromoCoupon = coupons.find((c) => c.active);
  const trackedOrder = trackingOrderId ? orders.find((o) => o.id === trackingOrderId) : undefined;

  const filtered = availableMenu.filter((m) => {
    if (selectedCat !== "all" && m.categoryId !== selectedCat) return false;
    if (vegOnly && m.vegType !== "veg") return false;
    if (
      searchQuery.trim() &&
      !m.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !m.description.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const addToCart = (m: (typeof outletMenu)[0]) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.menuItemId === m.id);
      if (ex) return prev.map((i) => (i.menuItemId === m.id ? { ...i, quantity: i.quantity + 1 } : i));
      return [
        ...prev,
        {
          id: `web-${Date.now()}-${Math.random()}`,
          menuItemId: m.id,
          name: m.name,
          price: m.channelPrices.takeaway,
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

  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const applied = discountPct
    ? coupons.find(
        (c) =>
          c.active &&
          c.code.toLowerCase() === promoCode.trim().toLowerCase() &&
          subtotal >= c.minOrder
      )
    : undefined;
  const discountAmt = applied
    ? applied.type === "flat"
      ? Math.min(subtotal, applied.value)
      : Math.round((subtotal * applied.value) / 100)
    : 0;
  const taxable = Math.max(0, subtotal - discountAmt);
  const gst =
    Math.round(taxable + 2 * Number(((taxable * (outlet?.gstRate ?? 5)) / 200).toFixed(2))) -
    taxable;
  const packaging = mode === "delivery" ? 20 : 10;
  const total = taxable + gst + packaging;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await loginStorefrontCustomer(loginId, loginPassword);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAuthModalOpen(false);
    setLoginId("");
    setLoginPassword("");
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await registerStorefrontCustomer({
      ...regForm,
      outletId: outlet?.id,
      outletSlug: outlet?.slug,
    });
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAuthModalOpen(false);
    setRegForm({ name: "", phone: "", email: "", password: "", address: "" });
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (cart.length === 0) return;

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const digits = cleanPhone.replace(/\D/g, "");
    if (cleanName.length < 2) {
      setCheckoutError("Please enter your full name.");
      return;
    }
    if (digits.length < 10) {
      setCheckoutError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (mode === "delivery" && address.trim().length < 6) {
      setCheckoutError("Please enter your full delivery address.");
      return;
    }

    if (!currentStorefrontCustomer && createAcctPassword.length > 0) {
      const result = await registerStorefrontCustomer({
        name: cleanName,
        phone: cleanPhone,
        email: customerEmail.trim(),
        password: createAcctPassword.trim(),
        address: address.trim(),
        outletId: outlet?.id,
        outletSlug: outlet?.slug,
      });
      if (!result.ok) {
        setCheckoutError(result.error);
        return;
      }
    } else if (
      currentStorefrontCustomer &&
      address.trim() &&
      address.trim() !== currentStorefrontCustomer.address
    ) {
      updateStorefrontAddress(address.trim());
    }

    const ord = await createOrder({
      type: mode,
      channel: "Storefront",
      outletId: outlet?.id || "bo-1",
      outletSlug: outlet?.slug || "spice-route",
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerEmail: customerEmail.trim() || undefined,
      deliveryAddress: mode === "delivery" ? address.trim() : undefined,
      items: cart,
      discountAmount: discountAmt,
      discountLabel: applied?.code,
      packagingCharge: packaging,
      paymentMode,
      paymentStatus: "pending",
    });
    if (!ord) return;
    setTrackingOrderId(ord.id);
    if (paymentMode !== "Cash") void payOrder(ord.id);
    setCart([]);
    setCartOpen(false);
    setCreateAcctPassword("");
  };

  // Template-driven surface tokens
  const pageBgClass = isDark
    ? "bg-[#100f10] text-[#ffe6ce]"
    : isRoyal
    ? "bg-[#FAF7F2] text-[#1C1917]"
    : isMinimal
    ? "bg-[#F5F0DF] text-[#1A483C]"
    : "bg-[#fffbf2] text-[#231813]";

  const cardSurfaceClass = isDark
    ? "bg-[#191719] border-white/10 text-[#ffe6ce]"
    : isRoyal
    ? "bg-white border-[#E7DEC8] text-[#1C1917]"
    : isMinimal
    ? "bg-[#fbf8ef] border-[#1a483c]/15 text-[#1A483C]"
    : "bg-white border-[#362118]/20 text-[#231813]";

  const softBandClass = isDark
    ? "bg-[#161416] border-white/10"
    : isRoyal
    ? "bg-[#F3ECE0] border-[#E7DEC8]"
    : isMinimal
    ? "bg-[#ECE5CE]/65 border-[#1a483c]/15"
    : "bg-[#fff2cc] border-[#231813]/20";

  const pageBannerClass = isDark
    ? "bg-gradient-to-br from-[#1b181b] via-[#121012] to-[#1f1612] border-b border-white/10 text-[#ffe6ce]"
    : isRoyal
    ? "bg-[#2c231c] border-b border-[#ebd6a9]/20 text-[#fff9e7]"
    : isMinimal
    ? "bg-[#1a483c] border-b border-[#1a483c] text-[#f5f0df]"
    : "bg-[#ffce47] border-b-2 border-[#231813] text-[#231813]";

  const mutedTextClass = isDark
    ? "text-[#bfb0a4]"
    : isRoyal
    ? "text-[#6B5E4C]"
    : isMinimal
    ? "text-[#1a483c]/75"
    : "text-[#5a453b]";

  const headingFontClass = isRoyal || isMinimal ? "font-serif font-normal" : "font-extrabold";

  const primaryAccentBg = isBistro
    ? "bg-[#a52816] text-white hover:bg-[#861f12]"
    : isDark
    ? "bg-[#ff9059] hover:bg-[#ff7a38] text-[#100f10]"
    : isRoyal
    ? "bg-[#8C6239] hover:bg-[#734E2B] text-white"
    : "bg-[#1a483c] hover:bg-[#12332a] text-[#f5f0df]";

  const accentTextClass = isBistro
    ? "text-[#a52816]"
    : isDark
    ? "text-[#ff9059]"
    : isRoyal
    ? "text-[#8C6239]"
    : "text-[#1a483c]";

  const pillBadgeClass = isDark
    ? "bg-[#ff9059]/15 text-[#ff9059]"
    : isRoyal
    ? "bg-[#F4ECDD] text-[#6E4B27]"
    : isMinimal
    ? "bg-[#1a483c]/10 text-[#1a483c]"
    : "bg-[#a52816]/10 text-[#a52816]";

  const renderModeToggle = (darkVariant = true) => (
    <div
      className={`inline-flex p-1 rounded-xl border ${
        darkVariant ? "bg-white/10 border-white/15" : "bg-black/5 border-black/10"
      }`}
    >
      <button
        type="button"
        onClick={() => setMode("delivery")}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
          mode === "delivery"
            ? primaryAccentBg + " shadow-sm"
            : darkVariant
            ? "text-gray-200 hover:text-white"
            : "opacity-75 hover:opacity-100"
        }`}
      >
        <Truck className="w-3.5 h-3.5" /> Home Delivery
      </button>
      <button
        type="button"
        onClick={() => setMode("takeaway")}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
          mode === "takeaway"
            ? primaryAccentBg + " shadow-sm"
            : darkVariant
            ? "text-gray-200 hover:text-white"
            : "opacity-75 hover:opacity-100"
        }`}
      >
        <Store className="w-3.5 h-3.5" /> Self Pickup
      </button>
    </div>
  );

  const openAccountAction = () => {
    if (currentStorefrontCustomer) {
      setAccountModalOpen(true);
    } else {
      setAuthError(null);
      setAuthTab("login");
      setAuthModalOpen(true);
    }
  };

  // Reusable Live Order Tracker
  const renderLiveOrderTracker = () =>
    trackedOrder ? (
      <div
        className={`rounded-3xl p-6 border-2 shadow-elevated space-y-4 ${
          isDark
            ? "bg-[#191719] border-[#ff9059]/40 text-[#ffe6ce]"
            : "bg-white border-[#2E9240]/35 text-[#16212E]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className={`text-xs font-extrabold uppercase ${accentTextClass}`}>
              Live Kitchen &amp; Dispatch Tracker
            </span>
            <h2 className="text-xl font-extrabold">
              Order {trackedOrder.orderNumber} (Token #{trackedOrder.tokenNumber})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${
                isDark ? "bg-[#ff9059]/20 text-[#ff9059]" : "bg-[#ECF9E6] text-[#1E873C]"
              }`}
            >
              {trackedOrder.status.replace(/_/g, " ")}
            </span>
            <Link
              href={`/track/${trackedOrder.id}`}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-extrabold ${
                isDark
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-[#DCECC9] text-[#16212E] hover:bg-[#F5FBE9]"
              }`}
            >
              Full Tracker <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          {[
            { label: "Confirmed", done: true, icon: CheckCircle2 },
            { label: "Preparing", done: trackedOrder.kotStatus !== "pending", icon: ChefHat },
            {
              label: "Ready",
              done: trackedOrder.kotStatus === "ready" || trackedOrder.kotStatus === "bumped",
              icon: Clock,
            },
            { label: "Dispatched", done: trackedOrder.kotStatus === "bumped", icon: Truck },
          ].map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.label}
                className={`p-3 rounded-xl border ${
                  st.done
                    ? isDark
                      ? "bg-[#ff9059]/15 border-[#ff9059]/40 text-[#ff9059]"
                      : "bg-[#ECF9E6] border-[#A7DBA0] text-[#1E873C]"
                    : isDark
                    ? "bg-white/5 border-white/10 text-slate-500"
                    : "bg-gray-50 border-gray-200 text-gray-400"
                }`}
              >
                <Icon className="w-5 h-5 mx-auto mb-1" />
                <p className="font-bold">{st.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    ) : null;

  // Reusable Page Banner for sub-pages (Menu, Our Story, Reservations, Contact)
  const renderPageBanner = (
    kicker: string,
    title: string,
    subtitle: string,
    rightSlot?: React.ReactNode
  ) => (
    <section className={`w-full py-12 sm:py-16 ${pageBannerClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.2em] opacity-80">
            {kicker}
          </span>
          <h1 className={`text-3xl sm:text-5xl leading-tight tracking-tight ${headingFontClass}`}>
            {title}
          </h1>
          <p className="text-sm sm:text-base opacity-85 leading-relaxed">{subtitle}</p>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </section>
  );

  // Reusable Menu Card renderer
  const renderMenuGrid = (items: typeof outletMenu) => {
    if (isMinimal) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => {
            const inCart = cart.find((c) => c.menuItemId === item.id);
            return (
              <div
                key={item.id}
                className="rk-item bg-[#fbf8ef] rounded-2xl border border-[#1a483c]/15 p-4 flex items-center justify-between gap-4 hover:border-[#1a483c]/45 transition"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase ${
                        item.vegType === "veg" ? "text-[#1E873C]" : "text-amber-700"
                      }`}
                    >
                      ● {item.vegType}
                    </span>
                    {item.bestseller && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100/80 text-amber-900">
                        ★ Popular
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-serif text-[#1a483c] truncate">{item.name}</h3>
                  <p className="text-xs text-[#1a483c]/70 line-clamp-2">{item.description}</p>
                  <div className="pt-1 flex items-center gap-3">
                    <span className="text-base font-extrabold text-[#1a483c]">
                      ₹{item.channelPrices.takeaway}
                    </span>
                    {inCart ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1a483c] text-[#f5f0df]">
                        <button type="button" onClick={() => updateQty(item.id, -1)}>
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-extrabold">{inCart.quantity}</span>
                        <button type="button" onClick={() => updateQty(item.id, 1)}>
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="px-3.5 py-1.5 rounded-full border border-[#1a483c] text-[#1a483c] hover:bg-[#1a483c] hover:text-[#f5f0df] text-xs font-extrabold transition"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>
                <img
                  src={item.image || designFor(template).image}
                  alt={item.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shrink-0 border border-[#1a483c]/15"
                />
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div
        className={`grid gap-5 ${
          isRoyal
            ? "grid-cols-1 md:grid-cols-2"
            : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {items.map((item) => {
          const inCart = cart.find((c) => c.menuItemId === item.id);
          return (
            <div
              key={item.id}
              className={`rk-item rounded-3xl border shadow-soft overflow-hidden flex flex-col justify-between hover:shadow-elevated transition ${cardSurfaceClass}`}
            >
              <div>
                <div className={`relative ${isRoyal ? "h-52" : isDark ? "h-56" : "h-44"}`}>
                  <img
                    src={item.image || designFor(template).image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  {item.bestseller && (
                    <span
                      className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                        isDark
                          ? "bg-[#ff9059] text-[#100f10]"
                          : isRoyal
                          ? "bg-[#231c16]/90 text-[#ebd6a9]"
                          : "bg-[#231813]/90 text-[#ffce47]"
                      }`}
                    >
                      ★ Bestseller
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <span
                    className={`text-[10px] font-extrabold uppercase ${
                      item.vegType === "veg"
                        ? isDark
                          ? "text-emerald-400"
                          : "text-[#1E873C]"
                        : isDark
                        ? "text-[#ff9059]"
                        : "text-amber-700"
                    }`}
                  >
                    ● {item.vegType}
                  </span>
                  <h3 className={`text-base mt-0.5 ${headingFontClass}`}>{item.name}</h3>
                  <p className={`text-xs mt-1 line-clamp-2 ${mutedTextClass}`}>
                    {item.description}
                  </p>
                </div>
              </div>
              <div className="px-4 pb-4 flex items-center justify-between">
                <span
                  className={`text-lg font-extrabold ${
                    isDark ? "text-[#ff9059]" : isRoyal ? "text-[#6E4B27]" : ""
                  }`}
                >
                  ₹{item.channelPrices.takeaway}
                </span>
                {inCart ? (
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full shadow-sm ${primaryAccentBg}`}
                  >
                    <button type="button" onClick={() => updateQty(item.id, -1)}>
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold">{inCart.quantity}</span>
                    <button type="button" onClick={() => updateQty(item.id, 1)}>
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => addToCart(item)}
                    className={`px-4 py-2 rounded-full text-xs font-extrabold transition ${
                      isDark
                        ? "bg-[#ff9059]/15 hover:bg-[#ff9059] text-[#ff9059] hover:text-[#100f10] border border-[#ff9059]/30"
                        : isRoyal
                        ? "bg-[#F4ECDD] hover:bg-[#8C6239] text-[#6E4B27] hover:text-white"
                        : "bg-[#fff2cc] hover:bg-[#a52816] text-[#231813] hover:text-white border border-[#231813]/20"
                    }`}
                  >
                    + Add to Bag
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const guestReviews = [
    {
      name: "Ananya R.",
      tag: "Direct Delivery",
      rating: "5.0",
      text: `Ordering directly from ${brandTitle} arrived piping hot and neatly packed. Every dish tasted just like dining in.`,
    },
    {
      name: "Karthik M.",
      tag: "Weekend Dinner",
      rating: "4.9",
      text: `Warm hospitality, zero waiting after booking our table online, and generous portions across the entire menu.`,
    },
    {
      name: "Meera S.",
      tag: "Regular Guest",
      rating: "5.0",
      text: `Our go-to spot in ${outlet.city || "town"} for family dinners. Love the fresh ingredients and quick self-pickup option.`,
    },
  ];

  const faqItems = [
    {
      q: "Do you offer both home delivery and self pickup?",
      a: `Yes! You can switch between Home Delivery and Self Pickup right on our Menu page and place your order directly with ${brandTitle} with zero middleman markups.`,
    },
    {
      q: "How do table reservations work?",
      a: showReservations
        ? "Visit our Reservations page, choose your preferred date, time slot, party size, and seating preference. Sign in to confirm and track your booking instantly."
        : "Walk-in seating is welcome during all opening hours. Call us ahead for larger family or group tables.",
    },
    {
      q: "Are pure vegetarian dishes available?",
      a: "Yes. Use the 'Pure Veg Only' filter on our Menu page to browse all freshly prepared vegetarian starters, mains, breads, and beverages.",
    },
    {
      q: "Can we place bulk orders or book for celebrations?",
      a: "Absolutely. Use the inquiry form on our Contact page or reach us directly via phone or WhatsApp and our kitchen team will tailor a menu for your event.",
    },
  ];

  return (
    <div className={`rk-shop ${template} min-h-screen flex flex-col pb-20 md:pb-0 ${pageBgClass}`}>
      {/* FIXED / STICKY SITE-WIDE NAVIGATION HEADER */}
      <StorefrontHeader
        template={template}
        brandTitle={brandTitle}
        logoUrl={cfg?.logoUrl}
        basePath={basePath}
        activePage={activePage}
        showReservations={showReservations}
        cartItemCount={cartItemCount}
        accountName={currentStorefrontCustomer?.name}
        city={outlet.city}
        phone={contactPhoneText}
        onAccount={openAccountAction}
        onCart={() => setCartOpen(true)}
      />

      {/* ================================================================= */}
      {/* PAGE 1: HOME PAGE                                                 */}
      {/* ================================================================= */}
      {activePage === "home" && (
        <>
          <RestaurantHero
            template={template}
            name={brandTitle}
            city={outlet.city}
            config={{ ...cfg, desktopBannerUrl: cfg?.desktopBannerUrl || outlet.heroImage }}
            images={outletMenu.map((i) => i.image)}
            count={cartItemCount}
            account={currentStorefrontCustomer?.name}
            hideHeader
            menuHref={`${basePath}/menu`}
            reserveHref={showReservations ? `${basePath}/reservations` : undefined}
            onAccount={openAccountAction}
            onReserve={() => setBookingModalOpen(true)}
            onCart={() => setCartOpen(true)}
          />

          {/* Quick Info Highlights Strip */}
          <section className={`border-b ${softBandClass}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
              <div className="flex items-center gap-3">
                <Clock className={`w-5 h-5 shrink-0 ${accentTextClass}`} />
                <div className="min-w-0">
                  <p className="font-extrabold">Open Today</p>
                  <p className={`text-xs truncate ${mutedTextClass}`}>{weekdayHours}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className={`w-5 h-5 shrink-0 ${accentTextClass}`} />
                <div className="min-w-0">
                  <p className="font-extrabold">Location</p>
                  <p className={`text-xs truncate ${mutedTextClass}`}>{addressText}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Truck className={`w-5 h-5 shrink-0 ${accentTextClass}`} />
                <div className="min-w-0">
                  <p className="font-extrabold">Direct Ordering</p>
                  <p className={`text-xs truncate ${mutedTextClass}`}>Home Delivery &amp; Self Pickup</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Star className={`w-5 h-5 shrink-0 ${accentTextClass}`} />
                <div className="min-w-0">
                  <p className="font-extrabold">4.9★ Rated Kitchen</p>
                  <p className={`text-xs truncate ${mutedTextClass}`}>{availableMenu.length} freshly made dishes</p>
                </div>
              </div>
            </div>
          </section>

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
            {renderLiveOrderTracker()}

            {/* Signature Dishes / Bestsellers Showcase */}
            <section id="menu" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                    <Flame className="w-3.5 h-3.5" /> Kitchen Highlights
                  </span>
                  <h2 className={`text-3xl sm:text-4xl mt-1 ${headingFontClass}`}>
                    {isMinimal
                      ? "Morning favourites"
                      : isRoyal
                      ? "Signature selections"
                      : isDark
                      ? "House favourites"
                      : "Bestselling dishes"}
                  </h2>
                </div>
                <Link
                  href={`${basePath}/menu`}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition ${primaryAccentBg}`}
                >
                  <span>View Full Menu ({availableMenu.length})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {featuredDishes.length > 0 ? (
                renderMenuGrid(featuredDishes)
              ) : (
                <div className={`rounded-3xl border p-8 text-center ${cardSurfaceClass}`}>
                  <p className="text-sm font-bold">Our seasonal menu is being prepared. Check back shortly!</p>
                </div>
              )}
            </section>

            {/* Browse by Category Strip */}
            {availableCategories.length > 0 && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className={`text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                      Explore Our Kitchen
                    </span>
                    <h2 className={`text-2xl sm:text-3xl mt-1 ${headingFontClass}`}>
                      Browse by Category
                    </h2>
                  </div>
                  <Link
                    href={`${basePath}/menu`}
                    className={`text-xs sm:text-sm font-extrabold inline-flex items-center gap-1 hover:underline ${accentTextClass}`}
                  >
                    See all categories <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {availableCategories.slice(0, 8).map((cat) => {
                    const catItems = availableMenu.filter((m) => m.categoryId === cat.id);
                    const coverImg = catItems[0]?.image || designFor(template).image;
                    return (
                      <Link
                        key={cat.id}
                        href={`${basePath}/menu?category=${encodeURIComponent(cat.id)}`}
                        className={`group rounded-2xl border overflow-hidden transition hover:shadow-elevated ${cardSurfaceClass}`}
                      >
                        <div className="h-32 sm:h-36 overflow-hidden relative">
                          <img
                            src={coverImg}
                            alt={cat.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
                            <span className={`text-sm sm:text-base leading-tight ${isRoyal || isMinimal ? "font-serif" : "font-extrabold"}`}>
                              {cat.name}
                            </span>
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm shrink-0">
                              {catItems.length}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Why Order Direct & Dine With Us */}
            <section className={`rounded-3xl border p-6 sm:p-10 space-y-6 ${softBandClass}`}>
              <div className="max-w-2xl">
                <span className={`text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                  The {brandTitle} Experience
                </span>
                <h2 className={`text-2xl sm:text-3xl mt-1 ${headingFontClass}`}>
                  Why guests dine &amp; order direct with us
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    icon: ChefHat,
                    title: "Cooked Fresh to Order",
                    desc: "Every plate is prepared in small batches using fresh daily produce—never pre-cooked or reheated.",
                  },
                  {
                    icon: Tag,
                    title: "Direct Website Savings",
                    desc: "Order straight from our kitchen with transparent menu pricing, zero inflated app fees, and instant order tracking.",
                  },
                  {
                    icon: HeartHandshake,
                    title: "Warm Hospitality",
                    desc: showReservations
                      ? "Reserve your favorite table in seconds for family dinners, date nights, or weekend gatherings."
                      : "Enjoy quick self-pickup, reliable home delivery, and welcoming dine-in service every day.",
                  },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className={`rounded-2xl border p-6 space-y-3 ${cardSurfaceClass}`}
                    >
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${pillBadgeClass}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className={`text-lg ${headingFontClass}`}>{feat.title}</h3>
                      <p className={`text-sm leading-relaxed ${mutedTextClass}`}>{feat.desc}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Our Story Teaser + Photo Gallery */}
            <section className={`rounded-3xl border shadow-soft p-6 sm:p-10 ${cardSurfaceClass}`}>
              <div className={`grid grid-cols-1 ${showGallery ? "lg:grid-cols-12" : ""} gap-8 items-center`}>
                <div className={`${showGallery ? "lg:col-span-6" : ""} space-y-4`}>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${pillBadgeClass}`}>
                    <UtensilsCrossed className="w-3.5 h-3.5" /> Our Story
                  </span>
                  <h2 className={`text-2xl sm:text-4xl leading-tight ${headingFontClass}`}>
                    {aboutTitleText}
                  </h2>
                  <p className={`text-sm sm:text-base leading-relaxed ${mutedTextClass}`}>
                    {aboutStoryText}
                  </p>
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className={`p-3.5 rounded-2xl border ${softBandClass}`}>
                      <p className={`text-lg font-extrabold ${accentTextClass}`}>4.9★</p>
                      <p className={`text-[11px] font-bold ${mutedTextClass}`}>Guest Rating</p>
                    </div>
                    <div className={`p-3.5 rounded-2xl border ${softBandClass}`}>
                      <p className="text-lg font-extrabold">100%</p>
                      <p className={`text-[11px] font-bold ${mutedTextClass}`}>Freshly Made</p>
                    </div>
                    <div className={`p-3.5 rounded-2xl border ${softBandClass}`}>
                      <p className={`text-lg font-extrabold ${accentTextClass}`}>Direct</p>
                      <p className={`text-[11px] font-bold ${mutedTextClass}`}>Kitchen Dispatch</p>
                    </div>
                  </div>
                  <div className="pt-2">
                    <Link
                      href={`${basePath}/about`}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition ${primaryAccentBg}`}
                    >
                      <span>Read Our Full Story</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {showGallery && availableMenu.length > 0 && (
                  <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                    {availableMenu.slice(0, 4).map((dish) => (
                      <div key={dish.id} className="relative h-40 sm:h-48 rounded-2xl overflow-hidden group">
                        <img
                          src={dish.image || designFor(template).image}
                          alt={dish.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3">
                          <p className="text-xs font-extrabold text-white truncate">{dish.name}</p>
                          <p className="text-[10px] font-bold text-[#ffce47]">₹{dish.channelPrices.takeaway}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Direct Ordering Offer Banner */}
            {hasCoupons && (
              <section className={`rounded-3xl p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${pageBannerClass}`}>
                <div className="space-y-2 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest opacity-85">
                    <Sparkles className="w-4 h-4" /> Exclusive Website Offer
                  </span>
                  <h2 className={`text-2xl sm:text-3xl ${headingFontClass}`}>
                    Save more when you order directly from {brandTitle}
                  </h2>
                  <p className="text-sm opacity-85">
                    Use code{" "}
                    <span className="font-mono font-extrabold px-2 py-0.5 rounded bg-black/15">
                      {activePromoCoupon?.code || "DIRECT20"}
                    </span>{" "}
                    at checkout for instant direct-order savings and earn loyalty points on every order.
                  </p>
                </div>
                <Link
                  href={`${basePath}/menu`}
                  className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-extrabold shrink-0 transition shadow-sm ${
                    isBistro
                      ? "bg-[#231813] text-[#ffce47] hover:bg-[#a52816] hover:text-white"
                      : isMinimal
                      ? "bg-[#f5f0df] text-[#1a483c] hover:bg-white"
                      : isRoyal
                      ? "bg-[#ebd6a9] text-[#231c16] hover:bg-white"
                      : "bg-[#ff9059] text-[#100f10] hover:bg-[#ff7b38]"
                  }`}
                >
                  <span>Start Ordering</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </section>
            )}

            {/* Guest Reviews / Testimonials */}
            <section className="space-y-6">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                  Guest Love
                </span>
                <h2 className={`text-2xl sm:text-3xl ${headingFontClass}`}>
                  What our diners say
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {guestReviews.map((rev) => (
                  <div
                    key={rev.name}
                    className={`rounded-3xl border p-6 flex flex-col justify-between gap-4 shadow-soft ${cardSurfaceClass}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className="w-4 h-4 fill-current" />
                          ))}
                        </div>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${pillBadgeClass}`}>
                          {rev.tag}
                        </span>
                      </div>
                      <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                        &ldquo;{rev.text}&rdquo;
                      </p>
                    </div>
                    <p className="text-xs font-extrabold">{rev.name}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Table Reservation Callout */}
            {showReservations && (
              <section className={`rounded-3xl border p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${cardSurfaceClass}`}>
                <div className="lg:col-span-8 space-y-3">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${pillBadgeClass}`}>
                    <Calendar className="w-3.5 h-3.5" /> Dine-In Reservations
                  </span>
                  <h2 className={`text-2xl sm:text-4xl ${headingFontClass}`}>
                    Planning dinner or a weekend celebration?
                  </h2>
                  <p className={`text-sm sm:text-base max-w-2xl ${mutedTextClass}`}>
                    Book your table online in under a minute. Pick your date, time slot, and seating preference with instant confirmation synced directly to our floor desk.
                  </p>
                </div>
                <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
                  <Link
                    href={`${basePath}/reservations`}
                    className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-extrabold transition ${primaryAccentBg}`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Book a Table</span>
                  </Link>
                  <Link
                    href={`${basePath}/contact`}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-current/25 text-sm font-extrabold hover:bg-black/5 transition"
                  >
                    <span>Visit &amp; Hours</span>
                  </Link>
                </div>
              </section>
            )}
          </main>
        </>
      )}

      {/* ================================================================= */}
      {/* PAGE 2: MENU & ONLINE ORDERING PAGE                               */}
      {/* ================================================================= */}
      {activePage === "menu" && (
        <>
          {renderPageBanner(
            branchLocation,
            isMinimal ? "The café menu" : isRoyal ? "À la carte" : isDark ? "The selection" : "Our Menu",
            `Order freshly prepared dishes directly from ${brandTitle} for home delivery or quick self pickup.`,
            renderModeToggle(isDark || isRoyal || isMinimal)
          )}

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
            {renderLiveOrderTracker()}

            <section id="menu" className="space-y-6">
              {/* Filter & Search Bar */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 opacity-50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Search ${brandTitle} menu...`}
                      className={`w-full pl-10 pr-4 py-2.5 rounded-full border text-xs sm:text-sm font-medium focus:outline-none ${
                        isDark
                          ? "bg-[#191719] border-white/15 text-white placeholder:text-slate-400 focus:border-[#ff9059]"
                          : "bg-white border-black/15 text-[#16212E] focus:border-current"
                      }`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVegOnly((v) => !v)}
                      className={`px-4 py-2.5 rounded-full text-xs font-extrabold border transition ${
                        vegOnly
                          ? isDark
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                            : "bg-[#ECF9E6] border-[#2E9240] text-[#1E873C]"
                          : isDark
                          ? "bg-[#191719] border-white/15 text-slate-300"
                          : "bg-white border-black/15 text-[#475569]"
                      }`}
                    >
                      ● Pure Veg Only
                    </button>
                    {selectedCat !== "all" && (
                      <button
                        type="button"
                        onClick={() => setSelectedCat("all")}
                        className="px-3.5 py-2.5 rounded-full text-xs font-bold border border-current/20 hover:bg-black/5 transition"
                      >
                        Clear filter
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCat("all")}
                    className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                      selectedCat === "all"
                        ? primaryAccentBg + " shadow-sm"
                        : isDark
                        ? "bg-[#191719] border border-white/10 text-slate-300"
                        : "bg-white border border-black/15 text-[#231813]"
                    }`}
                  >
                    All Dishes ({availableMenu.length})
                  </button>
                  {availableCategories.map((c) => {
                    const count = availableMenu.filter((m) => m.categoryId === c.id).length;
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => setSelectedCat(c.id)}
                        className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                          selectedCat === c.id
                            ? primaryAccentBg + " shadow-sm"
                            : isDark
                            ? "bg-[#191719] border border-white/10 text-slate-300"
                            : "bg-white border border-black/15 text-[#231813]"
                        }`}
                      >
                        {c.name} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className={`rounded-3xl border p-12 text-center space-y-3 ${cardSurfaceClass}`}>
                  <UtensilsCrossed className={`w-10 h-10 mx-auto opacity-40 ${accentTextClass}`} />
                  <p className="text-base font-extrabold">
                    {availableMenu.length
                      ? "No dishes match your current filters."
                      : "Our menu is being prepared. Please check back soon."}
                  </p>
                  {availableMenu.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCat("all");
                        setVegOnly(false);
                        setSearchQuery("");
                      }}
                      className={`px-5 py-2 rounded-full text-xs font-extrabold ${primaryAccentBg}`}
                    >
                      Show All Dishes
                    </button>
                  )}
                </div>
              ) : (
                renderMenuGrid(filtered)
              )}
            </section>

            {/* Kitchen Standards & Direct Ordering Note */}
            <section className={`rounded-3xl border p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 ${softBandClass}`}>
              <div className="flex items-start gap-3">
                <Leaf className={`w-5 h-5 shrink-0 mt-0.5 ${accentTextClass}`} />
                <div>
                  <h3 className="text-sm font-extrabold">Fresh Daily Ingredients</h3>
                  <p className={`text-xs mt-1 ${mutedTextClass}`}>
                    Prepared fresh to order in our kitchen with clear vegetarian &amp; spice preferences.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Truck className={`w-5 h-5 shrink-0 mt-0.5 ${accentTextClass}`} />
                <div>
                  <h3 className="text-sm font-extrabold">Tamper-Proof Packaging</h3>
                  <p className={`text-xs mt-1 ${mutedTextClass}`}>
                    Sealed spill-free containers designed to preserve aroma and warmth until delivery.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Receipt className={`w-5 h-5 shrink-0 mt-0.5 ${accentTextClass}`} />
                <div>
                  <h3 className="text-sm font-extrabold">Live Kitchen Tracking</h3>
                  <p className={`text-xs mt-1 ${mutedTextClass}`}>
                    Follow your order token from kitchen prep to ready and dispatch in real time.
                  </p>
                </div>
              </div>
            </section>
          </main>
        </>
      )}

      {/* ================================================================= */}
      {/* PAGE 3: OUR STORY / ABOUT PAGE                                    */}
      {/* ================================================================= */}
      {activePage === "about" && (
        <>
          {renderPageBanner(
            `About ${brandTitle}`,
            aboutTitleText,
            tagline
          )}

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
            {/* Story Narrative + Stats */}
            <section className={`rounded-3xl border shadow-soft p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${cardSurfaceClass}`}>
              <div className="lg:col-span-7 space-y-4">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${pillBadgeClass}`}>
                  <UtensilsCrossed className="w-3.5 h-3.5" /> Our Kitchen &amp; Heritage
                </span>
                <h2 className={`text-2xl sm:text-4xl leading-tight ${headingFontClass}`}>
                  Rooted in flavour, served with warmth in {outlet.city || "our neighbourhood"}
                </h2>
                <p className={`text-sm sm:text-base leading-relaxed ${mutedTextClass}`}>
                  {aboutStoryText}
                </p>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                  From slow-simmered house bases to crisp oven-fresh sides, every item on our menu is balanced for both relaxed dine-in evenings and convenient direct delivery straight to your home.
                </p>
              </div>
              <div className="lg:col-span-5 grid grid-cols-2 gap-4">
                {[
                  { value: "4.9★", label: "Average Guest Rating" },
                  { value: `${availableMenu.length}+`, label: "Signature Dishes" },
                  { value: "100%", label: "Cooked to Order" },
                  { value: "7 Days", label: "Fresh Kitchen Service" },
                ].map((stat) => (
                  <div key={stat.label} className={`rounded-2xl border p-5 space-y-1 ${softBandClass}`}>
                    <p className={`text-2xl sm:text-3xl font-extrabold ${accentTextClass}`}>{stat.value}</p>
                    <p className={`text-xs font-bold ${mutedTextClass}`}>{stat.label}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Culinary Philosophy */}
            <section className="space-y-6">
              <div className="max-w-2xl">
                <span className={`text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                  What Guides Our Kitchen
                </span>
                <h2 className={`text-2xl sm:text-3xl mt-1 ${headingFontClass}`}>
                  Three principles behind every plate
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    icon: Leaf,
                    title: "Seasonal Sourcing",
                    desc: "Produce, herbs, and whole spices are sourced fresh every morning from trusted local suppliers.",
                  },
                  {
                    icon: Flame,
                    title: "Small-Batch Craft",
                    desc: "We cook in focused batches to preserve authentic texture, aroma, and vibrant natural flavours.",
                  },
                  {
                    icon: Users,
                    title: "Built for Gathering",
                    desc: "Whether it’s a quick weekday lunch or a celebratory family dinner, our dining room is made to feel welcoming.",
                  },
                ].map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div key={pillar.title} className={`rounded-3xl border p-6 space-y-3 ${cardSurfaceClass}`}>
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${pillBadgeClass}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className={`text-lg ${headingFontClass}`}>{pillar.title}</h3>
                      <p className={`text-sm leading-relaxed ${mutedTextClass}`}>{pillar.desc}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Signature Dish Photo Gallery */}
            {showGallery && availableMenu.length > 0 && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className={`text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                      From Our Pass
                    </span>
                    <h2 className={`text-2xl sm:text-3xl mt-1 ${headingFontClass}`}>
                      Inside the {brandTitle} Kitchen
                    </h2>
                  </div>
                  <Link
                    href={`${basePath}/menu`}
                    className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold hover:underline ${accentTextClass}`}
                  >
                    Order these dishes <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableMenu.slice(0, 6).map((dish) => (
                    <div key={dish.id} className="relative h-56 sm:h-64 rounded-3xl overflow-hidden group">
                      <img
                        src={dish.image || designFor(template).image}
                        alt={dish.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4">
                        <p className="text-sm font-extrabold text-white">{dish.name}</p>
                        <p className="text-xs text-white/80 line-clamp-1 mt-0.5">{dish.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Bottom CTA */}
            <section className={`rounded-3xl border p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${softBandClass}`}>
              <div className="space-y-2 max-w-xl">
                <h2 className={`text-2xl sm:text-3xl ${headingFontClass}`}>
                  Ready to taste what’s cooking today?
                </h2>
                <p className={`text-sm ${mutedTextClass}`}>
                  Browse our full menu for direct delivery or reserve a table for your next visit.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`${basePath}/menu`}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-extrabold transition ${primaryAccentBg}`}
                >
                  <span>Explore Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {showReservations && (
                  <Link
                    href={`${basePath}/reservations`}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-current/25 text-sm font-extrabold hover:bg-black/5 transition"
                  >
                    <span>Book a Table</span>
                  </Link>
                )}
              </div>
            </section>
          </main>
        </>
      )}

      {/* ================================================================= */}
      {/* PAGE 4: TABLE RESERVATIONS PAGE                                   */}
      {/* ================================================================= */}
      {activePage === "reservations" && (
        <>
          {renderPageBanner(
            `${brandTitle} · Dine-In`,
            "Reserve Your Table",
            `Choose your preferred date, dining slot, and seating area at ${addressText}. Instant confirmation synced with our floor desk.`
          )}

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
            {showReservations ? (
              <TableBookingSection
                brandTitle={brandTitle}
                addressText={addressText}
                outletId={outlet?.id || "bo-1"}
                outletSlug={outlet?.slug || "spice-route"}
                tables={tables}
                heroGradient={theme.heroGradient}
                heroBg={theme.heroBg}
                isDark={isDark}
                isRoyal={isRoyal}
                headingFontClass={headingFontClass}
                cardSurfaceClass={cardSurfaceClass}
                mutedTextClass={mutedTextClass}
                primaryAccentBg={primaryAccentBg}
                accentTextClass={accentTextClass}
                isAuthenticated={!!currentStorefrontCustomer}
                onRequireLogin={(tab = "login") => {
                  setAuthError(null);
                  setAuthTab(tab);
                  setAuthModalOpen(true);
                }}
                initialName={currentStorefrontCustomer?.name}
                initialPhone={currentStorefrontCustomer?.phone}
                initialEmail={currentStorefrontCustomer?.email}
                onCreateReservation={createReservation}
              />
            ) : (
              <div className={`rounded-3xl border p-10 text-center space-y-4 ${cardSurfaceClass}`}>
                <Calendar className={`w-10 h-10 mx-auto ${accentTextClass}`} />
                <h2 className={`text-2xl ${headingFontClass}`}>Online Reservations Currently Paused</h2>
                <p className={`text-sm max-w-md mx-auto ${mutedTextClass}`}>
                  Walk-in dining is available during our opening hours, or you can order directly from our online menu.
                </p>
                <Link
                  href={`${basePath}/menu`}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-extrabold ${primaryAccentBg}`}
                >
                  <span>Order Online</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}

            {/* Dining Info & Seating Notes */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className={`rounded-3xl border p-6 space-y-2 ${cardSurfaceClass}`}>
                <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  <Clock className="w-4 h-4" /> Dining Hours
                </div>
                <p className="text-sm font-bold">{weekdayHours}</p>
                <p className="text-sm font-bold">{weekendHours}</p>
                <p className={`text-xs pt-1 ${mutedTextClass}`}>
                  Last kitchen order is taken 30 minutes before closing.
                </p>
              </div>
              <div className={`rounded-3xl border p-6 space-y-2 ${cardSurfaceClass}`}>
                <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  <Users className="w-4 h-4" /> Group &amp; Family Tables
                </div>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                  Hosting a birthday, anniversary, or team dinner of 8+ guests? Mention it in your booking notes or reach out via our Contact page so we can arrange connected seating.
                </p>
              </div>
              <div className={`rounded-3xl border p-6 space-y-2 ${cardSurfaceClass}`}>
                <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  <MapPin className="w-4 h-4" /> Arrival &amp; Location
                </div>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                  We hold reserved tables for 15 minutes past your booking time at <strong>{addressText}</strong>. Running late? Give us a quick call and we’ll keep your table ready.
                </p>
              </div>
            </section>
          </main>
        </>
      )}

      {/* ================================================================= */}
      {/* PAGE 5: CONTACT / VISIT US PAGE                                   */}
      {/* ================================================================= */}
      {activePage === "contact" && (
        <>
          {renderPageBanner(
            `Visit ${brandTitle}`,
            "Contact & Location",
            `Find our dining room, opening hours, direct phone & WhatsApp support, or send us a message for catering and events.`
          )}

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
            {/* 3 Contact Cards */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className={`rounded-3xl border p-6 space-y-2.5 shadow-soft ${cardSurfaceClass}`}>
                <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  <MapPin className="w-4 h-4" /> Our Address
                </div>
                <h2 className={`text-lg ${headingFontClass}`}>{brandTitle}</h2>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>{addressText}</p>
                {customDomain && (
                  <p className={`text-xs font-mono font-bold pt-1 ${accentTextClass}`}>{customDomain}</p>
                )}
              </div>

              <div className={`rounded-3xl border p-6 space-y-2.5 shadow-soft ${cardSurfaceClass}`}>
                <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  <Clock className="w-4 h-4" /> Opening Hours
                </div>
                <p className="text-sm font-bold">{weekdayHours}</p>
                <p className="text-sm font-bold">{weekendHours}</p>
                <p className={`text-xs ${mutedTextClass}`}>
                  Open for Dine-In, Takeaway &amp; Direct Home Delivery
                </p>
              </div>

              <div className={`rounded-3xl border p-6 space-y-2.5 shadow-soft ${cardSurfaceClass}`}>
                <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  <Phone className="w-4 h-4" /> Direct Contact
                </div>
                {contactPhoneText ? (
                  <p className="text-sm font-bold">
                    <a href={`tel:${contactPhoneText}`} className="hover:underline">
                      {contactPhoneText}
                    </a>
                  </p>
                ) : (
                  <p className={`text-xs ${mutedTextClass}`}>Reach us via the message form below</p>
                )}
                {contactEmailText && (
                  <p className={`text-sm inline-flex items-center gap-1.5 ${mutedTextClass}`}>
                    <Mail className={`w-4 h-4 shrink-0 ${accentTextClass}`} />
                    <a href={`mailto:${contactEmailText}`} className="hover:underline break-all">
                      {contactEmailText}
                    </a>
                  </p>
                )}
                {whatsappNumber && (
                  <div className="pt-2">
                    <a
                      href={`https://wa.me/${whatsappNumber.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1EBE5B] text-white text-xs font-extrabold transition"
                    >
                      <MessageCircle className="w-4 h-4" /> WhatsApp Us
                    </a>
                  </div>
                )}
              </div>
            </section>

            {/* Message Form + FAQ */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Interactive Inquiry Form */}
              <div className={`lg:col-span-7 rounded-3xl border p-6 sm:p-8 shadow-soft space-y-5 ${cardSurfaceClass}`}>
                <div>
                  <span className={`text-[11px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                    Write to Us
                  </span>
                  <h2 className={`text-2xl sm:text-3xl mt-1 ${headingFontClass}`}>
                    Send a message or catering inquiry
                  </h2>
                </div>

                {inquirySent ? (
                  <div className={`rounded-2xl border p-6 space-y-3 ${softBandClass}`}>
                    <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-base">
                      <CheckCircle2 className="w-5 h-5" /> Message Received!
                    </div>
                    <p className={`text-sm ${mutedTextClass}`}>
                      Thank you, <strong>{inquiryForm.name}</strong>. Our team at {brandTitle} has received your note and will get back to you shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setInquirySent(false);
                        setInquiryForm({
                          name: "",
                          phone: "",
                          email: "",
                          topic: "General Inquiry",
                          message: "",
                        });
                      }}
                      className={`px-4 py-2 rounded-full text-xs font-extrabold ${primaryAccentBg}`}
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setInquirySent(true);
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">Your Name *</label>
                        <input
                          required
                          value={inquiryForm.name}
                          onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                          placeholder="Full name"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                            isDark
                              ? "bg-[#100f10] border-white/15 text-white"
                              : "bg-white border-black/15 text-[#16212E]"
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Phone Number *</label>
                        <input
                          required
                          value={inquiryForm.phone}
                          onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                          placeholder="+91 98XXX XXXXX"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                            isDark
                              ? "bg-[#100f10] border-white/15 text-white"
                              : "bg-white border-black/15 text-[#16212E]"
                          }`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">Email Address</label>
                        <input
                          type="email"
                          value={inquiryForm.email}
                          onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                          placeholder="you@example.com"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                            isDark
                              ? "bg-[#100f10] border-white/15 text-white"
                              : "bg-white border-black/15 text-[#16212E]"
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Topic</label>
                        <select
                          value={inquiryForm.topic}
                          onChange={(e) => setInquiryForm({ ...inquiryForm, topic: e.target.value })}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                            isDark
                              ? "bg-[#100f10] border-white/15 text-white"
                              : "bg-white border-black/15 text-[#16212E]"
                          }`}
                        >
                          <option>General Inquiry</option>
                          <option>Catering &amp; Bulk Orders</option>
                          <option>Private Dining / Celebrations</option>
                          <option>Order Feedback</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Message *</label>
                      <textarea
                        required
                        rows={4}
                        value={inquiryForm.message}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                        placeholder="Tell us how we can help..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                          isDark
                            ? "bg-[#100f10] border-white/15 text-white"
                            : "bg-white border-black/15 text-[#16212E]"
                        }`}
                      />
                    </div>
                    <button
                      type="submit"
                      className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-extrabold transition ${primaryAccentBg}`}
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </button>
                  </form>
                )}
              </div>

              {/* FAQ Column */}
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center gap-2">
                  <HelpCircle className={`w-5 h-5 ${accentTextClass}`} />
                  <h2 className={`text-xl sm:text-2xl ${headingFontClass}`}>
                    Frequently Asked Questions
                  </h2>
                </div>
                <div className="space-y-3">
                  {faqItems.map((faq) => (
                    <div key={faq.q} className={`rounded-2xl border p-5 space-y-1.5 ${cardSurfaceClass}`}>
                      <h3 className="text-sm font-extrabold">{faq.q}</h3>
                      <p className={`text-xs leading-relaxed ${mutedTextClass}`}>{faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </main>
        </>
      )}

      {/* REAL MULTI-COLUMN BRANDED RESTAURANT FOOTER */}
      <StorefrontFooter
        template={template}
        brandTitle={brandTitle}
        logoUrl={cfg?.logoUrl}
        tagline={tagline}
        addressText={addressText}
        weekdayHours={weekdayHours}
        weekendHours={weekendHours}
        contactPhone={contactPhoneText}
        contactEmail={contactEmailText}
        whatsappNumber={whatsappNumber}
        customDomain={customDomain}
        basePath={basePath}
        showReservations={showReservations}
      />

      {/* Mobile Floating Cart Strip when items > 0 */}
      {cartItemCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 inset-x-4 z-40 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`w-full py-3.5 px-5 rounded-full shadow-elevated flex items-center justify-between text-sm font-extrabold ${primaryAccentBg}`}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              {cartItemCount} item{cartItemCount > 1 ? "s" : ""} · ₹{subtotal}
            </span>
            <span>View Cart &amp; Order →</span>
          </button>
        </div>
      )}

      {/* CUSTOMER LOGIN / REGISTER MODAL */}
      {authModalOpen && (
        <div className="fixed inset-0 z-[60] bg-[#16212E]/60 backdrop-blur-sm flex items-center justify-center p-4 text-[#16212E]">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-elevated border border-[#DCECC9] animate-fade-up">
            <div className="px-6 py-4 bg-[#F6FBF0] border-b border-[#E2EFD6] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2E9240]">
                  {brandTitle}
                </p>
                <h2 className="text-lg font-extrabold text-[#16212E]">
                  {authTab === "login" ? "Customer Sign In" : "Create Guest Account"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white text-[#16212E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F2FAE6] border border-[#DCECC9]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError(null);
                  }}
                  className={`py-2 rounded-full text-xs font-extrabold transition ${
                    authTab === "login"
                      ? "bg-[#2E9240] text-white shadow-sm"
                      : "text-[#2C4736] hover:text-[#16212E]"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("register");
                    setAuthError(null);
                  }}
                  className={`py-2 rounded-full text-xs font-extrabold transition ${
                    authTab === "register"
                      ? "bg-[#2E9240] text-white shadow-sm"
                      : "text-[#2C4736] hover:text-[#16212E]"
                  }`}
                >
                  Register
                </button>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                  {authError}
                </div>
              )}

              {authTab === "login" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] mb-1">
                      Mobile Number or Email
                    </label>
                    <input
                      required
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      placeholder="+91 98450 11223 or email"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] mb-1">
                      Password / PIN
                    </label>
                    <input
                      required
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-sm font-extrabold shadow-brand hover:brightness-105 transition"
                  >
                    Sign In &amp; Continue Ordering
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3">
                  <input
                    required
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    placeholder="Full Name *"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                  />
                  <input
                    required
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    placeholder="10-Digit Mobile Number *"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                  />
                  <input
                    type="email"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    placeholder="Email Address"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                  />
                  <input
                    required
                    type="password"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    placeholder="Password (10 or more characters)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                  />
                  <textarea
                    required
                    rows={2}
                    value={regForm.address}
                    onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                    placeholder="Default Delivery Address *"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                  />
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-sm font-extrabold shadow-brand hover:brightness-105 transition"
                  >
                    Create Account &amp; Earn 50 Bonus Pts
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER ACCOUNT & MY ORDERS MODAL */}
      {accountModalOpen && currentStorefrontCustomer && (
        <div className="fixed inset-0 z-50 bg-[#16212E]/60 backdrop-blur-sm flex items-center justify-center p-4 text-[#16212E]">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col shadow-elevated border border-[#DCECC9] animate-fade-up">
            <div className="px-6 py-4 bg-[#F6FBF0] border-b border-[#E2EFD6] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#2E9240] text-white font-extrabold flex items-center justify-center">
                  {currentStorefrontCustomer.name.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#16212E]">
                    {currentStorefrontCustomer.name}
                  </h2>
                  <p className="text-xs text-[#546B5D]">
                    {currentStorefrontCustomer.phone}
                    {currentStorefrontCustomer.email ? ` · ${currentStorefrontCustomer.email}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white text-[#16212E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="grid grid-cols-3 gap-2.5 bg-[#F7FCF4] border border-[#DCECC9] rounded-2xl p-4 text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#546B5D]">Tier</p>
                  <p className="text-sm font-extrabold text-[#B46900] mt-0.5">
                    {signedInCrmProfile?.tier || "Silver"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#546B5D]">Points</p>
                  <p className="text-sm font-extrabold text-[#1E873C] mt-0.5 inline-flex items-center gap-1 justify-center">
                    <Award className="w-3.5 h-3.5" />
                    {signedInCrmProfile?.loyaltyPoints ?? 50}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#546B5D]">Orders</p>
                  <p className="text-sm font-extrabold text-[#16212E] mt-0.5">{myOrders.length}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E6F1E0] p-4 space-y-1">
                <p className="text-[11px] font-extrabold uppercase text-[#2E9240]">
                  Saved Delivery Address
                </p>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {currentStorefrontCustomer.address || "No delivery address saved yet."}
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-extrabold text-[#16212E]">
                  Your Table Reservations ({myReservations.length})
                </h3>
                {myReservations.length === 0 ? (
                  <p className="text-xs text-[#546B5D] bg-gray-50 rounded-2xl p-3.5 text-center">
                    No table reservations yet. Visit the Reservations page to book a dining slot.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {myReservations.map((res) => (
                      <div
                        key={res.id}
                        className="p-3.5 rounded-2xl border border-[#E6F1E0] bg-white space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#16212E]">
                            <Calendar className="w-3.5 h-3.5 text-[#2E9240]" />
                            {res.date} · {res.timeSlot}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[10px] font-extrabold uppercase">
                            {res.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#546B5D]">
                          {res.partySize} Guests · {res.seatingPreference} · Ref {res.id}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-extrabold text-[#16212E]">Your Orders</h3>
                {myOrders.length === 0 ? (
                  <p className="text-xs text-[#546B5D] bg-gray-50 rounded-2xl p-4 text-center">
                    No orders placed yet. Add dishes to your cart to place your first order!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {myOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-2xl border border-[#E6F1E0] bg-white space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#16212E]">
                            <Receipt className="w-3.5 h-3.5 text-[#2E9240]" />
                            {ord.orderNumber}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[10px] font-extrabold uppercase">
                            {ord.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-xs text-[#546B5D]">
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                        </p>
                        <div className="flex items-center justify-between pt-1 text-xs">
                          <span className="font-extrabold text-[#16212E]">₹{ord.total}</span>
                          <Link
                            href={`/track/${ord.id}`}
                            onClick={() => setAccountModalOpen(false)}
                            className="font-extrabold text-[#2E9240] hover:underline"
                          >
                            Track Order →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#E6F1E0] bg-[#FAFDF8] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  logoutStorefrontCustomer();
                  setAccountModalOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold transition"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="px-5 py-2 rounded-full bg-[#2E9240] text-white text-xs font-extrabold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK-ACCESS TABLE BOOKING MODAL */}
      {bookingModalOpen && showReservations && (
        <div className="fixed inset-0 z-50 bg-[#16212E]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-3xl shadow-elevated animate-fade-up">
            <div
              className={`sticky top-0 z-10 px-6 py-4 border-b flex items-center justify-between ${
                isDark
                  ? "bg-[#191719] border-white/10 text-white"
                  : isRoyal
                  ? "bg-[#FAF7F2] border-[#E7DEC8] text-[#1C1917]"
                  : "bg-[#F6FBF0] border-[#E2EFD6] text-[#16212E]"
              }`}
            >
              <div>
                <p className={`text-[10px] font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  {brandTitle} · Live Floor Sync
                </p>
                <h2 className={`text-lg font-extrabold ${headingFontClass}`}>Book a Table</h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingModalOpen(false)}
                aria-label="Close table booking modal"
                className={`p-1.5 rounded-full transition ${
                  isDark ? "hover:bg-white/10 text-white" : "hover:bg-white text-[#16212E]"
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <TableBookingSection
              compact
              brandTitle={brandTitle}
              addressText={addressText}
              outletId={outlet?.id || "bo-1"}
              outletSlug={outlet?.slug || "spice-route"}
              tables={tables}
              heroGradient={theme.heroGradient}
              heroBg={theme.heroBg}
              isDark={isDark}
              isRoyal={isRoyal}
              headingFontClass={headingFontClass}
              cardSurfaceClass={cardSurfaceClass}
              mutedTextClass={mutedTextClass}
              primaryAccentBg={primaryAccentBg}
              accentTextClass={accentTextClass}
              isAuthenticated={!!currentStorefrontCustomer}
              onRequireLogin={(tab = "login") => {
                setAuthError(null);
                setAuthTab(tab);
                setAuthModalOpen(true);
              }}
              initialName={currentStorefrontCustomer?.name}
              initialPhone={currentStorefrontCustomer?.phone}
              initialEmail={currentStorefrontCustomer?.email}
              onCreateReservation={createReservation}
            />
          </div>
        </div>
      )}

      {/* Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm flex justify-end text-[#16212E]">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-6 flex flex-col justify-between shadow-elevated">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-lg font-extrabold text-ink-950">Direct Checkout ({mode})</h3>
                <button type="button" onClick={() => setCartOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-gray-500">Your bag is empty.</p>
                  <Link
                    href={`${basePath}/menu`}
                    onClick={() => setCartOpen(false)}
                    className="inline-block px-5 py-2 rounded-full bg-[#EFF8E2] text-[#1E873C] text-xs font-extrabold"
                  >
                    Browse Menu
                  </Link>
                </div>
              ) : (
                <form id="storefront-checkout" onSubmit={handleCheckout} className="space-y-4">
                  {currentStorefrontCustomer ? (
                    <div className="p-3 rounded-2xl bg-[#ECF9E6] border border-[#CBE6B8] flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#1E873C] truncate">
                        Signed in as <strong>{currentStorefrontCustomer.name}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setAccountModalOpen(true)}
                        className="font-extrabold text-[#16212E] underline shrink-0"
                      >
                        Account
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl bg-[#F6FBF0] border border-[#DCECC9] flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#3B5946]">
                        Have an account? Sign in for saved addresses &amp; points
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab("login");
                          setAuthModalOpen(true);
                        }}
                        className="px-3 py-1 rounded-full bg-[#2E9240] text-white font-extrabold shrink-0"
                      >
                        Login
                      </button>
                    </div>
                  )}

                  <div className="space-y-2">
                    {cart.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 text-sm bg-gray-50 p-3 rounded-xl"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#16212E] truncate">{c.name}</p>
                          <p className="text-xs text-[#546B5D]">₹{c.price} each</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(c.menuItemId, -1)}
                            className="w-6 h-6 rounded-md bg-white border border-gray-200 flex items-center justify-center"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold w-4 text-center">{c.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(c.menuItemId, 1)}
                            className="w-6 h-6 rounded-md bg-[#2E9240] text-white flex items-center justify-center"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-extrabold text-xs w-12 text-right">
                            ₹{c.price * c.quantity}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {hasCoupons && (
                    <div className="space-y-1">
                      <div className="flex gap-2">
                        <input
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          placeholder="Promo code (DIRECT20)"
                          className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs uppercase font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const found = coupons.find(
                              (c) => c.code.toLowerCase() === promoCode.trim().toLowerCase() && c.active
                            );
                            if (found && subtotal >= found.minOrder) {
                              setDiscountPct(found.type === "percent" ? found.value : 15);
                              setPromoMsg(`Applied ${found.code}!`);
                            } else {
                              setDiscountPct(0);
                              setPromoMsg("Invalid or inactive promo code.");
                            }
                          }}
                          className="px-4 py-2 rounded-full bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold"
                        >
                          Apply
                        </button>
                      </div>
                      {promoMsg && <p className="text-[11px] font-bold text-[#1E873C]">{promoMsg}</p>}
                    </div>
                  )}

                  {checkoutError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                      {checkoutError}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full Name *"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                    />
                    <input
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-Digit Mobile Number *"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                    />
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email Address (for receipt & login)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                    />
                    {!currentStorefrontCustomer && (
                      <input
                        type="password"
                        value={createAcctPassword}
                        onChange={(e) => setCreateAcctPassword(e.target.value)}
                        placeholder="Optional: Create Password (10+ chars) to save account"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4EBC2] bg-[#F9FDF4] text-xs"
                      />
                    )}
                    {mode === "delivery" && (
                      <textarea
                        required
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Complete Delivery Address *"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(["UPI", "Card", "Cash"] as PaymentMode[]).map((pm) => (
                      <button
                        type="button"
                        key={pm}
                        onClick={() => setPaymentMode(pm)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          paymentMode === pm
                            ? "border-[#2E9240] bg-[#EFF8E2] text-[#1E873C]"
                            : "border-gray-200"
                        }`}
                      >
                        {pm === "Cash" ? "COD" : pm}
                      </button>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl bg-gray-50 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span>Item Total</span>
                      <span>₹{subtotal}</span>
                    </div>
                    {discountAmt > 0 && (
                      <div className="flex justify-between text-[#1E873C] font-bold">
                        <span>Discount ({applied?.code})</span>
                        <span>-₹{discountAmt}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>GST ({outlet.gstRate ?? 5}%) + Packaging</span>
                      <span>₹{gst + packaging}</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-ink-950 pt-2 border-t border-gray-200">
                      <span>To Pay</span>
                      <span>₹{total}</span>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {cart.length > 0 && (
              <button
                type="submit"
                form="storefront-checkout"
                className="mt-4 w-full py-3.5 rounded-full bg-[#2E9240] hover:bg-[#247634] text-white font-extrabold text-sm shadow-brand transition"
              >
                Pay ₹{total} &amp; Place Direct Order →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
