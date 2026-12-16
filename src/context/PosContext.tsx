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
  PlatformAdmin,
  PlatformAnnouncement,
  PlatformSettings,
  StaffMember,
  StorefrontAccount,
  SupportTicket,
  TableReservation,
  UserProfile,
  WastageLog,
  WebsiteConfig,
} from "@/types/pos";
import type { OutletAccessState } from "@/lib/subscription";
import { INITIAL_CATEGORIES } from "@/data/seedData";
import { usePathname } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { supabaseQueries } from "@/lib/supabase/queries";

function syncDb(promise: Promise<unknown>) {
  promise.catch((err) => {
    window.dispatchEvent(new Event("rk-sync-error"));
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
  authProfile: UserProfile | null;
  outletAccess: OutletAccessState | null;
  selectedOutletId: string;
  setSelectedOutletId: (id: string) => void;
  activeBrandId: string;
  setActiveBrandId: (id: string) => void;
  currentBrandOutlet: BrandOutlet | undefined;
  getMenuItemsForOutlet: (outletId: string) => MenuItem[];
  offlineMode: boolean;
  toggleOfflineMode: () => void;
  syncOfflineOrders: () => Promise<number>;

  categories: MenuCategory[];
  subcategories: MenuCategory[];
  menuSetup: "loading" | "legacy" | "ready" | "error";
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
  platformAdmins: PlatformAdmin[];

  platformSettings: PlatformSettings;
  platformAnnouncements: PlatformAnnouncement[];

  // Storefront Customer Auth & Reservations
  registerStorefrontCustomer: (payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
    address: string;
    outletSlug?: string;
    outletId?: string;
  }) => Promise<{ ok: true; account: StorefrontAccount } | { ok: false; error: string }>;
  loginStorefrontCustomer: (
    identifier: string,
    password: string,
  ) => Promise<{ ok: true; account: StorefrontAccount } | { ok: false; error: string }>;
  logoutStorefrontCustomer: () => void;
  updateStorefrontAddress: (address: string) => void;
  createReservation: (
    payload: Omit<TableReservation, "id" | "status" | "createdAt">,
  ) => Promise<TableReservation | null>;
  updateReservationStatus: (reservationId: string, status: TableReservation["status"]) => void;

  // Operations
  createOrder: (payload: CreateOrderPayload) => Promise<Order | null>;
  appendItemsToOrder: (orderId: string, newItems: OrderItem[],terminal?:"Captain"|"POS") => Promise<boolean>;
  settleOrder: (
    orderId: string,
    paymentMode: PaymentMode,
    discountAmount?: number,
    discountLabel?: string,
  ) => Promise<Order | null>;
  cancelOrder: (orderId: string, reason?: string) => void;
  updateKotStatus: (orderId: string, kotStatus: Order["kotStatus"]) => void;
  recallKot: (orderId: string) => void;
  toggleOrderItemPrepared: (orderId: string, orderItemId: string) => void;
  requestTableBill: (tableId: string) => void;
  callWaiter: (tableId: string) => void;
  clearWaiterCall: (tableId: string) => void;
  mergeTables: (sourceTableId: string, targetTableId: string) => Promise<boolean>;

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
  saveDish: (dish: MenuItem) => Promise<void>;
  saveGroup: (name: string, parentId?: string) => Promise<MenuCategory>;
  toggleMenuItemAvailability: (itemId: string) => Promise<void>;
  setMenuStock: (item: MenuItem, quantity: number | null) => Promise<void>;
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
  toggleBrandOutletStatus: (outletId: string) => void;
  markOutletInvoicePaid: (outletId: string, paymentMode?: string, paymentRef?: string) => Promise<boolean>;
  toggleOutletAddon: (outletId: string, addon: string) => void;
  toggleOnboardingStep: (outletId: string, stepIndex: number) => void;
  addDemoLead: (lead: Omit<DemoLead, "id" | "status" | "createdAt">) => void;
  updateLeadStatus: (leadId: string, status: DemoLead["status"]) => void;
  addSupportTicket: (
    ticket: Omit<SupportTicket, "id" | "status" | "createdAt" | "messages">,
    initialMessage: string,
  ) => SupportTicket;
  replySupportTicket: (ticketId: string, sender: string, text: string) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket["status"]) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;
  togglePlatformService: (serviceId: string) => void;
  addPlatformAnnouncement: (
    item: Omit<PlatformAnnouncement, "id" | "createdAt" | "active">,
  ) => PlatformAnnouncement;
  deletePlatformAnnouncement: (announcementId: string) => void;

  resetDemoData: () => void;
}

