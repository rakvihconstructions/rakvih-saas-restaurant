import { supabaseRest, isSupabaseConfigured } from "./client";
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
  OrderItem,
  OwnerAlert,
  PlatformAdmin,
  PlatformAnnouncement,
  PlatformSettings,
  StaffMember,
  StorefrontAccount,
  SupportTicket,
  TableReservation,
  WastageLog,
  WebsiteConfig,
} from "@/types/pos";

/**
 * Complete Supabase Query Repository
 * Every table, column, and operation matches `supabase/schema.sql` 1-to-1.
 */

// --- Row Mappers (DB snake_case -> App camelCase) ---
/* eslint-disable @typescript-eslint/no-explicit-any */
export function mapBrandOutlet(r: any): BrandOutlet {
  return {
    id: r.id,
    brandName: r.brand_name,
    outletName: r.outlet_name,
    slug: r.slug,
    workspaceKey: r.workspace_key || undefined,
    customDomain: r.custom_domain || "",
    ownerEmail: r.owner_email || undefined,
    theme: (r.theme || "crimson") as BrandTheme,
    tagline: r.tagline || undefined,
    heroImage: r.hero_image || undefined,
    websiteConfig:
      r.website_config && Object.keys(r.website_config).length > 0
        ? (r.website_config as WebsiteConfig)
        : undefined,
    city: r.city,
    outletType: r.outlet_type,
    plan: r.plan,
    status: r.status,
    renewalDate: r.renewal_date,
    trialEndsAt: r.trial_ends_at || undefined,
    subscriptionEndsAt: r.subscription_ends_at || undefined,
    gstin:r.gstin, fssai:r.fssai, gstRate:Number(r.gst_rate ?? 5), billingCycle:r.billing_cycle,
    annualFee: Number(r.annual_fee ?? 0),
    paymentStatus: r.payment_status,
    addons: Array.isArray(r.addons) ? r.addons : [],
    onboardingSteps: Array.isArray(r.onboarding_steps) ? r.onboarding_steps : [],
  };
}

