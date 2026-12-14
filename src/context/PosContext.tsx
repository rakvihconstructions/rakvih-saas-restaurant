"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  AuditLog,
  BrandOutlet,
  BrandTheme,
  Coupon,
  CustomerRecord,
  DemoLead,
  DiningTable,
  InventoryItem,
  MenuCategory,
  MenuItem,
  Order,
  OrderChannel,
  OrderItem,
  OrderType,
  OwnerAlert,
  PaymentMode,
  StaffMember,
  StorefrontAccount,
  SupportTicket,
  TableReservation,
  WastageLog,
  WebsiteConfig,
} from "@/types/pos";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BRAND_OUTLETS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_DEMO_LEADS,
  INITIAL_INVENTORY,
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  INITIAL_OWNER_ALERTS,
  INITIAL_STAFF,
  INITIAL_TABLES,
  INITIAL_TICKETS,
  INITIAL_WASTAGE,
} from "@/data/seedData";
import { BRAND_APPEARANCE_BY_SLUG, EXTRA_TENANT_MENU_ITEMS } from "@/data/tenantMenus";
import { supabaseQueries } from "@/lib/supabase/queries";

function syncDb(promise: Promise<unknown>) {
  promise.catch((err) => {
    console.warn("[Supabase sync]", err);
  });
}

const STORAGE_KEY = "dinepulse_pos_state_v2";
const ACTIVE_BRAND_KEY = "dinepulse_active_brand_v1";
const STOREFRONT_CUSTOMER_KEY = "dinepulse_storefront_customer_v1";

interface CreateOrderPayload {
  type: OrderType;
  channel: OrderChannel;
  outletId?: string;
  outletSlug?: string;
  tableId?: string;
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  deliveryAddress?: string;
  items: OrderItem[];
  discountAmount?: number;
  discountLabel?: string;
  packagingCharge?: number;
  paymentMode?: PaymentMode;
  paymentStatus?: "paid" | "pending";
  riderOtp?: string;
}

interface PosContextType {
  hydrated: boolean;
  selectedOutletId: string;
  setSelectedOutletId: (id: string) => void;
  activeBrandId: string;
  setActiveBrandId: (id: string) => void;
  currentBrandOutlet: BrandOutlet | undefined;
  getMenuItemsForOutlet: (outletId: string) => MenuItem[];
  offlineMode: boolean;
  toggleOfflineMode: () => void;
  syncOfflineOrders: () => number;

  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  orders: Order[];
  inventory: InventoryItem[];
  wastage: WastageLog[];
  staff: StaffMember[];
  customers: CustomerRecord[];
  coupons: Coupon[];
  brandOutlets: BrandOutlet[];
  demoLeads: DemoLead[];
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
  ownerAlerts: OwnerAlert[];
  storefrontAccounts: StorefrontAccount[];
  currentStorefrontCustomer: StorefrontAccount | null;
  reservations: TableReservation[];

  // Storefront Customer Auth & Reservations
  registerStorefrontCustomer: (payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
    address: string;
    outletSlug?: string;
    outletId?: string;
  }) => { ok: true; account: StorefrontAccount } | { ok: false; error: string };
  loginStorefrontCustomer: (
    identifier: string,
    password: string
  ) => { ok: true; account: StorefrontAccount } | { ok: false; error: string };
  logoutStorefrontCustomer: () => void;
  updateStorefrontAddress: (address: string) => void;
  createReservation: (
    payload: Omit<TableReservation, "id" | "status" | "createdAt">
  ) => TableReservation;
  updateReservationStatus: (
    reservationId: string,
    status: TableReservation["status"]
  ) => void;

  // Operations
  createOrder: (payload: CreateOrderPayload) => Order;
  appendItemsToOrder: (orderId: string, newItems: OrderItem[]) => void;
  settleOrder: (orderId: string, paymentMode: PaymentMode, discountAmount?: number, discountLabel?: string) => void;
  cancelOrder: (orderId: string, reason?: string) => void;
  updateKotStatus: (orderId: string, kotStatus: Order["kotStatus"]) => void;
  recallKot: (orderId: string) => void;
  toggleOrderItemPrepared: (orderId: string, orderItemId: string) => void;
  verifyRiderOtp: (orderId: string, otp: string) => boolean;
  requestTableBill: (tableId: string) => void;
  callWaiter: (tableId: string) => void;
  clearWaiterCall: (tableId: string) => void;
  mergeTables: (sourceTableId: string, targetTableId: string) => boolean;
  simulateAggregatorOrder: (platform: "Swiggy" | "Zomato") => Order;
  upsertCustomer: (data: {
    name: string;
    phone: string;
    email?: string;
    orderTotal?: number;
    outletId?: string;
    outletSlug?: string;
    source?: "POS" | "QR" | "Storefront";
  }) => CustomerRecord;

  // Owner Back Office
  toggleMenuItemAvailability: (itemId: string) => void;
  addMenuItem: (item: Omit<MenuItem, "id">) => void;
  updateMenuItemPrice: (itemId: string, price: number) => void;
  addTable: (table: Omit<DiningTable, "id" | "status">) => void;
  adjustInventory: (itemId: string, delta: number) => void;
  addWastage: (entry: Omit<WastageLog, "id" | "date">) => void;
  toggleCoupon: (couponId: string) => void;
  addCoupon: (coupon: Omit<Coupon, "id" | "usageCount">) => void;
  addStaff: (member: Omit<StaffMember, "id">) => void;
  toggleStaff: (staffId: string) => void;

  // Super Admin & Support
  addBrandOutlet: (outlet: Omit<BrandOutlet, "id" | "onboardingSteps">) => BrandOutlet;
  updateBrandOutletWebsite: (outletId: string, slug: string, customDomain: string) => void;
  updateBrandOutletTheme: (outletId: string, theme: BrandTheme) => void;
  updateBrandOutletWebsiteConfig: (outletId: string, config: Partial<WebsiteConfig>) => void;
  toggleBrandOutletStatus: (outletId: string) => void;
  markOutletInvoicePaid: (outletId: string, paymentMode?: string, paymentRef?: string) => void;
  toggleOutletAddon: (outletId: string, addon: string) => void;
  toggleOnboardingStep: (outletId: string, stepIndex: number) => void;
  addDemoLead: (lead: Omit<DemoLead, "id" | "status" | "createdAt">) => void;
  updateLeadStatus: (leadId: string, status: DemoLead["status"]) => void;
  addSupportTicket: (ticket: Omit<SupportTicket, "id" | "status" | "createdAt" | "messages">, initialMessage: string) => SupportTicket;
  replySupportTicket: (ticketId: string, sender: string, text: string) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket["status"]) => void;

  resetDemoData: () => void;
}

const PosContext = createContext<PosContextType | undefined>(undefined);

interface PersistedState {
  menuItems: MenuItem[];
  tables: DiningTable[];
  orders: Order[];
  inventory: InventoryItem[];
  wastage: WastageLog[];
  staff: StaffMember[];
  customers: CustomerRecord[];
  coupons: Coupon[];
  brandOutlets: BrandOutlet[];
  demoLeads: DemoLead[];
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
  ownerAlerts: OwnerAlert[];
  storefrontAccounts: StorefrontAccount[];
  reservations: TableReservation[];
  nextToken: number;
}

const INITIAL_STOREFRONT_ACCOUNTS: StorefrontAccount[] = [
  {
    id: "sf-1",
    name: "Ananya Sharma",
    phone: "+91 98450 11223",
    email: "ananya.s@gmail.com",
    password: "demo123",
    address: "42, 80 Feet Road, Koramangala 4th Block, Bengaluru",
    outletSlug: "spice-route",
    createdAt: "Seed Account",
  },
  {
    id: "sf-2",
    name: "Karthik Nair",
    phone: "+91 99001 88776",
    email: "karthik.nair@outlook.com",
    password: "demo123",
    address: "18, 12th Main Road, Indiranagar, Bengaluru",
    outletSlug: "spice-route",
    createdAt: "Seed Account",
  },
];

