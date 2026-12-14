"use client";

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
  User,
  LogIn,
  UserPlus,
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
} from "lucide-react";
import { AppTopbar } from "@/components/layout/AppTopbar";
import { TableBookingSection } from "@/components/storefront/TableBookingSection";
import { usePos } from "@/context/PosContext";
import { BRAND_APPEARANCE_BY_SLUG } from "@/data/tenantMenus";
import { BRAND_THEMES } from "@/lib/brandThemes";
import { hasModuleAccess, isTemplateAllowedForOutlet } from "@/lib/planFeatures";
import {
  BrandOutlet,
  BrandTheme,
  OrderItem,
  PaymentMode,
  WebsiteTemplateId,
} from "@/types/pos";

interface StorefrontViewProps {
  outlet?: BrandOutlet;
  requestedSlug?: string;
}

export function StorefrontView({ outlet, requestedSlug }: StorefrontViewProps) {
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

  const [mode, setMode] = useState<"delivery" | "takeaway">("delivery");
  const [selectedCat, setSelectedCat] = useState("all");
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<OrderItem[]>([]);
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
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  // Quick-Access Table Booking Modal State
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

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

  if (requestedSlug && !outlet) {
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
              <Link
                href="/super-admin"
                className="px-5 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-ink-900 text-xs font-extrabold transition"
              >
                Manage Plan
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Plan-Based Feature Entitlements
  const hasCrm = outlet ? hasModuleAccess(outlet, "crm") : true;
  const hasCoupons = outlet ? hasModuleAccess(outlet, "coupons") : true;
  const hasCustomDomain = outlet ? hasModuleAccess(outlet, "custom_domain") : true;

  // Resolve Theme, Template & Website Studio Config (strictly enforcing Enterprise templates)
  const appearance = outlet?.slug ? BRAND_APPEARANCE_BY_SLUG[outlet.slug] : undefined;
  const themeKey: BrandTheme = outlet?.theme || appearance?.theme || "crimson";
  const theme = BRAND_THEMES[themeKey];

  const cfg = outlet?.websiteConfig;
  const rawTemplate: WebsiteTemplateId = cfg?.template || "street-bistro";
  const template: WebsiteTemplateId =
    outlet && !isTemplateAllowedForOutlet(outlet, rawTemplate) ? "street-bistro" : rawTemplate;
  const isDark = template === "midnight-lounge";
  const isRoyal = template === "royal-dine";
  const isMinimal = template === "minimal-cafe";
  const isExpress = template === "cloud-express";

  const brandTitle = outlet ? outlet.brandName : "Spice Route Kitchen";
  const branchLocation = outlet ? `${outlet.outletName}, ${outlet.city}` : "Koramangala 4th Block, Bengaluru";
  const tagline = outlet?.tagline || appearance?.tagline || "Freshly prepared dishes delivered direct to your door";
  const defaultHeroImage =
    outlet?.heroImage ||
    appearance?.heroImage ||
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1200&q=80";

  const logoUrl = cfg?.logoUrl;
  const desktopBanner = cfg?.desktopBannerUrl || defaultHeroImage;
  const mobileBanner = cfg?.mobileBannerUrl || desktopBanner;

  const heroBadgeText = cfg?.heroBadge || "Order Direct & Save 20% — Code DIRECT20";
  const heroHeadlineText = cfg?.heroHeadline || brandTitle;
  const heroSubtitleText = cfg?.heroSubtitle || tagline;
  const aboutTitleText = cfg?.aboutTitle || `Crafted Fresh Every Day at ${brandTitle}`;
  const aboutStoryText =
    cfg?.aboutStory ||
    `Located at ${branchLocation}, ${brandTitle} blends time-honored recipes with seasonal ingredients sourced fresh each morning. Whether you dine in with family or order direct from our website, every plate is cooked to order in our kitchen.`;
  const weekdayHours = cfg?.openingHoursWeekday || "Monday – Friday: 11:30 AM – 11:00 PM";
  const weekendHours = cfg?.openingHoursWeekend || "Saturday – Sunday: 11:00 AM – 11:30 PM";
  const contactPhoneText = cfg?.contactPhone || "+91 80 4123 8900";
  const contactEmailText = cfg?.contactEmail || `hello@${outlet?.slug || "spiceroute"}.in`;
  const addressText = cfg?.addressLine || branchLocation;
  const whatsappNumber = cfg?.whatsappNumber;

  const showGallery = cfg?.showGallery ?? true;
  const showReservations = cfg?.showReservations ?? true;
  const showReviews = cfg?.showReviews ?? true;

  const customDomain = hasCustomDomain ? outlet?.customDomain : undefined;

  const outletMenu = getMenuItemsForOutlet(outlet?.id || "bo-1");
  const availableCategories = categories.filter((c) =>
    outletMenu.some((m) => m.categoryId === c.id && m.available)
  );

  const trackedOrder = trackingOrderId ? orders.find((o) => o.id === trackingOrderId) : undefined;

  const filtered = outletMenu.filter((m) => {
    if (!m.available) return false;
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
  const discountAmt = Math.round((subtotal * discountPct) / 100);
  const taxable = Math.max(0, subtotal - discountAmt);
  const gst = Math.round(taxable * 0.05);
  const packaging = mode === "delivery" ? 20 : 10;
  const total = taxable + gst + packaging;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = loginStorefrontCustomer(loginId, loginPassword);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAuthModalOpen(false);
    setLoginId("");
    setLoginPassword("");
  };

  const handleQuickDemoLogin = () => {
    setAuthError(null);
    const res = loginStorefrontCustomer("+91 98450 11223", "demo123");
    if (res.ok) {
      setAuthModalOpen(false);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = registerStorefrontCustomer({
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


  const handleCheckout = (e: React.FormEvent) => {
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

    if (!currentStorefrontCustomer && createAcctPassword.trim().length >= 4) {
      registerStorefrontCustomer({
        name: cleanName,
        phone: cleanPhone,
        email: customerEmail.trim(),
        password: createAcctPassword.trim(),
        address: address.trim(),
        outletId: outlet?.id,
        outletSlug: outlet?.slug,
      });
    } else if (currentStorefrontCustomer && address.trim() && address.trim() !== currentStorefrontCustomer.address) {
      updateStorefrontAddress(address.trim());
    }

    const ord = createOrder({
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
      discountLabel: discountPct > 0 ? `${promoCode} (${discountPct}%)` : undefined,
      packagingCharge: packaging,
      paymentMode,
      paymentStatus: paymentMode === "Cash" ? "pending" : "paid",
    });
    setTrackingOrderId(ord.id);
    setCart([]);
    setCartOpen(false);
    setCreateAcctPassword("");
  };

  // Template-driven surface tokens
  const pageBgClass = isDark
    ? "bg-[#0B0F17] text-slate-100"
    : isRoyal
    ? "bg-[#FAF7F2] text-[#1C1917]"
    : isMinimal
    ? "bg-[#F8F7F4] text-[#1F2937]"
    : isExpress
    ? "bg-[#F5F7FA] text-[#16212E]"
    : "bg-[#F8FCF5] text-[#16212E]";

  const cardSurfaceClass = isDark
    ? "bg-[#151E2E] border-white/10 text-slate-100"
    : isRoyal
    ? "bg-white border-[#E7DEC8] text-[#1C1917]"
    : isMinimal
    ? "bg-white border-[#E5E3DC] text-[#1F2937]"
    : "bg-white border-[#E6F1E0] text-[#16212E]";

  const mutedTextClass = isDark ? "text-slate-400" : isRoyal ? "text-[#6B5E4C]" : "text-[#546B5D]";
  const headingFontClass = isRoyal ? "font-serif" : "";
  const primaryAccentBg = isDark
    ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
    : isRoyal
    ? "bg-[#8C6239] hover:bg-[#734E2B] text-white"
    : isMinimal
    ? "bg-[#1F2937] hover:bg-black text-white"
    : "bg-[#2E9240] hover:bg-[#247634] text-white";

  const accentTextClass = isDark
    ? "text-amber-400"
    : isRoyal
    ? "text-[#8C6239]"
    : isMinimal
    ? "text-[#1F2937]"
    : "text-[#2E9240]";

  const renderModeToggle = (darkVariant = true) => (
    <div
      className={`inline-flex p-1 rounded-xl border ${
        darkVariant ? "bg-white/10 border-white/15" : "bg-[#EFECE4] border-[#DFDBD0]"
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
            : "text-[#4B5563] hover:text-black"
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
            : "text-[#4B5563] hover:text-black"
        }`}
      >
        <Store className="w-3.5 h-3.5" /> Self Pickup
      </button>
    </div>
  );

  return (
    <div className={`min-h-screen flex flex-col pb-20 md:pb-0 ${pageBgClass}`}>
      <AppTopbar
        title={brandTitle}
        subtitle={outlet?.outletType || "Direct Ordering"}
        badge={customDomain ? customDomain : "DIRECT D2C"}
        logoUrl={logoUrl}
        dark={isDark}
        rightSlot={
          <div className="flex items-center gap-2">
            {showReservations && (
              <button
                type="button"
                onClick={() => setBookingModalOpen(true)}
                className={`hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-extrabold transition ${
                  isDark
                    ? "bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/30 text-amber-300"
                    : isRoyal
                    ? "bg-[#EFE6D5] hover:bg-[#E4D5BA] border-[#DECAA6] text-[#6E4B27]"
                    : "bg-[#ECF9E6] hover:bg-[#DCF2D1] border-[#CBE6B8] text-[#1E873C]"
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Book Table</span>
              </button>
            )}

            {currentStorefrontCustomer ? (
              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-extrabold transition ${
                  isDark
                    ? "bg-white/10 hover:bg-white/15 border-white/15 text-amber-300"
                    : "bg-[#ECF9E6] hover:bg-[#DCF2D1] border-[#CBE6B8] text-[#1E873C]"
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[90px] sm:max-w-[140px] truncate">
                  {currentStorefrontCustomer.name.split(" ")[0]}
                </span>
                {hasCrm && (
                  <span
                    className={`hidden sm:inline px-1.5 py-0.5 rounded-full text-[10px] ${
                      isDark ? "bg-amber-400/20 text-amber-200" : "bg-white text-[#16212E]"
                    }`}
                  >
                    {signedInCrmProfile?.loyaltyPoints ?? 50} pts
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthTab("login");
                  setAuthModalOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-extrabold transition shadow-xs ${
                  isDark
                    ? "bg-white/10 hover:bg-white/20 border-white/15 text-white"
                    : "bg-white hover:bg-[#F5FBE9] border-[#CFE4BE] text-[#16212E]"
                }`}
              >
                <LogIn className={`w-3.5 h-3.5 ${isDark ? "text-amber-400" : "text-[#2E9240]"}`} />
                <span>Login</span>
                <span className={`hidden sm:inline ${isDark ? "text-slate-300" : "text-[#546B5D]"}`}>
                  / Register
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping cart"
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs font-extrabold shadow-brand transition ${primaryAccentBg}`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Cart ({cartItemCount})</span>
              {cartItemCount > 0 && (
                <span className="hidden sm:inline pl-1 border-l border-current/30">₹{subtotal}</span>
              )}
            </button>
          </div>
        }
      />

      {/* Restaurant Website Section Navigation */}
      <nav
        className={`sticky top-14 z-30 backdrop-blur border-b ${
          isDark
            ? "bg-[#0F1520]/95 border-white/10 text-slate-200"
            : isRoyal
            ? "bg-[#FAF7F2]/95 border-[#E7DEC8] text-[#3F3426]"
            : "bg-white/95 border-[#E4F0DF] text-[#2C4736]"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-11 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-5 text-xs font-extrabold whitespace-nowrap">
            <a href="#home" className="hover:opacity-75 transition">Home</a>
            <a href="#menu" className="hover:opacity-75 transition">Order Online</a>
            <a href="#about" className="hover:opacity-75 transition">About Us</a>
            {showReservations && (
              <a href="#reserve" className="hover:opacity-75 transition">Reserve Table</a>
            )}
            {showReviews && (
              <a href="#reviews" className="hover:opacity-75 transition">Reviews</a>
            )}
            <a href="#contact" className="hover:opacity-75 transition">Contact &amp; Hours</a>
          </div>
          {showReservations && (
            <button
              type="button"
              onClick={() => setBookingModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap transition ${
                isDark
                  ? "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/25"
                  : isRoyal
                  ? "bg-[#EFE6D5] hover:bg-[#E5D7BE] text-[#6E4B27]"
                  : "bg-[#ECF9E6] hover:bg-[#DCF2D1] text-[#1E873C]"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Quick Book Table
            </button>
          )}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* 5 DISTINCT STRUCTURAL WEBSITE HERO TEMPLATES (Desktop + Mobile)   */}
      {/* ================================================================= */}

      {/* TEMPLATE 1: ROYAL FINE DINE (Full-Bleed Dark Editorial Serif Hero) */}
      {isRoyal && (
        <section id="home" className="relative overflow-hidden bg-[#16120E] text-white">
          <img
            src={desktopBanner}
            alt={`${brandTitle} Desktop Hero`}
            className="hidden md:block absolute inset-0 w-full h-full object-cover opacity-45"
          />
          <img
            src={mobileBanner}
            alt={`${brandTitle} Mobile Hero`}
            className="block md:hidden absolute inset-0 w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-[#16120E]" />
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center space-y-5">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#D4AF37]/50 bg-black/40 text-[#F4D98C] text-[11px] font-extrabold uppercase tracking-[0.18em]">
              <Sparkles className="w-3.5 h-3.5" /> {heroBadgeText}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight">
              {heroHeadlineText}
            </h1>
            <div className="w-16 h-0.5 bg-[#D4AF37] mx-auto" />
            <p className="text-sm sm:text-base text-[#E7DEC8] max-w-2xl mx-auto leading-relaxed">
              {heroSubtitleText}
            </p>
            <p className="text-xs text-[#C9BDA6] flex items-center justify-center gap-2">
              <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>{addressText}</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {renderModeToggle(true)}
              {showReservations && (
                <a
                  href="#reserve"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#C39B25] text-[#1A140A] text-xs font-extrabold transition shadow-md"
                >
                  <Calendar className="w-3.5 h-3.5" /> Reserve a Table
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TEMPLATE 2: MINIMAL ARTISAN CAFE (Light Centered Typography + Wide Rounded Banner) */}
      {isMinimal && (
        <section id="home" className="bg-[#F8F7F4] border-b border-[#E5E3DC]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#DEDBD2] text-[#374151] text-[11px] font-extrabold uppercase tracking-wider">
                <Tag className="w-3 h-3" /> {heroBadgeText}
              </span>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#111827]">
                {heroHeadlineText}
              </h1>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">{heroSubtitleText}</p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {renderModeToggle(false)}
                {showReservations && (
                  <a
                    href="#reserve"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#D4D0C5] hover:border-black text-[#111827] text-xs font-extrabold transition"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Book a Table
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-3xl overflow-hidden border border-[#E5E3DC] shadow-soft bg-white">
              <img
                src={desktopBanner}
                alt={`${brandTitle} Desktop Banner`}
                className="hidden md:block w-full h-72 lg:h-80 object-cover"
              />
              <img
                src={mobileBanner}
                alt={`${brandTitle} Mobile Banner`}
                className="block md:hidden w-full h-64 object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* TEMPLATE 3: CLOUD EXPRESS (Compact App-First Banner Putting Menu Immediately Above the Fold) */}
      {isExpress && (
        <section
          id="home"
          style={{ background: theme.heroGradient }}
          className="text-white border-b border-black/10"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={desktopBanner}
                alt={brandTitle}
                className="hidden md:block w-24 h-20 rounded-2xl object-cover border border-white/20 shrink-0 shadow-md"
              />
              <img
                src={mobileBanner}
                alt={brandTitle}
                className="block md:hidden w-16 h-16 rounded-2xl object-cover border border-white/20 shrink-0 shadow-md"
              />
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold uppercase tracking-wider">
                  <Tag className="w-3 h-3" /> {heroBadgeText}
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold truncate">{heroHeadlineText}</h1>
                <p className="text-xs text-white/85 line-clamp-1">{heroSubtitleText}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {renderModeToggle(true)}
            </div>
          </div>
        </section>
      )}

      {/* TEMPLATE 4: MIDNIGHT LOUNGE (Full Dark Mode Glass Hero) */}
      {isDark && (
        <section
          id="home"
          className="relative overflow-hidden bg-gradient-to-br from-[#0B0F17] via-[#131C2E] to-[#1A1424] text-white border-b border-white/10"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold">
                <Sparkles className="w-3.5 h-3.5" /> {heroBadgeText}
              </span>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                {heroHeadlineText}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                {heroSubtitleText}
              </p>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{addressText} · Open Late</span>
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {renderModeToggle(true)}
                {showReservations && (
                  <a
                    href="#reserve"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-extrabold transition"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-400" /> VIP Table Booking
                  </a>
                )}
              </div>
            </div>
            <div className="md:col-span-6">
              <div className="p-2 rounded-3xl bg-white/5 border border-white/10 shadow-elevated">
                <img
                  src={desktopBanner}
                  alt={`${brandTitle} Lounge Desktop`}
                  className="hidden md:block w-full h-64 object-cover rounded-2xl"
                />
                <img
                  src={mobileBanner}
                  alt={`${brandTitle} Lounge Mobile`}
                  className="block md:hidden w-full h-64 object-cover rounded-2xl"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TEMPLATE 5 (DEFAULT): STREET BISTRO (Vibrant Split Hero with Desktop & Mobile Banners) */}
      {!isRoyal && !isMinimal && !isExpress && !isDark && (
        <section
          id="home"
          style={{ background: theme.heroGradient }}
          className={`${theme.heroBg} text-white relative overflow-hidden`}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${theme.badgeBg}`}
              >
                <Tag className="w-3.5 h-3.5" /> {heroBadgeText}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heroHeadlineText}</h1>
              <p className="text-sm sm:text-base text-gray-200 max-w-xl">{heroSubtitleText}</p>
              <p className="text-xs sm:text-sm text-gray-300 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-white/80 shrink-0" />
                <span>{addressText} · 28 mins avg delivery</span>
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {renderModeToggle(true)}
                {showReservations && (
                  <a
                    href="#reserve"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#16212E] hover:bg-gray-100 text-xs font-extrabold transition shadow-sm"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#2E9240]" />
                    <span>Book a Table</span>
                  </a>
                )}
                {hasCrm && !currentStorefrontCustomer && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthTab("register");
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-extrabold text-white transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Join Loyalty</span>
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-5">
              <img
                src={desktopBanner}
                alt={`${brandTitle} Desktop Hero`}
                className="hidden md:block w-full h-60 object-cover rounded-2xl border border-white/15 shadow-elevated"
              />
              <img
                src={mobileBanner}
                alt={`${brandTitle} Mobile Hero`}
                className="block md:hidden w-full h-64 object-cover rounded-2xl border border-white/15 shadow-elevated"
              />
            </div>
          </div>
        </section>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Live Order Tracking Card */}
        {trackedOrder && (
          <div
            className={`rounded-3xl p-6 border-2 shadow-elevated space-y-4 ${
              isDark
                ? "bg-[#151E2E] border-amber-400/40 text-white"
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
                    isDark ? "bg-amber-400/20 text-amber-300" : "bg-[#ECF9E6] text-[#1E873C]"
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
                          ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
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
        )}

        {/* Online Ordering Menu Section */}
        <section id="menu" className="scroll-mt-28 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className={`text-[11px] font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                Zero-Commission Direct Ordering
              </span>
              <h2 className={`text-2xl sm:text-3xl font-extrabold ${headingFontClass}`}>
                Order Online from {brandTitle}
              </h2>
            </div>
            <span className={`text-xs font-bold ${mutedTextClass}`}>
              Orders go straight to our Kitchen KDS · Live tracking included
            </span>
          </div>

          {/* Filter & Search Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${brandTitle} menu...`}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-full border text-xs sm:text-sm font-medium focus:outline-none ${
                    isDark
                      ? "bg-[#151E2E] border-white/15 text-white placeholder:text-slate-400 focus:border-amber-400"
                      : "bg-white border-[#DCEAD5] text-[#16212E] focus:border-[#2E9240]"
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                className={`px-4 py-2.5 rounded-full text-xs font-extrabold border self-start sm:self-auto transition ${
                  vegOnly
                    ? isDark
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                      : "bg-[#ECF9E6] border-[#2E9240] text-[#1E873C]"
                    : isDark
                    ? "bg-[#151E2E] border-white/15 text-slate-300"
                    : "bg-white border-[#DCEAD5] text-[#475569]"
                }`}
              >
                ● Pure Veg Only
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCat("all")}
                className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                  selectedCat === "all"
                    ? primaryAccentBg + " shadow-brand"
                    : isDark
                    ? "bg-[#151E2E] border border-white/10 text-slate-300"
                    : "bg-white border border-[#DCEAD5] text-[#2C4736]"
                }`}
              >
                All Dishes ({outletMenu.filter((m) => m.available).length})
              </button>
              {availableCategories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                    selectedCat === c.id
                      ? primaryAccentBg + " shadow-brand"
                      : isDark
                      ? "bg-[#151E2E] border border-white/10 text-slate-300"
                      : "bg-white border border-[#DCEAD5] text-[#2C4736]"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* TEMPLATE-SPECIFIC MENU GRID */}
          {isMinimal ? (
            /* MINIMAL CAFE: 2-Column Horizontal Editorial Rows */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => {
                const inCart = cart.find((c) => c.menuItemId === item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#E5E3DC] p-4 flex items-center justify-between gap-4 hover:border-[#1F2937]/40 transition"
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
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                            ★ Popular
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-[#111827] truncate">{item.name}</h3>
                      <p className="text-xs text-[#6B7280] line-clamp-2">{item.description}</p>
                      <div className="pt-1 flex items-center gap-3">
                        <span className="text-base font-black text-[#111827]">
                          ₹{item.channelPrices.takeaway}
                        </span>
                        {inCart ? (
                          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F2937] text-white">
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
                            className="px-3.5 py-1.5 rounded-full border border-[#1F2937] text-[#1F2937] hover:bg-[#1F2937] hover:text-white text-xs font-extrabold transition"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shrink-0 border border-[#ECEAE2]"
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            /* ROYAL DINE (2-col serif), EXPRESS (dense 3-col), MIDNIGHT (dark glass), STREET BISTRO (3-col vibrant) */
            <div
              className={`grid gap-5 ${
                isRoyal
                  ? "grid-cols-1 md:grid-cols-2"
                  : isExpress
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                  : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {filtered.map((item) => {
                const inCart = cart.find((c) => c.menuItemId === item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl border shadow-soft overflow-hidden flex flex-col justify-between hover:shadow-elevated transition ${cardSurfaceClass}`}
                  >
                    <div>
                      <div className={`relative ${isExpress ? "h-36" : isRoyal ? "h-52" : "h-44"}`}>
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        {item.bestseller && (
                          <span
                            className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                              isDark
                                ? "bg-amber-500 text-slate-950"
                                : isRoyal
                                ? "bg-[#1C1917]/90 text-[#F4D98C]"
                                : "bg-[#1A3A2A]/90 text-[#FDE047]"
                            }`}
                          >
                            ★ Bestseller
                          </span>
                        )}
                      </div>
                      <div className={isExpress ? "p-3.5" : "p-4"}>
                        <span
                          className={`text-[10px] font-extrabold uppercase ${
                            item.vegType === "veg"
                              ? isDark
                                ? "text-emerald-400"
                                : "text-[#1E873C]"
                              : isDark
                              ? "text-amber-400"
                              : "text-amber-700"
                          }`}
                        >
                          ● {item.vegType}
                        </span>
                        <h3 className={`text-base font-extrabold mt-0.5 ${headingFontClass}`}>
                          {item.name}
                        </h3>
                        <p className={`text-xs mt-1 line-clamp-2 ${mutedTextClass}`}>
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className={`${isExpress ? "px-3.5 pb-3.5" : "px-4 pb-4"} flex items-center justify-between`}>
                      <span
                        className={`text-lg font-extrabold ${
                          isDark ? "text-amber-400" : isRoyal ? "text-[#6E4B27]" : ""
                        }`}
                      >
                        ₹{item.channelPrices.takeaway}
                      </span>
                      {inCart ? (
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full shadow-sm ${primaryAccentBg}`}>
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
                              ? "bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-400/30"
                              : isRoyal
                              ? "bg-[#F4ECDD] hover:bg-[#8C6239] text-[#6E4B27] hover:text-white"
                              : "bg-[#EFF8E2] hover:bg-[#2E9240] text-[#1E873C] hover:text-white"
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
          )}
        </section>

        {/* About Us & Optional Signature Dish Gallery */}
        <section
          id="about"
          className={`scroll-mt-28 rounded-3xl border shadow-soft p-6 sm:p-8 space-y-6 ${cardSurfaceClass}`}
        >
          <div className={`grid grid-cols-1 ${showGallery ? "lg:grid-cols-12" : ""} gap-8 items-center`}>
            <div className={`${showGallery ? "lg:col-span-6" : ""} space-y-4`}>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                  isDark
                    ? "bg-amber-500/15 text-amber-300"
                    : isRoyal
                    ? "bg-[#F4ECDD] text-[#6E4B27]"
                    : "bg-[#ECF9E6] text-[#1E873C]"
                }`}
              >
                <UtensilsCrossed className="w-3.5 h-3.5" /> Our Story &amp; Kitchen
              </span>
              <h2 className={`text-2xl sm:text-3xl font-extrabold ${headingFontClass}`}>
                {aboutTitleText}
              </h2>
              <p className={`text-sm leading-relaxed ${mutedTextClass}`}>{aboutStoryText}</p>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div
                  className={`p-3.5 rounded-2xl border ${
                    isDark ? "bg-white/5 border-white/10" : "bg-[#F7FCF4] border-[#E4F0DF]"
                  }`}
                >
                  <p className={`text-lg font-extrabold ${accentTextClass}`}>4.9★</p>
                  <p className={`text-[11px] font-bold ${mutedTextClass}`}>Guest Rating</p>
                </div>
                <div
                  className={`p-3.5 rounded-2xl border ${
                    isDark ? "bg-white/5 border-white/10" : "bg-[#F7FCF4] border-[#E4F0DF]"
                  }`}
                >
                  <p className="text-lg font-extrabold">100%</p>
                  <p className={`text-[11px] font-bold ${mutedTextClass}`}>Freshly Made</p>
                </div>
                <div
                  className={`p-3.5 rounded-2xl border ${
                    isDark ? "bg-white/5 border-white/10" : "bg-[#F7FCF4] border-[#E4F0DF]"
                  }`}
                >
                  <p className="text-lg font-extrabold text-amber-500">20%</p>
                  <p className={`text-[11px] font-bold ${mutedTextClass}`}>Direct Savings</p>
                </div>
              </div>
            </div>

            {showGallery && (
              <div className="lg:col-span-6 grid grid-cols-2 gap-3">
                {outletMenu.slice(0, 4).map((dish) => (
                  <div key={dish.id} className="relative h-36 sm:h-40 rounded-2xl overflow-hidden group">
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3">
                      <p className="text-xs font-extrabold text-white truncate">{dish.name}</p>
                      <p className="text-[10px] font-bold text-[#FDE047]">₹{dish.channelPrices.takeaway}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Interactive Table Reservation Section */}
        {showReservations && (
          <section id="reserve" className="scroll-mt-28">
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
          </section>
        )}

        {/* Guest Reviews */}
        {showReviews && (
          <section id="reviews" className="scroll-mt-28 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                  Verified Diners
                </span>
                <h2 className={`text-2xl font-extrabold ${headingFontClass}`}>
                  What Guests Love About {brandTitle}
                </h2>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-extrabold ${
                  isDark
                    ? "bg-amber-500/15 border-amber-400/30 text-amber-300"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> 4.9 / 5 from 340+ Direct Orders
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  name: "Priya Ramanathan",
                  tag: "Direct Delivery",
                  quote: `Ordering straight from ${brandTitle}'s website saved us nearly 20% compared to delivery apps, and the food arrived piping hot in 25 minutes.`,
                },
                {
                  name: "Arjun Deshmukh",
                  tag: "Family Dinner",
                  quote: `Booked a table online for 6 on Saturday evening — our table in the AC Lounge was ready when we walked in. Consistently great flavors!`,
                },
                {
                  name: "Sneha Kulkarni",
                  tag: "Loyalty Member",
                  quote: `Love earning loyalty points every time we order ${outletMenu[0]?.name || "our favorites"}. The live kitchen status tracker is super handy.`,
                },
              ].map((rev) => (
                <div
                  key={rev.name}
                  className={`rounded-3xl border p-5 shadow-soft flex flex-col justify-between gap-3 ${cardSurfaceClass}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {[0, 1, 2, 3, 4].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${mutedTextClass}`}>
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                  <div
                    className={`pt-2 border-t flex items-center justify-between text-xs ${
                      isDark ? "border-white/10" : "border-[#F0F7EC]"
                    }`}
                  >
                    <span className="font-extrabold">{rev.name}</span>
                    <span className={`text-[10px] font-bold ${accentTextClass}`}>{rev.tag}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Contact, Location & Opening Hours */}
        <section
          id="contact"
          className={`scroll-mt-28 rounded-3xl border shadow-soft p-6 sm:p-8 ${cardSurfaceClass}`}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                <MapPin className="w-4 h-4" /> Visit Us
              </div>
              <h3 className={`text-base font-extrabold ${headingFontClass}`}>{brandTitle}</h3>
              <p className={`text-xs leading-relaxed ${mutedTextClass}`}>{addressText}</p>
              {customDomain && (
                <p className={`text-[11px] font-mono font-bold ${accentTextClass}`}>{customDomain}</p>
              )}
            </div>
            <div className="space-y-2">
              <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                <Clock className="w-4 h-4" /> Opening Hours
              </div>
              <p className="text-xs font-bold">{weekdayHours}</p>
              <p className="text-xs font-bold">{weekendHours}</p>
              <p className={`text-[11px] ${mutedTextClass}`}>Dine-in, Takeaway &amp; Direct Home Delivery</p>
            </div>
            <div className="space-y-2">
              <div className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${accentTextClass}`}>
                <Phone className="w-4 h-4" /> Direct Contact
              </div>
              <p className="text-xs font-bold">{contactPhoneText}</p>
              <p className={`text-xs inline-flex items-center gap-1.5 ${mutedTextClass}`}>
                <Mail className={`w-3.5 h-3.5 ${accentTextClass}`} />
                <span>{contactEmailText}</span>
              </p>
              {whatsappNumber && (
                <div className="pt-1">
                  <a
                    href={`https://wa.me/${whatsappNumber.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5B] text-white text-[11px] font-extrabold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Us
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Branded Restaurant Footer */}
      <footer
        className={`mt-10 border-t ${
          isDark
            ? "border-white/10 bg-[#0F1520] text-slate-400"
            : isRoyal
            ? "border-[#E7DEC8] bg-[#F4EFE4] text-[#6B5E4C]"
            : "border-[#E4F0DF] bg-white text-[#546B5D]"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className={`font-extrabold ${isDark ? "text-white" : "text-[#16212E]"}`}>
            © {new Date().getFullYear()} {brandTitle} · {addressText}
          </div>
          <div className="flex flex-wrap items-center gap-4 font-bold">
            <a href="#menu" className="hover:opacity-75">Order Online</a>
            {showReservations && <a href="#reserve" className="hover:opacity-75">Reserve Table</a>}
            <a href="#about" className="hover:opacity-75">About Us</a>
            <a href="#contact" className="hover:opacity-75">Contact</a>
          </div>
        </div>
      </footer>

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
                      placeholder="Enter password (demo: demo123)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7E8C7] text-sm focus:outline-none focus:border-[#2E9240]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#2E9240] to-[#43B856] text-white text-sm font-extrabold shadow-brand hover:brightness-105 transition"
                  >
                    Sign In &amp; Continue Ordering
                  </button>

                  <div className="pt-2 border-t border-[#EFF6EA] text-center space-y-2">
                    <p className="text-[11px] text-[#546B5D]">
                      Want to test quickly without typing?
                    </p>
                    <button
                      type="button"
                      onClick={handleQuickDemoLogin}
                      className="w-full py-2.5 rounded-full bg-[#EFF8E2] hover:bg-[#E1F3CB] text-[#1E873C] text-xs font-extrabold transition"
                    >
                      1-Click Demo Login (Ananya Sharma)
                    </button>
                  </div>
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
                    placeholder="Create Password / 4-digit PIN *"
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
                    No table reservations yet. Use Book Table to reserve a dining slot.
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
                  ? "bg-[#0F172A] border-white/10 text-white"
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
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="px-5 py-2 rounded-full bg-[#EFF8E2] text-[#1E873C] text-xs font-extrabold"
                  >
                    Browse Menu
                  </button>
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
                            if (found) {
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
                        placeholder="Optional: Create Password (4+ chars) to save account"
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
                        <span>Direct Promo ({discountPct}%)</span>
                        <span>-₹{discountAmt}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>GST (5%) + Packaging</span>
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