// Keep large menus complete when PostgREST limits a single response.
export async function readPages<T>(table: string, query: string) {
  const rows: T[] = [];
  for (;;) {
    const page = await supabaseRest<T[]>(table, { query: query + "&limit=500&offset=" + rows.length });
    if (!page) throw Error("Database unavailable");
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

type BillRow = {id:string;sync_revision:string};
type BillCache = Map<string,BillRow>;
async function readBills(cache:BillCache, outlet:string, owner:boolean, section:string) {
  const history=["orders","customers","reports","operations"].includes(section);
  const filter=!owner || history ? "" : section==="dashboard"
    ? "&or=(created_at_ms.gte."+ (Date.now()-31*86400000)+",status.not.in.(completed,cancelled))"
    : "&status=not.in.(completed,cancelled)";
  const query="order=created_at_ms.desc,id.desc"+outlet+filter;
  const fields="select=*,order_items(*)"+(owner && ["dashboard","reports"].includes(section)?",order_refunds(amount)":"");
  // The map belongs to one authenticated workspace. Drop removed or inaccessible rows.
  const listing=cache.size ? await readPages<BillRow>("orders","select=id,sync_revision&"+query) : null;
  const changed=listing?.filter(row=>cache.get(row.id)?.sync_revision!==row.sync_revision);
  if(!listing || !changed || changed.length>100){
    const rows=await readPages<BillRow>("orders",fields+"&"+query);
    cache.clear();
    for(const row of rows) if(row.sync_revision)cache.set(row.id,row);
    return rows;
  }
  const next:BillCache=new Map();
  for(const row of listing){
    const prev=cache.get(row.id);
    if(prev && prev.sync_revision===row.sync_revision)next.set(row.id,prev);
  }
  for(let i=0;i<changed.length;i+=25){
    const ids=changed.slice(i,i+25).map(r=>encodeURIComponent(JSON.stringify(r.id))).join(",");
    const rows=await readPages<BillRow>("orders",fields+"&"+query+"&id=in.("+ids+")");
    for(const row of rows)next.set(row.id,row);
  }
  cache.clear();
  for(const row of listing){
    const updated=next.get(row.id);
    if(updated)cache.set(row.id,updated);
  }
  return Array.from(cache.values());
}

interface MenuGroupRow {
  id: string;
  name: string;
  icon: string;
  parent_id?: string | null;
  outlet_id?: string | null;
}

export function mapMenuGroup(row: MenuGroupRow): MenuCategory {
  return { id: row.id, name: row.name, icon: row.icon,
    parentId: row.parent_id ?? undefined, outletId: row.outlet_id ?? undefined };
}

export function mapMenuItem(r: any): MenuItem {
  return {
    id: r.id,
    outletId: r.outlet_id,
    sku: r.sku || undefined,
    barcode: r.barcode || undefined,
    name: r.name,
    categoryId: r.category_id,
    subcategoryId: r.subcategory_id ?? undefined,
    stockQuantity: r.stock_quantity,
    description: r.description || "",
    price: Number(r.price),
    channelPrices: r.channel_prices || {
      dineIn: Number(r.price),
      takeaway: Number(r.price),
      swiggy: Math.round(Number(r.price) * 1.12),
      zomato: Math.round(Number(r.price) * 1.12),
    },
    vegType: r.veg_type,
    image: r.image || "",
    station: r.station,
    variants: Array.isArray(r.variants) ? r.variants : [],
    addons: Array.isArray(r.addons) ? r.addons : [],
    available: Boolean(r.available),
    bestseller: Boolean(r.bestseller),
    prepTimeMins: Number(r.prep_time_mins ?? 12),
    recipeSummary: r.recipe_summary || undefined,
  };
}

export function mapTable(r: any): DiningTable {
  return {
    id: r.id,
    outletId: r.outlet_id || "bo-1",
    number: r.table_number,
    section: r.section,
    seats: Number(r.seats),
    status: r.status,
    activeOrderId: r.active_order_id || undefined,
    waiterName: r.waiter_name || undefined,
    waiterCallPending: Boolean(r.waiter_call_pending),
  };
}

function mapOrderItem(r: any): OrderItem {
  return {
    id: r.id,
    menuItemId: r.menu_item_id || "",
    name: r.name,
    price: Number(r.price),
    quantity: Number(r.quantity),
    vegType: r.veg_type,
    station: r.station,
    variantName: r.variant_name || undefined,
    addonNames: Array.isArray(r.addon_names) ? r.addon_names : undefined,
    notes: r.notes || undefined,
    prepared: Boolean(r.prepared),
  };
}

export function mapOrder(r: any): Order {
  return {
    id: r.id,
    orderNumber: r.order_number,
    refunded: (r.order_refunds || []).reduce((sum:number,row:{amount:number})=>sum+Number(row.amount),0),
    tokenNumber: Number(r.token_number),
    type: r.order_type,
    channel: r.channel,
    outletId: r.outlet_id,
    outletSlug: r.outlet_slug || undefined,
    tableId: r.table_id || undefined,
    tableNumber: r.table_number || undefined,
    customerName: r.customer_name || "Walk-in Guest",
    customerPhone: r.customer_phone || undefined,
    customerEmail: r.customer_email || undefined,
    deliveryAddress: r.delivery_address || undefined,
    items: Array.isArray(r.order_items) ? r.order_items.map(mapOrderItem) : [],
    subtotal: Number(r.subtotal),
    discountAmount: Number(r.discount_amount),
    discountLabel: r.discount_label || undefined,
    cgst: Number(r.cgst),
    sgst: Number(r.sgst),
    packagingCharge: Number(r.packaging_charge),
    total: Number(r.total),
    paymentMode: r.payment_mode,
    paymentStatus: r.payment_status,
    status: r.status,
    kotStatus: r.kot_status,

    riderCheckedIn: Boolean(r.rider_checked_in),
    createdAt: Number(r.created_at_ms || Date.now()),
    offlineQueued: Boolean(r.offline_queued),
  };
}

function mapInventory(r: any): InventoryItem {
  return {
    id: r.id,
    outletId: r.outlet_id || "bo-1",
    name: r.name,
    category: r.category,
    unit: r.unit,
    currentStock: Number(r.current_stock),
    minThreshold: Number(r.min_threshold),
    costPerUnit: Number(r.cost_per_unit),
    vendorName: r.vendor_name || "",
    lastUpdated: r.last_updated || "Just now",
  };
}

function mapWastage(r: any): WastageLog {
  return {
    id: r.id,
    outletId: r.outlet_id || "bo-1",
    itemName: r.item_name,
    quantity: Number(r.quantity),
    unit: r.unit,
    reason: r.reason,
    costImpact: Number(r.cost_impact),
    date: r.date_label || "Just now",
  };
}

function mapStaff(r: any): StaffMember {
  return {
    id: r.id,authUserId:r.auth_user_id,
    outletId: r.outlet_id || "bo-1",
    name: r.name,
    role: r.role,
    outlet: r.outlet,
    phone: r.phone || "",
    active: Boolean(r.active),
    permissions: Array.isArray(r.permissions) ? r.permissions : [],
  };
}

function mapCustomer(r: any): CustomerRecord {
  return {
    id: r.id,
    outletId: r.outlet_id,
    outletSlug: r.outlet_slug || undefined,
    source: r.source || "POS",
    name: r.name,
    phone: r.phone,
    email: r.email || "",
    visits: Number(r.visits),
    totalSpent: Number(r.total_spent),
    loyaltyPoints: Number(r.loyalty_points),
    tier: r.tier,
    lastVisit: r.last_visit || "Just now",
  };
}

export function mapCoupon(r: any): Coupon {
  return {
    id: r.id,
    outletId: r.outlet_id || "bo-1",
    code: r.code,
    description: r.description || "",
    type: r.discount_type,
    value: Number(r.value),
    minOrder: Number(r.min_order),
    active: Boolean(r.active),
    usageCount: Number(r.usage_count),expiresAt:r.expires_at,maxUses:r.max_uses,perAccountLimit:r.per_account_limit,
  };
}

function mapDemoLead(r: any): DemoLead {
  return {
    id: r.id,
    name: r.name,
    restaurantName: r.restaurant_name,
    phone: r.phone,
    email: r.email || "",
    city: r.city || "",
    outletCount: r.outlet_count || "1 Outlet",
    outletType: r.outlet_type || "Fine Dine",
    status: r.status,
    createdAt: r.created_label || "Just now",
  };
}

function mapTicket(r: any): SupportTicket {
  return {
    id: r.id,
    outletId: r.outlet_id,
    outletName: r.outlet_name,
    subject: r.subject,
    category: r.category,
    priority: r.priority,
    status: r.status,
    createdAt: r.created_label || "Just now",
    messages: Array.isArray(r.messages) ? r.messages : [],
  };
}

function mapAuditLog(r: any): AuditLog {
  return {
    id: r.id,
    actor: r.actor,
    action: r.action,
    target: r.target,
    timestamp: r.timestamp_label || "Just now",
  };
}

function mapOwnerAlert(r: any): OwnerAlert {
  return {
    id: r.id,
    outletId: r.outlet_id || "bo-1",
    type: r.alert_type,
    title: r.title,
    detail: r.detail,
    time: r.time_label || "Just now",
    severity: r.severity,
  };
}

export function mapStorefrontAccount(r: any): StorefrontAccount {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email || "",

    address: r.address || "",
    outletSlug: r.outlet_slug || undefined,
    createdAt: r.created_label || "Just now",
  };
}

export function mapReservation(r: any): TableReservation {
  return {assignedTableId:r.assigned_table_id,
    id: r.id,
    outletId: r.outlet_id,
    outletSlug: r.outlet_slug,
    guestName: r.guest_name,
    guestPhone: r.guest_phone,
    guestEmail: r.guest_email || undefined,
    partySize: Number(r.party_size),
    date: r.reservation_date,
    timeSlot: r.time_slot,
    seatingPreference: r.seating_preference,
    specialRequests: r.special_requests || undefined,
    status: r.status,
    createdAt: r.created_label || "Just now",
  };
}

function mapPlatformAdmin(r: any): PlatformAdmin {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    workspaceKey: r.workspace_key,
    active: Boolean(r.active),
    lastLogin: r.last_login_label || "Never",
  };
}