const INITIAL_RESERVATIONS: TableReservation[] = [
  {
    id: "res-1",
    outletId: "bo-1",
    outletSlug: "spice-route",
    guestName: "Meera Krishnan",
    guestPhone: "+91 98450 66778",
    guestEmail: "meera.k@gmail.com",
    partySize: 4,
    date: "Today",
    timeSlot: "8:00 PM",
    seatingPreference: "Rooftop Patio",
    specialRequests: "Anniversary dinner — window table if available",
    status: "confirmed",
    createdAt: "25 mins ago",
  },
  {
    id: "res-2",
    outletId: "bo-1",
    outletSlug: "spice-route",
    guestName: "Siddharth Menon",
    guestPhone: "+91 99002 44551",
    partySize: 6,
    date: "Today",
    timeSlot: "8:30 PM",
    seatingPreference: "AC Lounge",
    specialRequests: "High chair needed for toddler",
    status: "pending",
    createdAt: "8 mins ago",
  },
];

const DEFAULT_PERSISTED: PersistedState = {
  menuItems: [
    ...INITIAL_MENU_ITEMS.map((m) => ({ ...m, outletId: m.outletId || "bo-1" })),
    ...EXTRA_TENANT_MENU_ITEMS,
  ],
  tables: INITIAL_TABLES,
  orders: INITIAL_ORDERS,
  inventory: INITIAL_INVENTORY,
  wastage: INITIAL_WASTAGE,
  staff: INITIAL_STAFF,
  customers: INITIAL_CUSTOMERS.map((c) => ({
    ...c,
    outletId: c.outletId || "bo-1",
    outletSlug: c.outletSlug || "spice-route",
    source: c.source || "POS",
  })),
  coupons: INITIAL_COUPONS,
  brandOutlets: INITIAL_BRAND_OUTLETS.map((b) => {
    const appearance = BRAND_APPEARANCE_BY_SLUG[b.slug];
    return {
      ...b,
      workspaceKey: b.workspaceKey || appearance?.contactHandle || `${b.slug}-hq`,
      theme: b.theme || appearance?.theme || "crimson",
      tagline: b.tagline || appearance?.tagline,
      heroImage: b.heroImage || appearance?.heroImage,
    };
  }),
  demoLeads: INITIAL_DEMO_LEADS,
  tickets: INITIAL_TICKETS,
  auditLogs: INITIAL_AUDIT_LOGS,
  ownerAlerts: INITIAL_OWNER_ALERTS,
  storefrontAccounts: INITIAL_STOREFRONT_ACCOUNTS,
  reservations: INITIAL_RESERVATIONS,
  nextToken: 107,
};