const PosContext = createContext<PosContextType | undefined>(undefined);

interface PersistedState {
  menuGroups: MenuCategory[];
  menuSetup: PosContextType["menuSetup"];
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
  platformAdmins: PlatformAdmin[];
  platformSettings: PlatformSettings;
  platformAnnouncements: PlatformAnnouncement[];
  nextToken: number;
}

const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
  id: "global",
  defaultGst: "5% GST (2.5% CGST + 2.5% SGST)",
  graceDays: 7,
  autoSuspend: true,
  services: [],
};

const DEFAULT_PERSISTED: PersistedState = {
  menuGroups: INITIAL_CATEGORIES,
  menuSetup: "loading",
  menuItems: [],
  tables: [],
  orders: [],
  inventory: [],
  wastage: [],
  staff: [],
  customers: [],
  coupons: [],
  brandOutlets: [],
  demoLeads: [],
  tickets: [],
  auditLogs: [],
  ownerAlerts: [],
  storefrontAccounts: [],
  reservations: [],
  platformAdmins: [],
  platformSettings: INITIAL_PLATFORM_SETTINGS,
  platformAnnouncements: [],
  nextToken: 101,
};

async function sendTicket(order: Order) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  if (!response.ok) throw new Error((await response.json()).error || "Order not saved");
  return (await response.json()) as Order;
}
function queued(key: string): Order[] {
  if (!key) return [];
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
export function PosProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const scope = /^\/(r|table|track|storefront|qr-order)(\/|$)/.test(path)
    ? path
    : /^\/(owner|super-admin|owner-mobile|portal|pos|kds|kiosk|captain|support|token-display)(\/|$)/.test(
          path,
        )
      ? "workspace"
      : "public";
  return (
    <Workspace key={scope} scope={scope}>
      {children}
    </Workspace>
  );
}
function Workspace({ children, scope }: { children: React.ReactNode; scope: string }) {
  const [warning, setWarning] = useState("");
  const submitting = React.useRef(false);
  const syncing = React.useRef(false);
  const [hydrated, setHydrated] = useState(false);
  const [authProfile, setAuthProfile] = useState<UserProfile | null>(null);
  const [outletAccess, setOutletAccess] = useState<OutletAccessState | null>(null);
  const [selectedOutletId, setSelectedOutletId] = useState("out-1");
  const [activeBrandId, setActiveBrandIdState] = useState("bo-1");
  const [offlineMode, setOfflineMode] = useState(false);
  const [state, renderState] = useState<PersistedState>(DEFAULT_PERSISTED);
  const store = React.useRef(state);
  const setState = useCallback((update: React.SetStateAction<PersistedState>) => {
    store.current = typeof update === "function" ? update(store.current) : update;
    renderState(store.current);
  }, []);
  const latest = state.orders[0];
  const followId =
    scope !== "workspace" &&
    !scope.startsWith("/track/") &&
    latest &&
    !["completed", "cancelled"].includes(latest.status)
      ? latest.id
      : null;
  useEffect(() => {
    if (!followId) return;
    const controller = new AbortController();
    const poll = async () => {
      try {
        const res = await fetch("/api/store?track=" + encodeURIComponent(followId), {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) return;
        const order = (await res.json()).orders?.[0];
        if (order?.id === followId && !controller.signal.aborted)
          setState((prev) => ({ ...prev, orders: prev.orders.map((o) => (o.id === followId ? order : o)) }));
      } catch {
        /* Retry on the next tick. */
      }
    };
    const timer = setInterval(poll, 5000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [followId, setState]);
  const [currentCustomerId, setCurrentCustomerId] = useState<string | null>(null);

  const setActiveBrandId = useCallback(
    (id: string) => {
      if (authProfile && authProfile.role !== "super_admin" && authProfile.outletId) {
        return;
      }
      setActiveBrandIdState(id);
      try {
        localStorage.setItem(ACTIVE_BRAND_KEY, id);
      } catch {
        // ignore
      }
    },
    [authProfile],
  );

  const currentBrandOutlet = state.brandOutlets.find((b) => b.id === activeBrandId) || state.brandOutlets[0];
  const getMenuItemsForOutlet = useCallback(
    (id: string) => state.menuItems.filter((m) => m.outletId === id),
    [state.menuItems],
  );
  const queueKey = authProfile?.outletId ? "rk_pending_" + authProfile.id + "_" + authProfile.outletId : "";
  const syncOfflineOrders = useCallback(async () => {
    if (!queueKey || syncing.current || !navigator.onLine) return 0;
    syncing.current = true;
    let n = 0;
    try {
      for (const order of queued(queueKey)) {
        const saved = await sendTicket(order);
        localStorage.setItem(queueKey, JSON.stringify(queued(queueKey).filter((i) => i.id !== order.id)));
        setState((prev) => ({
          ...prev,
          orders: [saved, ...prev.orders.filter((i) => i.id !== saved.id && i.id !== order.id)],
        }));
        n++;
      }
      setOfflineMode(false);
    } catch {
      setWarning("Some orders are still queued. Check the connection and table status before retrying.");
    } finally {
      syncing.current = false;
    }
    return n;
  }, [queueKey, setState]);
  useEffect(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STOREFRONT_CUSTOMER_KEY);
    if (scope === "public") {
      setHydrated(true);
      return;
    }
    let stopped = false,
      busy = false,
      previousScope = "";
    let channel: ReturnType<ReturnType<typeof getSupabaseBrowserClient>["channel"]> | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      if (stopped || busy || !navigator.onLine) return;
      busy = true;
      try {
        if (scope === "workspace") {
          const response = await fetch("/api/auth/me", { cache: "no-store" });
          if (!response.ok) throw Error();
          const me = await response.json();
          if (stopped) return;
          if (!me.authenticated || me.access?.allowed === false) {
            setState(DEFAULT_PERSISTED);
            window.location.replace(me.authenticated ? "/subscription-expired" : "/login");
            return;
          }
          const profile: UserProfile = me.profile;
          if (previousScope && previousScope !== profile.id + ":" + profile.outletId) {
            location.reload();
            return;
          }
          previousScope = profile.id + ":" + profile.outletId;
          const db = await supabaseQueries.fetchAllState(profile.outletId || undefined);
          if (stopped) return;
          if (!db.brandOutlets) throw Error();
          setAuthProfile(profile);
          setOutletAccess(me.access);
          if (profile.outletId) setActiveBrandIdState(profile.outletId);
          const pending = profile.outletId ? queued("rk_pending_" + profile.id + "_" + profile.outletId) : [];
          const orders = [...pending, ...(db.orders || [])];
          setState({
            ...DEFAULT_PERSISTED,
            ...Object.fromEntries(Object.entries(db).filter(([, v]) => v != null)),
            orders,
            nextToken: orders.reduce((n, o) => Math.max(n, o.tokenNumber + 1), 1),
          });
          if (!channel && profile.outletId) {
            channel = getSupabaseBrowserClient()
              .channel("restaurant-" + profile.outletId)
              .on("postgres_changes", { event: "*", schema: "public" }, () => {
                clearTimeout(timer);
                timer = setTimeout(refresh, 350);
              })
              .subscribe();
          }
        } else {
          const [, section, val] = scope.split("/");
          const field =
            section === "r"
              ? "slug"
              : section === "track"
                ? "track"
                : section === "storefront"
                  ? "slug"
                  : "table";
          const identifier = val || new URLSearchParams(location.search).get(field) || "";
          const resp = await fetch(
            "/api/store?" + field + "=" + encodeURIComponent(decodeURIComponent(identifier)),
            { cache: "no-store" },
          );
          if (stopped) return;
          if (!resp.ok) {
            setState(DEFAULT_PERSISTED);
            setHydrated(true);
            return;
          }
          const data = await resp.json();
          if (stopped) return;
          setState({ ...DEFAULT_PERSISTED, ...data });
          setCurrentCustomerId(data.storefrontAccounts?.[0]?.id || null);
          setActiveBrandIdState(data.brandOutlets[0].id);
        }
        setHydrated(true);
      } catch {
        if (!stopped) setWarning("Unable to refresh. Check your connection.");
      } finally {
        busy = false;
      }
    };
    const error = () => {
      setWarning("Update was not saved. Check your permissions or connection.");
      void refresh();
    };
    void refresh();
    const interval =
      scope === "workspace" || scope.startsWith("/track/")
        ? setInterval(refresh, scope === "workspace" ? 30000 : 5000)
        : null;
    window.addEventListener("rk-sync-error", error);
    window.addEventListener("rk-refresh", refresh);
    window.addEventListener("online", refresh);
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (interval) clearInterval(interval);
      window.removeEventListener("rk-sync-error", error);
      window.removeEventListener("rk-refresh", refresh);
      window.removeEventListener("online", refresh);
      if (channel) void getSupabaseBrowserClient().removeChannel(channel);
    };
  }, [scope, setState]);
  useEffect(() => {
    if (!queueKey) return;
    const online = () => {
      void syncOfflineOrders();
    };
    const offline = () => setOfflineMode(true);
    if (!navigator.onLine) offline();
    else if (queued(queueKey).length) online();
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, [queueKey, syncOfflineOrders]);
  const toggleOfflineMode = () => setOfflineMode((v) => !v);
  function checkPortions(items: OrderItem[]) {
    const quantities = new Map<string,number>();
    for (const line of items) {
      const dish = state.menuItems.find(m=>m.id===line.menuItemId);
      if (!dish?.available) return line.name+" is not available.";
      const quantity = (quantities.get(dish.id) || 0)+line.quantity;
      if (dish.stockQuantity!=null && quantity>dish.stockQuantity)
        return dish.name+" has only "+dish.stockQuantity+" portions left.";
      quantities.set(dish.id,quantity);
    }
  }

  const createOrder = async (payload: CreateOrderPayload): Promise<Order | null> => {
    if (!currentBrandOutlet || submitting.current) return null;
    const unavailable = checkPortions(payload.items);
    if (unavailable) { alert(unavailable); return null; }
    submitting.current = true;
    const subtotal = payload.items.reduce((n, i) => n + i.quantity * i.price, 0);
    const discountAmount = payload.discountAmount || 0;
    const tax = Number((((subtotal - discountAmount) * (currentBrandOutlet.gstRate ?? 5)) / 200).toFixed(2));
    const packagingCharge = payload.packagingCharge ?? (payload.type === "dine-in" ? 0 : 20);
    const id = crypto.randomUUID();
    const order: Order = {
      ...payload,
      id,
      outletId: currentBrandOutlet.id,
      outletSlug: currentBrandOutlet.slug,
      subtotal,
      discountAmount,
      packagingCharge,
      cgst: tax,
      sgst: tax,
      total: Math.round(subtotal - discountAmount + tax * 2 + packagingCharge),
      orderNumber: "LOCAL-" + id.slice(0, 10),
      tokenNumber: state.nextToken,
      paymentMode: payload.paymentMode || "Unpaid",
      paymentStatus: payload.paymentStatus || "pending",
      status: "new",
      kotStatus: "pending",
      createdAt: Date.now(),
    };
    try {
      let saved = order;
      try {
        if (offlineMode || !navigator.onLine) throw new TypeError("Offline");
        saved = await sendTicket(order);
      } catch (err) {
        if (!(err instanceof TypeError) || !queueKey || payload.channel !== "POS") throw err;
        saved = { ...order, offlineQueued: true };
        localStorage.setItem(queueKey, JSON.stringify([...queued(queueKey), saved]));
        setWarning("Offline order queued on this device. Reconnect before clearing browser data.");
      }
      setState((prev) => ({
        ...prev,
        orders: [saved, ...prev.orders.filter((o) => o.id !== saved.id)],
        nextToken: saved.tokenNumber + 1,
        tables: prev.tables.map((t) =>
          t.id === saved.tableId && saved.status !== "completed"
            ? { ...t, activeOrderId: saved.id, status: "kot_sent" }
            : t,
        ),
      }));
      if (!saved.offlineQueued) window.dispatchEvent(new Event("rk-refresh"));
      return saved;
    } catch (e) {
      alert(e instanceof Error ? e.message : "Order was not saved");
      return null;
    } finally {
      submitting.current = false;
    }
  };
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
      const earnedPts = addedSpend > 0 ? 0 : 0;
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
            loyaltyPoints: existing.loyaltyPoints,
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
    [selectedOutletId],
  );

  async function changeBill(appendTo: string, items: OrderItem[], mergeFrom?: string,terminal:"Captain"|"POS"="Captain") {
    const order = store.current.orders.find((o) => o.id === appendTo);
    if (!order || submitting.current) return false;
    const unavailable = checkPortions(items);
    if (unavailable) { setWarning(unavailable); return false; }
    submitting.current = true;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          outletId: order.outletId,
          channel: mergeFrom ? "POS" : terminal,
          type: "dine-in",
          appendTo,
          mergeFrom,
          expected: order.subtotal,
          items,
        }),
      });
      if (!res.ok) {
        setWarning((await res.json()).error);
        return false;
      }
      return true;
    } catch {
      setWarning("Check the current bill before retrying.");
      return false;
    } finally {
      submitting.current = false;
      window.dispatchEvent(new Event("rk-refresh"));
    }
  }
  const appendItemsToOrder:PosContextType["appendItemsToOrder"] = (id,items,terminal) => changeBill(id, items,undefined,terminal);

  const recallKot = useCallback((orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, kotStatus: "preparing", status: "preparing" } : o,
      ),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateOrder(orderId, { kot_status: "preparing", status: "preparing" }));
    }
  }, []);

  const settleOrder: PosContextType["settleOrder"] = async (orderId, mode, discount) => {
    const current = store.current.orders.find((o) => o.id === orderId);
    if (!current) return null;
    if (current.offlineQueued || !navigator.onLine) {
      setWarning("Reconnect and sync this order before settling the table.");
      return null;
    }
    const { data, error } = await getSupabaseBrowserClient().rpc("settle_ticket", {
      ticket_id: orderId,
      expected_subtotal:current.subtotal,
      mode,
      discount: discount ?? current.discountAmount,
    });
    if (error || !data) {
      setWarning("Payment not recorded. Check order status before retrying.");
      return null;
    }
    const updated = { ...current, ...data } as Order;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === updated.id ? updated : o)),
      tables: prev.tables.map((t) =>
        t.activeOrderId === orderId
          ? { ...t, status: "free", activeOrderId: undefined, waiterCallPending: false }
          : t,
      ),
    }));
    return updated;
  };

  const cancelOrder = useCallback(
    (orderId: string, reason = "Customer request") => {
      let createdAlert: OwnerAlert | null = null;
      setState((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target) return prev;
        if (target.offlineQueued) {
          setWarning("Sync this order before cancelling.");
          return prev;
        }

        const updatedOrders = prev.orders.map((o) =>
          o.id === orderId ? { ...o, status: "cancelled" as const, kotStatus: "bumped" as const } : o,
        );

        const updatedTables = target.tableId
          ? prev.tables.map((t) =>
              t.id === target.tableId
                ? { ...t, status: "free" as const, activeOrderId: undefined, waiterCallPending: false }
                : t,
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
        if (!createdAlert) return;
        syncDb(supabaseQueries.updateOrder(orderId, { status: "cancelled", kot_status: "bumped" }));
        if (currentBrandOutlet) syncDb(supabaseQueries.insertOwnerAlert(createdAlert, currentBrandOutlet.id));
      }
    },
    [currentBrandOutlet],
  );

  const updateKotStatus = useCallback((orderId: string, kotStatus: Order["kotStatus"]) => {
    let resolvedStatus: Order["status"] =
      kotStatus === "preparing" ? "preparing" : kotStatus === "ready" ? "ready" : "served";
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        let status = o.status;
        if (kotStatus === "preparing") status = "preparing";
        if (kotStatus === "ready") status = "ready";
        if (kotStatus === "bumped") {
          status =
            o.type === "delivery" ? "out_for_delivery" : o.paymentStatus === "paid" ? "completed" : "served";
        }
        resolvedStatus = status;
        return {
          ...o,
          kotStatus,
          status,
          items:
            kotStatus === "ready" || kotStatus === "bumped"
              ? o.items.map((it) => ({ ...it, prepared: true }))
              : o.items,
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
          : o,
      ),
    }));
    if (supabaseQueries.isEnabled() && nextPrepared !== null) {
      syncDb(supabaseQueries.updateOrderItemPrepared(orderItemId, nextPrepared));
    }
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

  const callWaiter = useCallback(
    (tableId: string) => {
      if (scope !== "workspace") {
        void shop("waiter", { tableId }).then((r) => {
          if (!r.ok) setWarning(r.error);
        });
        return;
      }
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
        if (createdAlert && currentBrandOutlet)
          syncDb(supabaseQueries.insertOwnerAlert(createdAlert, currentBrandOutlet.id));
      }
    },
    [currentBrandOutlet, scope],
  );

  const clearWaiterCall = useCallback((tableId: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === tableId ? { ...t, waiterCallPending: false } : t)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateTable(tableId, { waiter_call_pending: false }));
    }
  }, []);

  async function mergeTables(source: string, target: string) {
    const orderId = (table: string) => store.current.tables.find((t) => t.id === table)?.activeOrderId;
    const from = orderId(source),
      to = orderId(target);
    return from && to && from !== to ? changeBill(to, [], from) : false;
  }

  // Owner Back Office
  const saveGroup = async (name: string, parentId?: string) => {
    if (!currentBrandOutlet) throw Error("No active outlet");
    const group = await supabaseQueries.createMenuGroup(currentBrandOutlet.id, name, parentId);
    setState(prev => ({
      ...prev, menuGroups: [...prev.menuGroups.filter(g => g.id !== group.id), group],
    }));
    return group;
  };

  const saveDish = async (dish: MenuItem) => {
    if (!currentBrandOutlet || currentBrandOutlet.id !== dish.outletId) throw Error("Outlet changed");
    const rows = await supabaseQueries.insertMenuItem(dish);
    if (!Array.isArray(rows) || rows.length !== 1) throw Error("Dish not saved");
    const saved = { ...dish, stockQuantity: rows[0].stock_quantity };
    setState(prev => ({ ...prev, menuItems: [saved, ...prev.menuItems.filter(m => m.id !== dish.id)] }));
  };

  const setMenuStock = async (item: MenuItem, quantity: number | null) => {
    if (!currentBrandOutlet || item.outletId !== currentBrandOutlet.id || item.stockQuantity === undefined)
      throw Error("Stock unavailable");
    const rows = await supabaseQueries.setMenuStock(item, quantity);
    if (rows?.length !== 1 || rows[0].stock_quantity !== quantity) {
      window.dispatchEvent(new Event("rk-refresh"));
      throw Error("Stock changed");
    }
    setState(prev => ({
      ...prev, menuItems: prev.menuItems.map(m => m.id === item.id ? { ...m, stockQuantity: quantity } : m),
    }));
  };

  const toggleMenuItemAvailability = async (itemId: string) => {
    const item = state.menuItems.find(m => m.id === itemId && m.outletId === currentBrandOutlet?.id);
    if (!item) throw Error("Dish unavailable");
    const available = !item.available;
    const rows = await supabaseQueries.setMenuAvailability(itemId, available);
    if (!Array.isArray(rows) || rows.length !== 1) throw Error("Stock not saved");
    setState(prev => ({
      ...prev, menuItems: prev.menuItems.map(m => m.id === itemId ? { ...m, available } : m),
    }));
  };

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
    [activeBrandId],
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
      menuItems: prev.menuItems.map((m) => (m.id === itemId ? { ...m, price, channelPrices } : m)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateMenuItemPrice(itemId, price, channelPrices));
    }
  }, []);

  const addTable = useCallback(
    (table: Omit<DiningTable, "id" | "status">) => {
      const created: DiningTable = {
        ...table,
        outletId: activeBrandId,
        id: crypto.randomUUID(),
        status: "free",
      };
      setState((prev) => ({
        ...prev,
        tables: [...prev.tables, created],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertTable(created, activeBrandId));
      }
    },
    [activeBrandId],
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
      const created: WastageLog = {
        ...entry,
        outletId: activeBrandId,
        id: `wst-${Date.now()}`,
        date: "Just now",
      };
      setState((prev) => ({
        ...prev,
        wastage: [created, ...prev.wastage],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertWastage(created, activeBrandId));
      }
    },
    [activeBrandId],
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
      const created: Coupon = { ...coupon, outletId: activeBrandId, id: `cp-${Date.now()}`, usageCount: 0 };
      setState((prev) => ({
        ...prev,
        coupons: [created, ...prev.coupons],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertCoupon(created, activeBrandId));
      }
    },
    [activeBrandId],
  );

  const addStaff = useCallback(
    (member: Omit<StaffMember, "id">) => {
      const created: StaffMember = { ...member, outletId: activeBrandId, id: `st-${Date.now()}` };
      setState((prev) => ({
        ...prev,
        staff: [created, ...prev.staff],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertStaff(created, activeBrandId));
      }
    },
    [activeBrandId],
  );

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
  const markOutletInvoicePaid = async (outletId: string, _mode?: string, reference?: string) => {
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ manual: true, outletId, reference }),
    });
    if (!res.ok) {
      alert((await res.json()).error);
      return false;
    }
    window.location.reload();
    return true;
  };
  const toggleBrandOutletStatus = useCallback((outletId: string) => {
    let nextStatusToSync: BrandOutlet["status"] = "active";
    let logToSync: AuditLog | null = null;
    setState((prev) => {
      const target = prev.brandOutlets.find((b) => b.id === outletId);
      const nextStatus: BrandOutlet["status"] =
        target?.status === "suspended" ? (target.subscriptionEndsAt ? "active" : "trial") : "suspended";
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
        outletId: ticket.outletId || activeBrandId,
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
        syncDb(supabaseQueries.createSupportTicket(created, activeBrandId));
      }
      return created;
    },
    [activeBrandId],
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

  const currentStorefrontCustomer = state.storefrontAccounts.find((a) => a.id === currentCustomerId) || null;

  async function shop(action: string, values: object = {}) {
    try {
      const res = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, action, outletId: currentBrandOutlet?.id }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      return data;
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Request failed" };
    }
  }
  async function authenticate(action: string, values: object) {
    const result = await shop(action, values);
    if (result.ok) {
      setCurrentCustomerId(result.account.id);
      setState((prev) => ({ ...prev, storefrontAccounts: [result.account] }));
      window.dispatchEvent(new Event("rk-refresh"));
    }
    return result;
  }
  const registerStorefrontCustomer: PosContextType["registerStorefrontCustomer"] = (values) =>
    authenticate("register", values);
  const loginStorefrontCustomer = (identifier: string, password: string) =>
    authenticate("login", { identifier, password });
  const logoutStorefrontCustomer = async () => {
    const result = await shop("logout");
    if (result.ok) location.reload();
    else setWarning(result.error);
  };
  const updateStorefrontAddress = async (address: string) => {
    const result = await shop("address", { address });
    if (!result.ok) setWarning(result.error);
  };
  const createReservation: PosContextType["createReservation"] = async (payload) => {
    const result = await shop("reserve", payload);
    if (!result.id) {
      alert(result.error);
      return null;
    }
    setState((prev) => ({ ...prev, reservations: [result, ...prev.reservations] }));
    return result;
  };

  const updateReservationStatus = useCallback((reservationId: string, status: TableReservation["status"]) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) => (r.id === reservationId ? { ...r, status } : r)),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.updateReservationStatus(reservationId, status));
    }
  }, []);

  const updatePlatformSettings = useCallback((patch: Partial<PlatformSettings>) => {
    let updatedSettings: PlatformSettings | null = null;
    setState((prev) => {
      updatedSettings = { ...prev.platformSettings, ...patch, id: "global" };
      return { ...prev, platformSettings: updatedSettings };
    });
    if (supabaseQueries.isEnabled() && updatedSettings) {
      syncDb(supabaseQueries.upsertPlatformSettings(updatedSettings));
    }
  }, []);

  const togglePlatformService = useCallback((serviceId: string) => {
    let updatedSettings: PlatformSettings | null = null;
    setState((prev) => {
      const nextServices = prev.platformSettings.services.map((s) =>
        s.id === serviceId ? { ...s, enabled: !s.enabled } : s,
      );
      updatedSettings = { ...prev.platformSettings, id: "global", services: nextServices };
      return { ...prev, platformSettings: updatedSettings };
    });
    if (supabaseQueries.isEnabled() && updatedSettings) {
      syncDb(supabaseQueries.upsertPlatformSettings(updatedSettings));
    }
  }, []);

  const addPlatformAnnouncement = useCallback(
    (item: Omit<PlatformAnnouncement, "id" | "createdAt" | "active">): PlatformAnnouncement => {
      const created: PlatformAnnouncement = {
        ...item,
        id: `ann-${Date.now()}`,
        createdAt: "Just now",
        active: true,
      };
      setState((prev) => ({
        ...prev,
        platformAnnouncements: [created, ...prev.platformAnnouncements],
      }));
      if (supabaseQueries.isEnabled()) {
        syncDb(supabaseQueries.insertPlatformAnnouncement(created));
      }
      return created;
    },
    [],
  );

  const deletePlatformAnnouncement = useCallback((announcementId: string) => {
    setState((prev) => ({
      ...prev,
      platformAnnouncements: prev.platformAnnouncements.filter((a) => a.id !== announcementId),
    }));
    if (supabaseQueries.isEnabled()) {
      syncDb(supabaseQueries.deletePlatformAnnouncement(announcementId));
    }
  }, []);

  // Strict per-restaurant tenant isolation for non-super-admin sessions
  const isTenantScoped = Boolean(authProfile && authProfile.role !== "super_admin" && authProfile.outletId);
  const scopedOutletId = isTenantScoped ? authProfile!.outletId! : null;
  const scopedOutletSlug = scopedOutletId
    ? state.brandOutlets.find((b) => b.id === scopedOutletId)?.slug
    : null;

  const matchOutlet = <T extends { outletId?: string }>(rows: T[]) =>
    scopedOutletId ? rows.filter((r) => (r.outletId || "bo-1") === scopedOutletId) : rows;

  const scopedBrandOutlets = scopedOutletId
    ? state.brandOutlets.filter((b) => b.id === scopedOutletId)
    : state.brandOutlets;
  const scopedStorefrontAccounts = scopedOutletSlug
    ? state.storefrontAccounts.filter((a) => !a.outletSlug || a.outletSlug === scopedOutletSlug)
    : state.storefrontAccounts;

  return (
    <PosContext.Provider
      value={{
        hydrated,
        authProfile,
        outletAccess,
        selectedOutletId,
        setSelectedOutletId,
        activeBrandId,
        setActiveBrandId,
        currentBrandOutlet,
        getMenuItemsForOutlet,
        offlineMode,
        toggleOfflineMode,
        syncOfflineOrders,
        categories: state.menuGroups.filter(g => !g.parentId && (!g.outletId || g.outletId === currentBrandOutlet?.id)),
        subcategories: state.menuGroups.filter(g => g.parentId && g.outletId === currentBrandOutlet?.id),
        menuSetup: state.menuSetup,
        menuItems: getMenuItemsForOutlet(scopedOutletId || currentBrandOutlet?.id || "bo-1"),
        tables: matchOutlet(state.tables),
        orders: matchOutlet(state.orders),
        inventory: matchOutlet(state.inventory),
        wastage: matchOutlet(state.wastage),
        staff: matchOutlet(state.staff),
        customers: matchOutlet(state.customers),
        coupons: matchOutlet(state.coupons),
        brandOutlets: scopedBrandOutlets,
        demoLeads: isTenantScoped ? [] : state.demoLeads,
        tickets: matchOutlet(state.tickets),
        auditLogs: isTenantScoped ? [] : state.auditLogs,
        ownerAlerts: matchOutlet(state.ownerAlerts),
        storefrontAccounts: scopedStorefrontAccounts,
        currentStorefrontCustomer,
        reservations: matchOutlet(state.reservations),
        platformAdmins: state.platformAdmins,

        platformSettings: state.platformSettings,
        platformAnnouncements: state.platformAnnouncements,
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
        requestTableBill,
        callWaiter,
        clearWaiterCall,
        mergeTables,

        upsertCustomer,
        saveGroup,
        saveDish,
        setMenuStock,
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
        toggleBrandOutletStatus,
        markOutletInvoicePaid,
        toggleOutletAddon,
        toggleOnboardingStep,
        addDemoLead,
        updateLeadStatus,
        addSupportTicket,
        replySupportTicket,
        updateTicketStatus,
        updatePlatformSettings,
        togglePlatformService,
        addPlatformAnnouncement,
        deletePlatformAnnouncement,
        resetDemoData,
      }}
    >
      {warning && (
        <button
          role="alert"
          onClick={() => setWarning("")}
          className="fixed z-[999] bottom-5 left-4 max-w-xs p-4 rounded-xl bg-amber-100 shadow text-sm text-amber-950"
        >
          {warning} ×
        </button>
      )}
      {scope !== "public" && !hydrated ? (
        <div className="min-h-screen grid place-items-center">Connecting…</div>
      ) : (
        children
      )}
    </PosContext.Provider>
  );
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error("usePos must be used within PosProvider");
  return ctx;
}