function mapPlatformSettings(r: any): PlatformSettings {
  return {
    id: r.id || "global",
    defaultGst: r.default_gst || "5% GST (2.5% CGST + 2.5% SGST)",
    graceDays: Number(r.grace_days ?? 7),
    autoSuspend: Boolean(r.auto_suspend),
    services: Array.isArray(r.services) ? r.services : [],
  };
}

function mapPlatformAnnouncement(r: any): PlatformAnnouncement {
  return {
    id: r.id,
    title: r.title,
    body: r.body,
    audience: r.audience,
    active: Boolean(r.active),
    createdAt: r.created_label || "Just now",
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export const supabaseQueries = {
  isEnabled: isSupabaseConfigured,

  // --- FULL HYDRATION ON BOOT (Scoped to outletId for non-super-admins) ---
  async fetchAllState(scopedOutletId: string | undefined, path: string, bills: BillCache) {
    const platform=path.startsWith("/super-admin");
    const owner=path==="/owner" || path.startsWith("/owner/");
    const section=path.split("/")[2] || "dashboard";
    const forOwner=(...pages:string[])=>!platform && (!owner || pages.includes(section));
    const forAdmin=(...pages:string[])=>platform && pages.includes(section);
    const outletFilter = scopedOutletId
      ? `&outlet_id=eq.${encodeURIComponent(scopedOutletId)}`
      : "";
    const brandFilter = scopedOutletId
      ? `&id=eq.${encodeURIComponent(scopedOutletId)}`
      : "";

    const [
      brandOutletsRaw,
      menuItemsRaw,
      groupRows,
      tablesRaw,
      ordersRaw,
      inventoryRaw,
      wastageRaw,
      staffRaw,
      customersRaw,
      couponsRaw,
      demoLeadsRaw,
      ticketsRaw,
      auditLogsRaw,
      ownerAlertsRaw,

      reservationsRaw,
      platformAdminsRaw,
      platformSettingsRaw,
      platformAnnouncementsRaw,
    ] = await Promise.all([
      readPages<unknown>("brand_outlets", `order=created_at.asc,id.asc${brandFilter}`),
      forOwner("menu","dashboard","operations","settings") ? readPages<unknown>("menu_items", `order=created_at.desc,id.asc${outletFilter}`) : [],
      forOwner("menu","dashboard","operations","settings") ? readPages<MenuGroupRow>("menu_categories", "order=sort_order.asc,name.asc,id.asc") : [],
      forOwner("tables","operations") ? readPages<unknown>("dining_tables", `order=table_number.asc,id.asc${outletFilter}`) : [],
      platform ? [] : readBills(bills,outletFilter,owner,section),
      !platform ? readPages<unknown>("inventory_items", `order=name.asc,id.asc${outletFilter}`) : [],
      forOwner("inventory") ? readPages<unknown>("wastage_logs", `order=created_at.desc,id.asc${outletFilter}`) : [],
      forOwner("staff") ? readPages<unknown>("staff_members", `order=created_at.asc,id.asc${outletFilter}`) : [],
      forOwner("dashboard","customers") ? readPages<unknown>("customers", `order=total_spent.desc,id.asc${outletFilter}`) : [],
      forOwner("coupons") ? readPages<unknown>("coupons", `order=created_at.asc,id.asc${outletFilter}`) : [],
      platform ? readPages<unknown>("demo_leads", "order=created_at.desc,id.asc") : [],
      platform || forOwner("support","plan","settings") ? readPages<unknown>("support_tickets", `order=created_at.desc,id.asc${outletFilter}`) : [],
      forAdmin("audit-logs") ? readPages<unknown>("audit_logs", "order=created_at.desc,id.asc") : [],
      !platform ? supabaseRest<unknown[]>("owner_alerts", { query: `order=created_at.desc&limit=30${outletFilter}` }) : [],

      !platform ? readPages<unknown>("table_reservations", `order=created_at.desc,id.asc${outletFilter}`) : [],
      forAdmin("settings") ? readPages<unknown>("platform_admins", "order=created_at.asc,id.asc") : [],
      platform ? supabaseRest<unknown[]>("platform_settings", { query: "id=eq.global" }) : [],
      forAdmin("announcements") || forOwner("dashboard") ? readPages<unknown>("platform_announcements", "order=created_at.desc,id.asc") : [],
    ]);

    return {
      brandOutlets: brandOutletsRaw?.map(mapBrandOutlet),
      menuItems: menuItemsRaw?.map(mapMenuItem),
      menuGroups: groupRows?.length ? groupRows.map(mapMenuGroup) : undefined,
      menuSetup: !groupRows || !menuItemsRaw ? "error" as const :
        groupRows[0] && "parent_id" in groupRows[0] && "outlet_id" in groupRows[0] ? "ready" as const : "legacy" as const,
      tables: tablesRaw?.map(mapTable),
      orders: ordersRaw?.map(mapOrder),
      inventory: inventoryRaw?.map(mapInventory),
      wastage: wastageRaw?.map(mapWastage),
      staff: staffRaw?.map(mapStaff),
      customers: customersRaw?.map(mapCustomer),
      coupons: couponsRaw?.map(mapCoupon),
      demoLeads: demoLeadsRaw?.map(mapDemoLead),
      tickets: ticketsRaw?.map(mapTicket),
      auditLogs: auditLogsRaw?.map(mapAuditLog),
      ownerAlerts: ownerAlertsRaw?.map(mapOwnerAlert),
      storefrontAccounts: [] as StorefrontAccount[],
      reservations: reservationsRaw?.map(mapReservation),
      platformAdmins: platformAdminsRaw?.map(mapPlatformAdmin),
      platformSettings: platformSettingsRaw?.[0] ? mapPlatformSettings(platformSettingsRaw[0]) : undefined,
      platformAnnouncements: platformAnnouncementsRaw?.map(mapPlatformAnnouncement),
    };
  },

  // --- BRAND OUTLETS ---
  async insertBrandOutlet(outlet: BrandOutlet) {
    return supabaseRest("brand_outlets", {
      method: "POST",
      preferMerge: true,
      body: {
        id: outlet.id,
        brand_name: outlet.brandName,
        outlet_name: outlet.outletName,
        slug: outlet.slug,
        workspace_key: outlet.workspaceKey || null,
        custom_domain: outlet.customDomain || "",
        owner_email: outlet.ownerEmail || null,
        theme: outlet.theme || "crimson",
        tagline: outlet.tagline || null,
        hero_image: outlet.heroImage || null,
        website_config: outlet.websiteConfig || {},
        city: outlet.city,
        outlet_type: outlet.outletType,
        plan: outlet.plan,
        status: outlet.status,
        renewal_date: outlet.renewalDate,
        trial_ends_at: outlet.trialEndsAt || null,
        subscription_ends_at: outlet.subscriptionEndsAt || null,
        annual_fee: outlet.annualFee,
        payment_status: outlet.paymentStatus,
        addons: outlet.addons,
        onboarding_steps: outlet.onboardingSteps,
      },
    });
  },

  async updateBrandOutlet(
    outletId: string,
    patch: Record<string, unknown>
  ) {
    return supabaseRest("brand_outlets", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(outletId)}`,
      body: patch,
    });
  },

  // --- MENU ---
  async createMenuGroup(outletId: string, name: string, parentId?: string) {
    const rows = await supabaseRest<MenuGroupRow[]>("menu_categories", {
      method: "POST",
      body: { id: crypto.randomUUID(), name, outlet_id: outletId, parent_id: parentId || null, sort_order: 100 },
    });
    if (!rows?.[0]) throw Error("Missing saved category");
    return mapMenuGroup(rows[0]);
  },

  async insertMenuItem(item: MenuItem) {
    return supabaseRest("menu_items", {
      method: "POST",
      preferMerge: true,
      body: {
        id: item.id,
        outlet_id: item.outletId || "bo-1",
        category_id: item.categoryId,
        ...(item.subcategoryId !== undefined ? { subcategory_id: item.subcategoryId || null } : {}),
        sku: item.sku || null,
        barcode: item.barcode || null,
        name: item.name,
        description: item.description || "",
        price: item.price,
        channel_prices: item.channelPrices,
        veg_type: item.vegType,
        image: item.image || "",
        station: item.station,
        variants: item.variants,
        addons: item.addons,
        available: item.available,
        bestseller: Boolean(item.bestseller),
        prep_time_mins: item.prepTimeMins,
        recipe_summary: item.recipeSummary || null,
      },
    });
  },

  async setMenuStock(item: MenuItem, quantity: number | null) {
    const expected = item.stockQuantity === null ? "is.null" : "eq." + item.stockQuantity;
    return supabaseRest<{ id: string; stock_quantity: number | null }[]>("menu_items", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(item.id)}&outlet_id=eq.${encodeURIComponent(item.outletId!)}&stock_quantity=${expected}&select=id,stock_quantity`,
      body: { stock_quantity: quantity },
    });
  },

  async setMenuAvailability(itemId: string, available: boolean) {
    return supabaseRest("menu_items", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(itemId)}`,
      body: { available },
    });
  },

  async updateMenuItemPrice(itemId: string, price: number, channelPrices: MenuItem["channelPrices"]) {
    return supabaseRest("menu_items", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(itemId)}`,
      body: { price, channel_prices: channelPrices },
    });
  },

  // --- TABLES ---
  async insertTable(table: DiningTable, outletId = "bo-1") {
    return supabaseRest("dining_tables", {
      method: "POST",
      preferMerge: true,
      body: {
        id: table.id,
        outlet_id: outletId,
        table_number: table.number,
        section: table.section,
        seats: table.seats,
        status: table.status,
        active_order_id: table.activeOrderId || null,
        waiter_name: table.waiterName || null,
        waiter_call_pending: Boolean(table.waiterCallPending),
      },
    });
  },

  async updateTable(tableId: string, patch: Record<string, unknown>) {
    return supabaseRest("dining_tables", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(tableId)}`,
      body: patch,
    });
  },

  // --- ORDERS & ORDER ITEMS ---
  async updateOrder(orderId: string, patch: Record<string, unknown>) {
    return supabaseRest("orders", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(orderId)}`,
      body: patch,
    });
  },

  async updateOrderItemPrepared(orderItemId: string, prepared: boolean) {
    return supabaseRest("order_items", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(orderItemId)}`,
      body: { prepared },
    });
  },

  async markOrderItemsPreparedByOrder(orderId: string, prepared: boolean) {
    return supabaseRest("order_items", {
      method: "PATCH",
      query: `order_id=eq.${encodeURIComponent(orderId)}`,
      body: { prepared },
    });
  },

  // --- CUSTOMERS ---
  async upsertCustomer(customer: CustomerRecord) {
    return supabaseRest("customers", {
      method: "POST",
      preferMerge: true,
      body: {
        id: customer.id,
        outlet_id: customer.outletId || "bo-1",
        outlet_slug: customer.outletSlug || "spice-route",
        source: customer.source || "POS",
        name: customer.name,
        phone: customer.phone,
        email: customer.email || "",
        visits: customer.visits,
        total_spent: customer.totalSpent,
        loyalty_points: customer.loyaltyPoints,
        tier: customer.tier,
        last_visit: customer.lastVisit || "Just now",
        updated_at: new Date().toISOString(),
      },
    });
  },

  // --- INVENTORY & WASTAGE ---
  async updateInventoryStock(itemId: string, currentStock: number) {
    return supabaseRest("inventory_items", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(itemId)}`,
      body: {
        current_stock: currentStock,
        last_updated: "Just now",
        updated_at: new Date().toISOString(),
      },
    });
  },

  async insertWastage(entry: WastageLog, outletId = "bo-1") {
    return supabaseRest("wastage_logs", {
      method: "POST",
      preferMerge: true,
      body: {
        id: entry.id,
        outlet_id: outletId,
        item_name: entry.itemName,
        quantity: entry.quantity,
        unit: entry.unit,
        reason: entry.reason,
        cost_impact: entry.costImpact,
        date_label: entry.date,
      },
    });
  },

  // --- COUPONS ---
  async insertCoupon(coupon: Coupon, outletId = "bo-1") {
    return supabaseRest<unknown[]>("coupons", {
      method: "POST",
      body: {
        id: coupon.id,
        outlet_id: outletId,
        code: coupon.code,
        description: coupon.description,
        discount_type: coupon.type,
        value: coupon.value,
        min_order: coupon.minOrder,
        active: coupon.active,
        usage_count: coupon.usageCount,expires_at:coupon.expiresAt||null,max_uses:coupon.maxUses||null,per_account_limit:coupon.perAccountLimit||null,
      },
    });
  },

  async toggleCoupon(couponId: string, active: boolean) {
    return supabaseRest<unknown[]>("coupons", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(couponId)}`,
      body: { active },
    });
  },

  // --- STAFF ---
  async insertStaff(member: StaffMember, outletId = "bo-1") {
    return supabaseRest("staff_members", {
      method: "POST",
      preferMerge: true,
      body: {
        id: member.id,
        outlet_id: member.outletId || outletId,
        name: member.name,
        role: member.role,
        outlet: member.outlet,
        phone: member.phone,
        active: member.active,
        permissions: member.permissions,
      },
    });
  },

  async toggleStaff(staffId: string, active: boolean) {
    return supabaseRest("staff_members", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(staffId)}`,
      body: { active },
    });
  },

  // --- DEMO LEADS ---
  async createDemoLead(lead: DemoLead) {
    return supabaseRest("demo_leads", {
      method: "POST",
      preferMerge: true,
      body: {
        id: lead.id,
        name: lead.name,
        restaurant_name: lead.restaurantName,
        phone: lead.phone,
        email: lead.email || "",
        city: lead.city || "",
        outlet_count: lead.outletCount,
        outlet_type: lead.outletType,
        status: lead.status,
        created_label: lead.createdAt,
      },
    });
  },

  async updateLeadStatus(leadId: string, status: DemoLead["status"]) {
    return supabaseRest("demo_leads", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(leadId)}`,
      body: { status },
    });
  },

  // --- SUPPORT TICKETS ---
  async createSupportTicket(ticket: SupportTicket, outletId = "bo-1") {
    return supabaseRest("support_tickets", {
      method: "POST",
      body: {
        id: ticket.id,
        outlet_id: ticket.outletId || outletId,
        outlet_name: ticket.outletName,
        subject: ticket.subject,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        messages: ticket.messages,
        created_label: ticket.createdAt,
      },
    });
  },

  async updateTicket(ticketId: string, patch: Record<string, unknown>) {
    return supabaseRest("support_tickets", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(ticketId)}`,
      body: patch,
    });
  },

  // --- AUDIT LOGS & OWNER ALERTS ---
  async insertAuditLog(log: AuditLog) {
    return supabaseRest("audit_logs", {
      method: "POST",
      preferMerge: true,
      body: {
        id: log.id,
        actor: log.actor,
        action: log.action,
        target: log.target,
        timestamp_label: log.timestamp,
      },
    });
  },

  async insertOwnerAlert(alert: OwnerAlert, outletId: string) {
    return supabaseRest("owner_alerts", {
      method: "POST",
      preferMerge: true,
      body: {
        id: alert.id,
        outlet_id: alert.outletId || outletId,
        alert_type: alert.type,
        title: alert.title,
        detail: alert.detail,
        time_label: alert.time,
        severity: alert.severity,
      },
    });
  },

  // --- STOREFRONT ACCOUNTS & RESERVATIONS ---
  async updateReservationStatus(reservationId: string, status: TableReservation["status"]) {
    return supabaseRest("table_reservations", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(reservationId)}`,
      body: { status },
    });
  },

  // --- SUPER ADMIN ACCOUNTS, SETTINGS & ANNOUNCEMENTS ---
  async insertPlatformAdmin(admin: PlatformAdmin) {
    return supabaseRest("platform_admins", {
      method: "POST",
      preferMerge: true,
      body: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        workspace_key: admin.workspaceKey,
        active: admin.active,
        last_login_label: admin.lastLogin,
      },
    });
  },

  async updatePlatformAdmin(adminId: string, patch: Record<string, unknown>) {
    return supabaseRest("platform_admins", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(adminId)}`,
      body: patch,
    });
  },

  async upsertPlatformSettings(settings: PlatformSettings) {
    return supabaseRest("platform_settings", {
      method: "POST",
      preferMerge: true,
      body: {
        id: settings.id || "global",
        default_gst: settings.defaultGst,
        grace_days: settings.graceDays,
        auto_suspend: settings.autoSuspend,
        services: settings.services,
        updated_at: new Date().toISOString(),
      },
    });
  },

  async insertPlatformAnnouncement(announcement: PlatformAnnouncement) {
    return supabaseRest("platform_announcements", {
      method: "POST",
      preferMerge: true,
      body: {
        id: announcement.id,
        title: announcement.title,
        body: announcement.body,
        audience: announcement.audience,
        active: announcement.active,
        created_label: announcement.createdAt,
      },
    });
  },

  async deletePlatformAnnouncement(announcementId: string) {
    return supabaseRest("platform_announcements", {
      method: "DELETE",
      query: `id=eq.${encodeURIComponent(announcementId)}`,
    });
  },
};