export function PosProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [selectedOutletId, setSelectedOutletId] = useState("out-1");
  const [activeBrandId, setActiveBrandIdState] = useState("bo-1");
  const [offlineMode, setOfflineMode] = useState(false);
  const [state, setState] = useState<PersistedState>(DEFAULT_PERSISTED);
  const [currentCustomerId, setCurrentCustomerId] = useState<string | null>(null);

  const setActiveBrandId = useCallback((id: string) => {
    setActiveBrandIdState(id);
    try {
      localStorage.setItem(ACTIVE_BRAND_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const currentBrandOutlet =
    state.brandOutlets.find((b) => b.id === activeBrandId) || state.brandOutlets[0];

  const getMenuItemsForOutlet = useCallback(
    (outletId: string) => {
      const matched = state.menuItems.filter((m) => (m.outletId || "bo-1") === outletId);
      return matched.length > 0
        ? matched
        : state.menuItems.filter((m) => (m.outletId || "bo-1") === "bo-1");
    },
    [state.menuItems]
  );

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const savedBrand = localStorage.getItem(ACTIVE_BRAND_KEY);
      if (savedBrand) setActiveBrandIdState(savedBrand);
      const savedCustomerId = localStorage.getItem(STOREFRONT_CUSTOMER_KEY);
      if (savedCustomerId) setCurrentCustomerId(savedCustomerId);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (parsed.brandOutlets) {
          parsed.brandOutlets = parsed.brandOutlets.map((b) => {
            const slug =
              b.slug ||
              b.brandName
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");
            const appearance = BRAND_APPEARANCE_BY_SLUG[slug];
            return {
              ...b,
              slug,
              workspaceKey: b.workspaceKey || appearance?.contactHandle || `${slug}-hq`,
              theme: b.theme || appearance?.theme || "crimson",
              tagline: b.tagline || appearance?.tagline,
              heroImage: b.heroImage || appearance?.heroImage,
            };
          });
        }
        if (parsed.customers) {
          parsed.customers = parsed.customers.map((c) => ({
            ...c,
            outletId: c.outletId || "bo-1",
            outletSlug: c.outletSlug || "spice-route",
            source: c.source || "POS",
          }));
        }
        setState((prev) => ({
          ...prev,
          ...parsed,
          storefrontAccounts:
            parsed.storefrontAccounts && parsed.storefrontAccounts.length > 0
              ? parsed.storefrontAccounts
              : INITIAL_STOREFRONT_ACCOUNTS,
          reservations:
            parsed.reservations && parsed.reservations.length > 0
              ? parsed.reservations
              : INITIAL_RESERVATIONS,
        }));
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);

    if (supabaseQueries.isEnabled()) {
      supabaseQueries
        .fetchAllState()
        .then((db) => {
          if (!db.brandOutlets || db.brandOutlets.length === 0) return;
          setState((prev) => {
            const dbOrders = db.orders ?? prev.orders;
            const maxToken = dbOrders.reduce(
              (max, o) => (o.tokenNumber > max ? o.tokenNumber : max),
              106
            );
            return {
              ...prev,
              brandOutlets: db.brandOutlets!,
              menuItems:
                db.menuItems && db.menuItems.length > 0 ? db.menuItems : prev.menuItems,
              tables: db.tables && db.tables.length > 0 ? db.tables : prev.tables,
              orders: db.orders ?? prev.orders,
              inventory:
                db.inventory && db.inventory.length > 0 ? db.inventory : prev.inventory,
              wastage: db.wastage ?? prev.wastage,
              staff: db.staff && db.staff.length > 0 ? db.staff : prev.staff,
              customers: db.customers ?? prev.customers,
              coupons: db.coupons && db.coupons.length > 0 ? db.coupons : prev.coupons,
              demoLeads: db.demoLeads ?? prev.demoLeads,
              tickets: db.tickets ?? prev.tickets,
              auditLogs: db.auditLogs ?? prev.auditLogs,
              ownerAlerts: db.ownerAlerts ?? prev.ownerAlerts,
              storefrontAccounts:
                db.storefrontAccounts && db.storefrontAccounts.length > 0
                  ? db.storefrontAccounts
                  : prev.storefrontAccounts,
              reservations: db.reservations ?? prev.reservations,
              nextToken: Math.max(prev.nextToken, maxToken + 1),
            };
          });
        })
        .catch((err) => {
          console.warn("[Supabase initial load]", err);
        });
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

  // Cross-tab live sync (e.g., POS in one tab, KDS or Token Display in another tab!)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as PersistedState;
          setState(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleOfflineMode = useCallback(() => {
    setOfflineMode((prev) => !prev);
  }, []);

  const syncOfflineOrders = useCallback(() => {
    let syncedCount = 0;
    const toSync: Order[] = [];
    setState((prev) => {
      const updated = prev.orders.map((o) => {
        if (o.offlineQueued) {
          syncedCount += 1;
          const synced = { ...o, offlineQueued: false };
          toSync.push(synced);
          return synced;
        }
        return o;
      });
      return { ...prev, orders: updated };
    });
    setOfflineMode(false);
    if (supabaseQueries.isEnabled()) {
      toSync.forEach((o) => syncDb(supabaseQueries.insertOrder(o)));
    }
    return syncedCount;
  }, []);

  const createOrder = useCallback(
    (payload: CreateOrderPayload): Order => {
      const subtotal = payload.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const discountAmount = payload.discountAmount ?? 0;
      const taxable = Math.max(0, subtotal - discountAmount);
      const cgst = Number((taxable * 0.025).toFixed(2));
      const sgst = Number((taxable * 0.025).toFixed(2));
      const packagingCharge = payload.packagingCharge ?? (payload.type === "dine-in" ? 0 : 20);
      const total = Math.round(taxable + cgst + sgst + packagingCharge);

      const tokenNumber = state.nextToken;
      const prefix =
        payload.channel === "Swiggy"
          ? "SWG"
          : payload.channel === "Zomato"
            ? "ZMT"
            : payload.channel === "Kiosk"
              ? "KSK"
              : payload.channel === "Storefront"
                ? "WEB"
                : "DP-2026";

      const resolvedOutletId = payload.outletId || currentBrandOutlet?.id || activeBrandId;
      const resolvedOutletSlug =
        payload.outletSlug ||
        state.brandOutlets.find((b) => b.id === resolvedOutletId)?.slug ||
        currentBrandOutlet?.slug;

      const newOrder: Order = {
        id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderNumber: `${prefix}-${tokenNumber}`,
        tokenNumber,
        type: payload.type,
        channel: payload.channel,
        outletId: resolvedOutletId,
        outletSlug: resolvedOutletSlug,
        tableId: payload.tableId,
        tableNumber: payload.tableNumber,
        customerName: payload.customerName || "Walk-in Guest",
        customerPhone: payload.customerPhone,
        customerEmail: payload.customerEmail,
        deliveryAddress: payload.deliveryAddress,
        items: payload.items,
        subtotal,
        discountAmount,
        discountLabel: payload.discountLabel,
        cgst,
        sgst,
        packagingCharge,
        total,
        paymentMode: payload.paymentMode ?? "Unpaid",
        paymentStatus: payload.paymentStatus ?? "pending",
        status: "new",
        kotStatus: "pending",
        riderOtp:
          payload.riderOtp ||
          (payload.channel === "Swiggy" || payload.channel === "Zomato"
            ? String(Math.floor(1000 + Math.random() * 9000))
            : undefined),
        riderCheckedIn: false,
        createdAt: Date.now(),
        offlineQueued: offlineMode,
      };

      setState((prev) => {
        const updatedTables = payload.tableId
          ? prev.tables.map((t) =>
              t.id === payload.tableId
                ? {
                    ...t,
                    status: "kot_sent" as const,
                    activeOrderId: newOrder.id,
                    waiterName: t.waiterName || "Rohan K.",
                  }
                : t
            )
          : prev.tables;

        const newAlerts = [...prev.ownerAlerts];
        if (discountAmount > 0 && discountAmount / Math.max(1, subtotal) >= 0.15) {
          newAlerts.unshift({
            id: `oa-${Date.now()}`,
            type: "high_discount",
            title: `High Discount on ${newOrder.orderNumber}`,
            detail: `₹${discountAmount} discount applied (${payload.discountLabel || "Custom"})`,
            time: "Just now",
            severity: "warning",
          });
        }

        // Auto-sync customer into outlet-scoped CRM whenever name or phone is provided
        let updatedCustomers = prev.customers;
        const cleanName = (payload.customerName || "").trim();
        const cleanPhone = (payload.customerPhone || "").trim();
        const phoneDigits = cleanPhone.replace(/\D/g, "").slice(-10);
        const hasRealCustomer =
          phoneDigits.length >= 8 ||
          (cleanName.length > 0 && cleanName.toLowerCase() !== "walk-in guest" && !cleanName.startsWith("Table "));

        if (hasRealCustomer) {
          const existingIdx = prev.customers.findIndex((c) => {
            const sameOutlet =
              (c.outletId && c.outletId === resolvedOutletId) ||
              (c.outletSlug && resolvedOutletSlug && c.outletSlug === resolvedOutletSlug);
            if (!sameOutlet) return false;
            const cDigits = c.phone.replace(/\D/g, "").slice(-10);
            if (phoneDigits.length >= 8 && cDigits === phoneDigits) return true;
            if (!phoneDigits && cleanName && c.name.toLowerCase() === cleanName.toLowerCase()) return true;
            return false;
          });
          const earnedPts = Math.max(10, Math.round(total / 20));
          const customerSource: CustomerRecord["source"] =
            payload.channel === "Storefront" ? "Storefront" : payload.channel === "QR" ? "QR" : "POS";

          if (existingIdx >= 0) {
            updatedCustomers = prev.customers.map((c, idx) => {
              if (idx !== existingIdx) return c;
              const nextSpent = c.totalSpent + total;
              const nextTier: CustomerRecord["tier"] =
                nextSpent >= 15000 ? "Platinum" : nextSpent >= 6000 ? "Gold" : "Silver";
              return {
                ...c,
                name: cleanName || c.name,
                phone: cleanPhone || c.phone,
                email: payload.customerEmail || c.email,
                outletId: c.outletId || resolvedOutletId,
                outletSlug: c.outletSlug || resolvedOutletSlug,
                visits: c.visits + 1,
                totalSpent: nextSpent,
                loyaltyPoints: c.loyaltyPoints + earnedPts,
                tier: nextTier,
                lastVisit: "Just now",
              };
            });
          } else {
            const nextTier: CustomerRecord["tier"] =
              total >= 15000 ? "Platinum" : total >= 6000 ? "Gold" : "Silver";
            const createdCustomer: CustomerRecord = {
              id: `cust-${Date.now()}`,
              outletId: resolvedOutletId,
              outletSlug: resolvedOutletSlug,
              source: customerSource,
              name: cleanName || `Guest ${phoneDigits.slice(-4)}`,
              phone: cleanPhone || "—",
              email: payload.customerEmail || "",
              visits: 1,
              totalSpent: total,
              loyaltyPoints: earnedPts,
              tier: nextTier,
              lastVisit: "Just now",
            };
            updatedCustomers = [createdCustomer, ...prev.customers];
          }
        }

        return {
          ...prev,
          orders: [newOrder, ...prev.orders],
          tables: updatedTables,
          customers: updatedCustomers,
          ownerAlerts: newAlerts.slice(0, 20),
          nextToken: prev.nextToken + 1,
        };
      });

      if (supabaseQueries.isEnabled() && !offlineMode) {
        syncDb(supabaseQueries.insertOrder(newOrder));
        if (payload.tableId) {
          syncDb(
            supabaseQueries.updateTable(payload.tableId, {
              status: "kot_sent",
              active_order_id: newOrder.id,
            })
          );
        }
        if (payload.customerPhone) {
          syncDb(
            supabaseQueries.upsertCustomer({
              id: `cust-${Date.now()}`,
              outletId: resolvedOutletId,
              outletSlug: resolvedOutletSlug,
              source: payload.channel === "Storefront" ? "Storefront" : payload.channel === "QR" ? "QR" : "POS",
              name: payload.customerName || "Guest",
              phone: payload.customerPhone,
              email: payload.customerEmail || "",
              visits: 1,
              totalSpent: total,
              loyaltyPoints: Math.max(10, Math.round(total / 20)),
              tier: total >= 15000 ? "Platinum" : total >= 6000 ? "Gold" : "Silver",
              lastVisit: "Just now",
            })
          );
        }
      }

      return newOrder;
    },
    [activeBrandId, currentBrandOutlet, offlineMode, selectedOutletId, state.brandOutlets, state.nextToken]
  );

  const upsertCustomer = useCallback(
    (data: {
      name: string;
      phone: string;
      email?: string;
      orderTotal?: number;
      outletId?: string;
      outletSlug?: string;
      source?: "POS" | "QR" | "Storefront";
    }): CustomerRecord => {
      const cleanName = data.name.trim();
      const cleanPhone = data.phone.trim();
      const digits = cleanPhone.replace(/\D/g, "").slice(-10);
      const addedSpend = data.orderTotal || 0;
      const earnedPts = addedSpend > 0 ? Math.max(10, Math.round(addedSpend / 20)) : 0;
      const resolvedOutletId = data.outletId || currentBrandOutlet?.id || activeBrandId;
      const resolvedOutletSlug = data.outletSlug || currentBrandOutlet?.slug;

      let result: CustomerRecord = {
        id: `cust-${Date.now()}`,
        outletId: resolvedOutletId,
        outletSlug: resolvedOutletSlug,
        source: data.source || "POS",
        name: cleanName,
        phone: cleanPhone,
        email: data.email || "",
        visits: addedSpend > 0 ? 1 : 0,
        totalSpent: addedSpend,
        loyaltyPoints: earnedPts,
        tier: addedSpend >= 15000 ? "Platinum" : addedSpend >= 6000 ? "Gold" : "Silver",
        lastVisit: "Just now",
      };

      setState((prev) => {
        const idx = prev.customers.findIndex((c) => {
          const sameOutlet =
            (c.outletId && c.outletId === resolvedOutletId) ||
            (c.outletSlug && resolvedOutletSlug && c.outletSlug === resolvedOutletSlug);
          return sameOutlet && digits.length >= 8 && c.phone.replace(/\D/g, "").slice(-10) === digits;
        });
        if (idx >= 0) {
          const existing = prev.customers[idx];
          const nextSpent = existing.totalSpent + addedSpend;
          const updated: CustomerRecord = {
            ...existing,
            name: cleanName || existing.name,
            email: data.email || existing.email,
            visits: existing.visits + (addedSpend > 0 ? 1 : 0),
            totalSpent: nextSpent,
            loyaltyPoints: existing.loyaltyPoints + earnedPts,
            tier: nextSpent >= 15000 ? "Platinum" : nextSpent >= 6000 ? "Gold" : "Silver",
            lastVisit: "Just now",
          };
          result = updated;
          return {
            ...prev,
            customers: prev.customers.map((c, i) => (i === idx ? updated : c)),
          };
        }
        return { ...prev, customers: [result, ...prev.customers] };
      });

      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.upsertCustomer(result));
      }
      return result;
    },
    [selectedOutletId]
  );

  const appendItemsToOrder = useCallback((orderId: string, newItems: OrderItem[]) => {
    if (newItems.length === 0) return;
    let syncTotals: { subtotal: number; cgst: number; sgst: number; total: number } | null = null;
    let syncTableId: string | undefined;
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target) return prev;

      const mergedItems = [...target.items, ...newItems];
      const subtotal = mergedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const taxable = Math.max(0, subtotal - target.discountAmount);
      const cgst = Number((taxable * 0.025).toFixed(2));
      const sgst = Number((taxable * 0.025).toFixed(2));
      const total = Math.round(taxable + cgst + sgst + target.packagingCharge);
      syncTotals = { subtotal, cgst, sgst, total };
      syncTableId = target.tableId;

      const updatedOrders = prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              items: mergedItems,
              subtotal,
              cgst,
              sgst,
              total,
              status: "preparing" as const,
              kotStatus: "pending" as const,
            }
          : o
      );

      const updatedTables = target.tableId
        ? prev.tables.map((t) =>
            t.id === target.tableId ? { ...t, status: "kot_sent" as const } : t
          )
        : prev.tables;

      return { ...prev, orders: updatedOrders, tables: updatedTables };
    });
    if (supabaseQueries.isEnabled() && syncTotals) {
      syncDb(supabaseQueries.appendOrderItems(orderId, newItems, syncTotals));
      if (syncTableId) {
        syncDb(supabaseQueries.updateTable(syncTableId, { status: "kot_sent" }));
      }
    }
  }, []);

  const recallKot = useCallback((orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, kotStatus: "preparing", status: "preparing" } : o
      ),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateOrder(orderId, { kot_status: "preparing", status: "preparing" }));
    }
  }, []);

  const settleOrder = useCallback(
    (orderId: string, paymentMode: PaymentMode, discountAmount?: number, discountLabel?: string) => {
      let settledPatch: Record<string, unknown> | null = null;
      let freedTableId: string | undefined;
      setState((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target) return prev;

        const finalDiscount = discountAmount !== undefined ? discountAmount : target.discountAmount;
        const taxable = Math.max(0, target.subtotal - finalDiscount);
        const cgst = Number((taxable * 0.025).toFixed(2));
        const sgst = Number((taxable * 0.025).toFixed(2));
        const total = Math.round(taxable + cgst + sgst + target.packagingCharge);
        const resolvedStatus = target.type === "dine-in" ? "completed" : target.status;
        freedTableId = target.tableId;
        settledPatch = {
          discount_amount: finalDiscount,
          discount_label: discountLabel ?? target.discountLabel ?? null,
          cgst,
          sgst,
          total,
          payment_mode: paymentMode,
          payment_status: "paid",
          status: resolvedStatus,
        };

        const updatedOrders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                discountAmount: finalDiscount,
                discountLabel: discountLabel ?? o.discountLabel,
                cgst,
                sgst,
                total,
                paymentMode,
                paymentStatus: "paid" as const,
                status: o.type === "dine-in" ? ("completed" as const) : o.status,
              }
            : o
        );

        const updatedTables = target.tableId
          ? prev.tables.map((t) =>
              t.id === target.tableId
                ? { ...t, status: "free" as const, activeOrderId: undefined, waiterCallPending: false }
                : t
            )
          : prev.tables;

        return { ...prev, orders: updatedOrders, tables: updatedTables };
      });

      if (supabaseQueries.isEnabled() && settledPatch) {
        syncDb(supabaseQueries.updateOrder(orderId, settledPatch));
        if (freedTableId) {
          syncDb(
            supabaseQueries.updateTable(freedTableId, {
              status: "free",
              active_order_id: null,
              waiter_call_pending: false,
            })
          );
        }
      }
    },
    []
  );

  const cancelOrder = useCallback((orderId: string, reason = "Customer request") => {
    let freedTableId: string | undefined;
    let createdAlert: OwnerAlert | null = null;
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target) return prev;
      freedTableId = target.tableId;

      const updatedOrders = prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: "cancelled" as const, kotStatus: "bumped" as const } : o
      );

      const updatedTables = target.tableId
        ? prev.tables.map((t) =>
            t.id === target.tableId
              ? { ...t, status: "free" as const, activeOrderId: undefined, waiterCallPending: false }
              : t
          )
        : prev.tables;

      const newAlert: OwnerAlert = {
        id: `oa-${Date.now()}`,
        type: "cancelled_bill",
        title: `Cancelled Order ${target.orderNumber}`,
        detail: `₹${target.total} voided — ${reason}`,
        time: "Just now",
        severity: "critical",
      };
      createdAlert = newAlert;

      return {
        ...prev,
        orders: updatedOrders,
        tables: updatedTables,
        ownerAlerts: [newAlert, ...prev.ownerAlerts].slice(0, 20),
      };
    });
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateOrder(orderId, { status: "cancelled", kot_status: "bumped" }));
      if (freedTableId) {
        syncDb(
          supabaseQueries.updateTable(freedTableId, {
            status: "free",
            active_order_id: null,
            waiter_call_pending: false,
          })
        );
      }
      if (createdAlert) syncDb(supabaseQueries.insertOwnerAlert(createdAlert));
    }
  }, []);

  const updateKotStatus = useCallback((orderId: string, kotStatus: Order["kotStatus"]) => {
    let resolvedStatus: Order["status"] = kotStatus === "preparing" ? "preparing" : kotStatus === "ready" ? "ready" : "served";
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        let status = o.status;
        if (kotStatus === "preparing") status = "preparing";
        if (kotStatus === "ready") status = "ready";
        if (kotStatus === "bumped") {
          status = o.type === "delivery" ? "out_for_delivery" : o.paymentStatus === "paid" ? "completed" : "served";
        }
        resolvedStatus = status;
        return {
          ...o,
          kotStatus,
          status,
          items: kotStatus === "ready" || kotStatus === "bumped" ? o.items.map((it) => ({ ...it, prepared: true })) : o.items,
        };
      }),
    }));

    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateOrder(orderId, { kot_status: kotStatus, status: resolvedStatus }));
      if (kotStatus === "ready" || kotStatus === "bumped") {
        syncDb(supabaseQueries.markOrderItemsPreparedByOrder(orderId, true));
      }
    }
  }, []);

  const toggleOrderItemPrepared = useCallback((orderId: string, orderItemId: string) => {
    let nextPrepared: boolean | null = null;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              items: o.items.map((it) => {
                if (it.id !== orderItemId) return it;
                nextPrepared = !it.prepared;
                return { ...it, prepared: nextPrepared };
              }),
            }
          : o
      ),
    }));
    if (supabaseQueries.isEnabled() && nextPrepared !== null) {
      syncDb(supabaseQueries.updateOrderItemPrepared(orderItemId, nextPrepared));
    }
  }, []);

  const verifyRiderOtp = useCallback((orderId: string, otp: string) => {
    let matched = false;
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (target && target.riderOtp === otp.trim()) {
        matched = true;
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, riderCheckedIn: true, status: "out_for_delivery", kotStatus: "bumped" } : o
          ),
        };
      }
      return prev;
    });
    if (matched && supabaseQueries.isEnabled()) {
      syncDb(
        supabaseQueries.updateOrder(orderId, {
          rider_checked_in: true,
          status: "out_for_delivery",
          kot_status: "bumped",
        })
      );
    }
    return matched;
  }, []);

  const requestTableBill = useCallback((tableId: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === tableId ? { ...t, status: "bill_requested" } : t)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateTable(tableId, { status: "bill_requested" }));
    }
  }, []);

  const callWaiter = useCallback((tableId: string) => {
    let createdAlert: OwnerAlert | null = null;
    setState((prev) => {
      const table = prev.tables.find((t) => t.id === tableId);
      const alert: OwnerAlert = {
        id: `oa-${Date.now()}`,
        type: "waiter_call",
        title: `Waiter Called at ${table?.number || tableId}`,
        detail: "Guest requested assistance via QR Table App",
        time: "Just now",
        severity: "info",
      };
      createdAlert = alert;
      return {
        ...prev,
        tables: prev.tables.map((t) => (t.id === tableId ? { ...t, waiterCallPending: true } : t)),
        ownerAlerts: [alert, ...prev.ownerAlerts].slice(0, 20),
      };
    });
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateTable(tableId, { waiter_call_pending: true }));
      if (createdAlert) syncDb(supabaseQueries.insertOwnerAlert(createdAlert));
    }
  }, []);

  const clearWaiterCall = useCallback((tableId: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === tableId ? { ...t, waiterCallPending: false } : t)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateTable(tableId, { waiter_call_pending: false }));
    }
  }, []);

  const mergeTables = useCallback((sourceTableId: string, targetTableId: string) => {
    let success = false;
    let srcOrderIdToDelete: string | null = null;
    let tgtOrderIdToUpdate: string | null = null;
    let mergedItemsToAdd: OrderItem[] = [];
    let newTotals: { subtotal: number; cgst: number; sgst: number; total: number } | null = null;

    setState((prev) => {
      const src = prev.tables.find((t) => t.id === sourceTableId);
      const tgt = prev.tables.find((t) => t.id === targetTableId);
      if (!src?.activeOrderId || !tgt?.activeOrderId || sourceTableId === targetTableId) return prev;

      const srcOrder = prev.orders.find((o) => o.id === src.activeOrderId);
      const tgtOrder = prev.orders.find((o) => o.id === tgt.activeOrderId);
      if (!srcOrder || !tgtOrder) return prev;

      success = true;
      srcOrderIdToDelete = srcOrder.id;
      tgtOrderIdToUpdate = tgtOrder.id;
      mergedItemsToAdd = srcOrder.items;
      const mergedItems = [...tgtOrder.items, ...srcOrder.items];
      const subtotal = mergedItems.reduce((s, i) => s + i.price * i.quantity, 0);
      const cgst = Number((subtotal * 0.025).toFixed(2));
      const sgst = Number((subtotal * 0.025).toFixed(2));
      const total = Math.round(subtotal + cgst + sgst);
      newTotals = { subtotal, cgst, sgst, total };

      return {
        ...prev,
        orders: prev.orders
          .filter((o) => o.id !== srcOrder.id)
          .map((o) => (o.id === tgtOrder.id ? { ...o, items: mergedItems, subtotal, cgst, sgst, total } : o)),
        tables: prev.tables.map((t) =>
          t.id === sourceTableId ? { ...t, status: "free", activeOrderId: undefined, waiterCallPending: false } : t
        ),
      };
    });
    if (success && supabaseQueries.isEnabled() && tgtOrderIdToUpdate && newTotals && srcOrderIdToDelete) {
      syncDb(supabaseQueries.appendOrderItems(tgtOrderIdToUpdate, mergedItemsToAdd, newTotals));
      syncDb(supabaseQueries.deleteOrder(srcOrderIdToDelete));
      syncDb(
        supabaseQueries.updateTable(sourceTableId, {
          status: "free",
          active_order_id: null,
          waiter_call_pending: false,
        })
      );
    }
    return success;
  }, []);

  const simulateAggregatorOrder = useCallback(
    (platform: "Swiggy" | "Zomato") => {
      const pool = state.menuItems.filter((m) => m.available);
      const itemA = pool[Math.floor(Math.random() * Math.min(5, pool.length))] || INITIAL_MENU_ITEMS[0];
      const itemB = pool[Math.floor(Math.random() * pool.length)] || INITIAL_MENU_ITEMS[5];
      const names = ["Riya Kapoor", "Aditya Joshi", "Meghna Iyer", "Kunal Shah", "Divya Nair"];
      const customerName = names[Math.floor(Math.random() * names.length)];
      return createOrder({
        type: "delivery",
        channel: platform,
        customerName,
        customerPhone: "98450" + Math.floor(10000 + Math.random() * 89999),
        deliveryAddress: "Indiranagar 100ft Rd, Bengaluru",
        items: [
          {
            id: `oi-${Date.now()}-1`,
            menuItemId: itemA.id,
            name: itemA.name,
            price: platform === "Swiggy" ? itemA.channelPrices.swiggy : itemA.channelPrices.zomato,
            quantity: 1,
            vegType: itemA.vegType,
            station: itemA.station,
          },
          {
            id: `oi-${Date.now()}-2`,
            menuItemId: itemB.id,
            name: itemB.name,
            price: platform === "Swiggy" ? itemB.channelPrices.swiggy : itemB.channelPrices.zomato,
            quantity: 1,
            vegType: itemB.vegType,
            station: itemB.station,
          },
        ],
        packagingCharge: 30,
        paymentMode: "UPI",
        paymentStatus: "paid",
      });
    },
    [createOrder, state.menuItems]
  );

  // Owner Back Office
  const toggleMenuItemAvailability = useCallback((itemId: string) => {
    let nextAvailable = true;
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) => {
        if (m.id !== itemId) return m;
        nextAvailable = !m.available;
        return { ...m, available: nextAvailable };
      }),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.toggleMenuItemStock(itemId, nextAvailable));
    }
  }, []);

  const addMenuItem = useCallback(
    (item: Omit<MenuItem, "id">) => {
      const created: MenuItem = {
        ...item,
        outletId: item.outletId || activeBrandId,
        id: `item-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        menuItems: [created, ...prev.menuItems],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertMenuItem(created));
      }
    },
    [activeBrandId]
  );

  const updateMenuItemPrice = useCallback((itemId: string, price: number) => {
    const channelPrices = {
      dineIn: price,
      takeaway: price,
      swiggy: Math.round(price * 1.12),
      zomato: Math.round(price * 1.12),
    };
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === itemId ? { ...m, price, channelPrices } : m
      ),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateMenuItemPrice(itemId, price, channelPrices));
    }
  }, []);

  const addTable = useCallback(
    (table: Omit<DiningTable, "id" | "status">) => {
      const created: DiningTable = { ...table, id: `t-${Date.now()}`, status: "free" };
      setState((prev) => ({
        ...prev,
        tables: [...prev.tables, created],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertTable(created, activeBrandId));
      }
    },
    [activeBrandId]
  );

  const adjustInventory = useCallback((itemId: string, delta: number) => {
    let updatedStock = 0;
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((inv) => {
        if (inv.id !== itemId) return inv;
        updatedStock = Math.max(0, Number((inv.currentStock + delta).toFixed(1)));
        return {
          ...inv,
          currentStock: updatedStock,
          lastUpdated: "Just now",
        };
      }),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateInventoryStock(itemId, updatedStock));
    }
  }, []);

  const addWastage = useCallback(
    (entry: Omit<WastageLog, "id" | "date">) => {
      const created: WastageLog = { ...entry, id: `wst-${Date.now()}`, date: "Just now" };
      setState((prev) => ({
        ...prev,
        wastage: [created, ...prev.wastage],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertWastage(created, activeBrandId));
      }
    },
    [activeBrandId]
  );

  const toggleCoupon = useCallback((couponId: string) => {
    let nextActive = true;
    setState((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => {
        if (c.id !== couponId) return c;
        nextActive = !c.active;
        return { ...c, active: nextActive };
      }),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.toggleCoupon(couponId, nextActive));
    }
  }, []);

  const addCoupon = useCallback(
    (coupon: Omit<Coupon, "id" | "usageCount">) => {
      const created: Coupon = { ...coupon, id: `cp-${Date.now()}`, usageCount: 0 };
      setState((prev) => ({
        ...prev,
        coupons: [created, ...prev.coupons],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertCoupon(created, activeBrandId));
      }
    },
    [activeBrandId]
  );

  const addStaff = useCallback((member: Omit<StaffMember, "id">) => {
    const created: StaffMember = { ...member, id: `st-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      staff: [created, ...prev.staff],
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.insertStaff(created));
    }
  }, []);

  const toggleStaff = useCallback((staffId: string) => {
    let nextActive = true;
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => {
        if (s.id !== staffId) return s;
        nextActive = !s.active;
        return { ...s, active: nextActive };
      }),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.toggleStaff(staffId, nextActive));
    }
  }, []);

  // Super Admin & Support
  const addBrandOutlet = useCallback((outlet: Omit<BrandOutlet, "id" | "onboardingSteps">): BrandOutlet => {
    const cleanSlug = (outlet.slug || outlet.brandName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const newId = `bo-${Date.now()}`;
    const resolvedSlug = cleanSlug || `outlet-${Date.now()}`;
    const generatedKey =
      outlet.workspaceKey?.trim() || `${resolvedSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: BrandOutlet = {
      ...outlet,
      theme: outlet.theme || "crimson",
      slug: resolvedSlug,
      workspaceKey: generatedKey,
      id: newId,
      onboardingSteps: [
        { label: "Menu & Variants Uploaded", done: false },
        { label: "GST & Invoice Profile Verified", done: false },
        { label: "ESC/POS Thermal Printers Tested", done: false },
        { label: "Staff & Captain Training Done", done: false },
      ],
    };
    const starterItems: MenuItem[] = [
      {
        id: `item-${newId}-1`,
        outletId: newId,
        name: `${outlet.brandName} Chef's Signature Platter`,
        categoryId: "cat-starters",
        price: 340,
        vegType: "veg",
        station: "Main Kitchen",
        available: true,
        bestseller: true,
        description: `House specialty crafted fresh at ${outlet.brandName} (${outlet.outletName}).`,
        image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
        variants: [],
        addons: [],
        prepTimeMins: 14,
        channelPrices: { dineIn: 340, takeaway: 340, swiggy: 380, zomato: 380 },
      },
      {
        id: `item-${newId}-2`,
        outletId: newId,
        name: `${outlet.brandName} House Special Bowl`,
        categoryId: "cat-mains",
        price: 290,
        vegType: "non-veg",
        station: "Main Kitchen",
        available: true,
        description: "Balanced signature main course served hot with house accompaniments.",
        image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80",
        variants: [],
        addons: [],
        prepTimeMins: 16,
        channelPrices: { dineIn: 290, takeaway: 290, swiggy: 325, zomato: 325 },
      },
    ];
    const log: AuditLog = {
      id: `al-${Date.now()}`,
      actor: "Super Admin",
      action: `Provisioned Outlet (${outlet.plan}) → /r/${created.slug}`,
      target: `${outlet.brandName} — ${outlet.outletName}`,
      timestamp: "Just now",
    };
    setState((prev) => ({
      ...prev,
      brandOutlets: [created, ...prev.brandOutlets],
      menuItems: [...starterItems, ...prev.menuItems],
      auditLogs: [log, ...prev.auditLogs],
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.insertBrandOutlet(created));
      starterItems.forEach((m) => syncDb(supabaseQueries.insertMenuItem(m)));
      syncDb(supabaseQueries.insertAuditLog(log));
    }
    return created;
  }, []);

  const updateBrandOutletWebsite = useCallback((outletId: string, slug: string, customDomain: string) => {
    const cleanSlug = slug
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    setState((prev) => ({
      ...prev,
      brandOutlets: prev.brandOutlets.map((b) =>
        b.id === outletId ? { ...b, slug: cleanSlug || b.slug, customDomain: customDomain.trim() } : b
      ),
    }));
    if (supabaseQueries.isEnabled() && cleanSlug) {
      syncDb(
        supabaseQueries.updateBrandOutlet(outletId, {
          slug: cleanSlug,
          custom_domain: customDomain.trim(),
        })
      );
    }
  }, []);

  const updateBrandOutletTheme = useCallback((outletId: string, theme: BrandTheme) => {
    setState((prev) => ({
      ...prev,
      brandOutlets: prev.brandOutlets.map((b) => (b.id === outletId ? { ...b, theme } : b)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateBrandOutlet(outletId, { theme }));
    }
  }, []);

  const updateBrandOutletWebsiteConfig = useCallback(
    (outletId: string, config: Partial<WebsiteConfig>) => {
      let mergedToSync: WebsiteConfig | null = null;
      let taglineToSync: string | undefined;
      let heroToSync: string | undefined;
      setState((prev) => ({
        ...prev,
        brandOutlets: prev.brandOutlets.map((b) => {
          if (b.id !== outletId) return b;
          const merged: WebsiteConfig = {
            template: b.websiteConfig?.template || "street-bistro",
            ...b.websiteConfig,
            ...config,
          };
          mergedToSync = merged;
          taglineToSync = config.heroSubtitle !== undefined ? config.heroSubtitle : b.tagline;
          heroToSync = config.desktopBannerUrl || b.heroImage;
          return {
            ...b,
            websiteConfig: merged,
            tagline: taglineToSync,
            heroImage: heroToSync,
          };
        }),
      }));
      if (supabaseQueries.isEnabled() && mergedToSync) {
        syncDb(
          supabaseQueries.updateBrandOutlet(outletId, {
            website_config: mergedToSync,
            tagline: taglineToSync ?? null,
            hero_image: heroToSync ?? null,
          })
        );
      }
    },
    []
  );

  const markOutletInvoicePaid = useCallback(
    (outletId: string, paymentMode = "UPI / NEFT", paymentRef?: string) => {
      let logToSync: AuditLog | null = null;
      let nextStatusToSync: string | undefined;
      setState((prev) => {
        const target = prev.brandOutlets.find((b) => b.id === outletId);
        nextStatusToSync = target?.status === "suspended" ? "active" : target?.status;
        const log: AuditLog = {
          id: `al-${Date.now()}`,
          actor: "Super Admin",
          action: `Invoice Marked Paid (${paymentMode}${paymentRef ? ` · Ref: ${paymentRef}` : ""})`,
          target: target ? `${target.brandName} — ${target.outletName}` : outletId,
          timestamp: "Just now",
        };
        logToSync = log;
        return {
          ...prev,
          brandOutlets: prev.brandOutlets.map((b) =>
            b.id === outletId
              ? { ...b, paymentStatus: "paid" as const, status: b.status === "suspended" ? "active" : b.status }
              : b
          ),
          auditLogs: [log, ...prev.auditLogs],
        };
      });
      if (supabaseQueries.isEnabled()) {
        syncDb(
          supabaseQueries.updateBrandOutlet(outletId, {
            payment_status: "paid",
            ...(nextStatusToSync ? { status: nextStatusToSync } : {}),
          })
        );
        if (logToSync) syncDb(supabaseQueries.insertAuditLog(logToSync));
      }
    },
    []
  );

  const toggleBrandOutletStatus = useCallback((outletId: string) => {
    let nextStatusToSync: BrandOutlet["status"] = "active";
    let logToSync: AuditLog | null = null;
    setState((prev) => {
      const target = prev.brandOutlets.find((b) => b.id === outletId);
      const nextStatus: BrandOutlet["status"] = target?.status === "suspended" ? "active" : "suspended";
      nextStatusToSync = nextStatus;
      const log: AuditLog = {
        id: `al-${Date.now()}`,
        actor: "Super Admin",
        action: nextStatus === "active" ? "Activated Outlet" : "Suspended Outlet",
        target: target ? `${target.brandName} — ${target.outletName}` : outletId,
        timestamp: "Just now",
      };
      logToSync = log;
      return {
        ...prev,
        brandOutlets: prev.brandOutlets.map((b) => (b.id === outletId ? { ...b, status: nextStatus } : b)),
        auditLogs: [log, ...prev.auditLogs],
      };
    });
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateBrandOutlet(outletId, { status: nextStatusToSync }));
      if (logToSync) syncDb(supabaseQueries.insertAuditLog(logToSync));
    }
  }, []);

  const toggleOutletAddon = useCallback((outletId: string, addon: string) => {
    let nextAddons: string[] | null = null;
    setState((prev) => ({
      ...prev,
      brandOutlets: prev.brandOutlets.map((b) => {
        if (b.id !== outletId) return b;
        const exists = b.addons.includes(addon);
        nextAddons = exists ? b.addons.filter((a) => a !== addon) : [...b.addons, addon];
        return { ...b, addons: nextAddons };
      }),
    }));
    if (supabaseQueries.isEnabled() && nextAddons) {
      syncDb(supabaseQueries.updateBrandOutlet(outletId, { addons: nextAddons }));
    }
  }, []);

  const toggleOnboardingStep = useCallback((outletId: string, stepIndex: number) => {
    let nextSteps: BrandOutlet["onboardingSteps"] | null = null;
    setState((prev) => ({
      ...prev,
      brandOutlets: prev.brandOutlets.map((b) => {
        if (b.id !== outletId) return b;
        nextSteps = b.onboardingSteps.map((s, idx) => (idx === stepIndex ? { ...s, done: !s.done } : s));
        return { ...b, onboardingSteps: nextSteps };
      }),
    }));
    if (supabaseQueries.isEnabled() && nextSteps) {
      syncDb(supabaseQueries.updateBrandOutlet(outletId, { onboarding_steps: nextSteps }));
    }
  }, []);

  const addDemoLead = useCallback((lead: Omit<DemoLead, "id" | "status" | "createdAt">) => {
    const created: DemoLead = {
      ...lead,
      id: `ld-${Date.now()}`,
      status: "New",
      createdAt: "Just now",
    };
    setState((prev) => ({
      ...prev,
      demoLeads: [created, ...prev.demoLeads],
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.createDemoLead(created));
    }
  }, []);

  const updateLeadStatus = useCallback((leadId: string, status: DemoLead["status"]) => {
    setState((prev) => ({
      ...prev,
      demoLeads: prev.demoLeads.map((l) => (l.id === leadId ? { ...l, status } : l)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateLeadStatus(leadId, status));
    }
  }, []);

  const addSupportTicket = useCallback(
    (ticket: Omit<SupportTicket, "id" | "status" | "createdAt" | "messages">, initialMessage: string) => {
      const created: SupportTicket = {
        ...ticket,
        id: `TKT-${Math.floor(4100 + Math.random() * 899)}`,
        status: "Open",
        createdAt: "Just now",
        messages: [{ sender: ticket.outletName, text: initialMessage, time: "Just now" }],
      };
      setState((prev) => ({
        ...prev,
        tickets: [created, ...prev.tickets],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.createSupportTicket(created));
      }
      return created;
    },
    []
  );

  const replySupportTicket = useCallback((ticketId: string, sender: string, text: string) => {
    let nextStatus: SupportTicket["status"] | null = null;
    let nextMessages: SupportTicket["messages"] | null = null;
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        nextStatus = t.status === "Open" ? "In Progress" : t.status;
        nextMessages = [...t.messages, { sender, text, time: "Just now" }];
        return { ...t, status: nextStatus, messages: nextMessages };
      }),
    }));
    if (supabaseQueries.isEnabled() && nextStatus && nextMessages) {
      syncDb(supabaseQueries.updateTicket(ticketId, { status: nextStatus, messages: nextMessages }));
    }
  }, []);

  const updateTicketStatus = useCallback((ticketId: string, status: SupportTicket["status"]) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateTicket(ticketId, { status }));
    }
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STOREFRONT_CUSTOMER_KEY);
    setCurrentCustomerId(null);
    setState(DEFAULT_PERSISTED);
    setOfflineMode(false);
  }, []);

  const currentStorefrontCustomer =
    state.storefrontAccounts.find((a) => a.id === currentCustomerId) || null;

  const registerStorefrontCustomer = useCallback(
    (payload: {
      name: string;
      phone: string;
      email: string;
      password: string;
      address: string;
      outletSlug?: string;
      outletId?: string;
    }): { ok: true; account: StorefrontAccount } | { ok: false; error: string } => {
      const cleanName = payload.name.trim();
      const cleanPhone = payload.phone.trim();
      const cleanEmail = payload.email.trim().toLowerCase();
      const digits = cleanPhone.replace(/\D/g, "").slice(-10);

      if (cleanName.length < 2) {
        return { ok: false, error: "Please enter your full name." };
      }
      if (digits.length < 10) {
        return { ok: false, error: "Please enter a valid 10-digit mobile number." };
      }
      if (payload.password.trim().length < 4) {
        return { ok: false, error: "Password / PIN must be at least 4 characters." };
      }

      const duplicate = state.storefrontAccounts.find((a) => {
        const aDigits = a.phone.replace(/\D/g, "").slice(-10);
        if (digits && aDigits === digits) return true;
        if (cleanEmail && a.email.toLowerCase() === cleanEmail) return true;
        return false;
      });
      if (duplicate) {
        return {
          ok: false,
          error: "An account with this mobile number or email already exists. Please sign in.",
        };
      }

      const resolvedOutletSlug = payload.outletSlug || currentBrandOutlet?.slug || "spice-route";
      const resolvedOutletId =
        payload.outletId ||
        state.brandOutlets.find((b) => b.slug === resolvedOutletSlug)?.id ||
        currentBrandOutlet?.id ||
        "bo-1";

      const account: StorefrontAccount = {
        id: `sf-${Date.now()}`,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        password: payload.password.trim(),
        address: payload.address.trim(),
        outletSlug: resolvedOutletSlug,
        createdAt: "Just now",
      };

      setState((prev) => {
        const existingCustIdx = prev.customers.findIndex((c) => {
          const sameOutlet =
            (c.outletId && c.outletId === resolvedOutletId) ||
            (c.outletSlug && c.outletSlug === resolvedOutletSlug);
          if (!sameOutlet) return false;
          const cDigits = c.phone.replace(/\D/g, "").slice(-10);
          return (digits && cDigits === digits) || (cleanEmail && c.email.toLowerCase() === cleanEmail);
        });
        let updatedCustomers = prev.customers;
        if (existingCustIdx >= 0) {
          updatedCustomers = prev.customers.map((c, idx) =>
            idx === existingCustIdx
              ? {
                  ...c,
                  name: cleanName,
                  email: cleanEmail || c.email,
                  outletId: c.outletId || resolvedOutletId,
                  outletSlug: c.outletSlug || resolvedOutletSlug,
                  source: c.source || "Storefront",
                }
              : c
          );
        } else {
          const newCust: CustomerRecord = {
            id: `cust-${Date.now()}`,
            outletId: resolvedOutletId,
            outletSlug: resolvedOutletSlug,
            source: "Storefront",
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail,
            visits: 0,
            totalSpent: 0,
            loyaltyPoints: 50,
            tier: "Silver",
            lastVisit: "Registered online",
          };
          updatedCustomers = [newCust, ...prev.customers];
        }

        return {
          ...prev,
          storefrontAccounts: [account, ...prev.storefrontAccounts],
          customers: updatedCustomers,
        };
      });

      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertStorefrontAccount(account));
      }

      setCurrentCustomerId(account.id);
      try {
        localStorage.setItem(STOREFRONT_CUSTOMER_KEY, account.id);
      } catch {
        // ignore
      }
      return { ok: true, account };
    },
    [currentBrandOutlet, state.brandOutlets, state.storefrontAccounts]
  );

  const loginStorefrontCustomer = useCallback(
    (
      identifier: string,
      password: string
    ): { ok: true; account: StorefrontAccount } | { ok: false; error: string } => {
      const idTrim = identifier.trim().toLowerCase();
      const digits = idTrim.replace(/\D/g, "").slice(-10);
      if (!idTrim) {
        return { ok: false, error: "Enter your mobile number or email address." };
      }

      const found = state.storefrontAccounts.find((a) => {
        const aDigits = a.phone.replace(/\D/g, "").slice(-10);
        if (digits.length >= 10 && aDigits === digits) return true;
        if (a.email && a.email.toLowerCase() === idTrim) return true;
        return false;
      });

      if (!found) {
        return {
          ok: false,
          error: "No account found with that mobile or email. Try creating a new account.",
        };
      }
      if (found.password !== password.trim()) {
        return { ok: false, error: "Incorrect password. Please try again." };
      }

      setCurrentCustomerId(found.id);
      try {
        localStorage.setItem(STOREFRONT_CUSTOMER_KEY, found.id);
      } catch {
        // ignore
      }
      return { ok: true, account: found };
    },
    [state.storefrontAccounts]
  );

  const logoutStorefrontCustomer = useCallback(() => {
    setCurrentCustomerId(null);
    try {
      localStorage.removeItem(STOREFRONT_CUSTOMER_KEY);
    } catch {
      // ignore
    }
  }, []);

  const updateStorefrontAddress = useCallback(
    (address: string) => {
      if (!currentCustomerId) return;
      setState((prev) => ({
        ...prev,
        storefrontAccounts: prev.storefrontAccounts.map((a) =>
          a.id === currentCustomerId ? { ...a, address } : a
        ),
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.updateStorefrontAddress(currentCustomerId, address));
      }
    },
    [currentCustomerId]
  );

  const createReservation = useCallback(
    (payload: Omit<TableReservation, "id" | "status" | "createdAt">): TableReservation => {
      const created: TableReservation = {
        ...payload,
        id: `RES-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        status: "pending",
        createdAt: "Just now",
      };
      const newAlert: OwnerAlert = {
        id: `oa-${Date.now()}`,
        type: "waiter_call",
        title: `New Table Reservation — ${payload.guestName} (${payload.partySize} guests)`,
        detail: `${payload.date} at ${payload.timeSlot} · ${payload.seatingPreference}`,
        time: "Just now",
        severity: "info",
      };
      setState((prev) => ({
        ...prev,
        reservations: [created, ...prev.reservations],
        ownerAlerts: [newAlert, ...prev.ownerAlerts].slice(0, 20),
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertReservation(created));
        syncDb(supabaseQueries.insertOwnerAlert(newAlert));
      }
      return created;
    },
    []
  );

  const updateReservationStatus = useCallback(
    (reservationId: string, status: TableReservation["status"]) => {
      setState((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === reservationId ? { ...r, status } : r
        ),
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.updateReservationStatus(reservationId, status));
      }
    },
    []
  );

  return (
    <PosContext.Provider
      value={{
        hydrated,
        selectedOutletId,
        setSelectedOutletId,
        activeBrandId,
        setActiveBrandId,
        currentBrandOutlet,
        getMenuItemsForOutlet,
        offlineMode,
        toggleOfflineMode,
        syncOfflineOrders,
        categories: INITIAL_CATEGORIES,
        menuItems: getMenuItemsForOutlet(currentBrandOutlet?.id || "bo-1"),
        tables: state.tables,
        orders: state.orders,
        inventory: state.inventory,
        wastage: state.wastage,
        staff: state.staff,
        customers: state.customers,
        coupons: state.coupons,
        brandOutlets: state.brandOutlets,
        demoLeads: state.demoLeads,
        tickets: state.tickets,
        auditLogs: state.auditLogs,
        ownerAlerts: state.ownerAlerts,
        storefrontAccounts: state.storefrontAccounts,
        currentStorefrontCustomer,
        reservations: state.reservations,
        registerStorefrontCustomer,
        loginStorefrontCustomer,
        logoutStorefrontCustomer,
        updateStorefrontAddress,
        createReservation,
        updateReservationStatus,
        createOrder,
        appendItemsToOrder,
        settleOrder,
        cancelOrder,
        updateKotStatus,
        recallKot,
        toggleOrderItemPrepared,
        verifyRiderOtp,
        requestTableBill,
        callWaiter,
        clearWaiterCall,
        mergeTables,
        simulateAggregatorOrder,
        upsertCustomer,
        toggleMenuItemAvailability,
        addMenuItem,
        updateMenuItemPrice,
        addTable,
        adjustInventory,
        addWastage,
        toggleCoupon,
        addCoupon,
        addStaff,
        toggleStaff,
        addBrandOutlet,
        updateBrandOutletWebsite,
        updateBrandOutletTheme,
        updateBrandOutletWebsiteConfig,
        toggleBrandOutletStatus,
        markOutletInvoicePaid,
        toggleOutletAddon,
        toggleOnboardingStep,
        addDemoLead,
        updateLeadStatus,
        addSupportTicket,
        replySupportTicket,
        updateTicketStatus,
        resetDemoData,
      }}
    >
      {children}
    </PosContext.Provider>
  );
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error("usePos must be used within PosProvider");
  return ctx;
}
