export type VegType = "veg" | "non-veg" | "egg";
export type KitchenStation = "Main Kitchen" | "Tandoor" | "Bar & Beverages" | "Desserts";
export type BrandTheme = "crimson" | "amber" | "emerald" | "indigo";
export type WebsiteTemplateId =
  | "royal-dine"
  | "street-bistro"
  | "minimal-cafe"
  | "cloud-express"
  | "midnight-lounge";

export interface MenuVariant {
  id: string;
  name: string;
  priceDelta: number;
}

export interface MenuAddon {
  id: string;
  name: string;
  price: number;
}

export interface MenuCategory {
  parentId?: string;
  outletId?: string;
  id: string;
  name: string;
  icon: string;
}

export interface MenuItem {
  id: string;
  outletId?: string;
  sku?: string;
  barcode?: string;
  name: string;
  categoryId: string;
  subcategoryId?: string;
  stockQuantity?: number | null;
  description: string;
  price: number;
  channelPrices: {
    dineIn: number;
    takeaway: number;
    swiggy: number;
    zomato: number;
  };
  vegType: VegType;
  image: string;
  station: KitchenStation;
  variants: MenuVariant[];
  addons: MenuAddon[];
  available: boolean;
  bestseller?: boolean;
  prepTimeMins: number;
  recipeSummary?: string;
}

export interface DiningTable {
  id: string;
  outletId?: string;
  number: string;
  section: "Main Hall" | "AC Lounge" | "Rooftop Patio";
  seats: number;
  status: "free" | "occupied" | "kot_sent" | "bill_requested";
  activeOrderId?: string;
  waiterName?: string;
  waiterCallPending?: boolean;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  vegType: VegType;
  station: KitchenStation;
  variantName?: string;
  addonNames?: string[];
  notes?: string;
  prepared?: boolean;
}

export type OrderType = "dine-in" | "takeaway" | "delivery";
export type OrderChannel = "POS" | "Captain" | "QR" | "Storefront" | "Kiosk" | "Swiggy" | "Zomato";
export type PaymentMode = "Cash" | "UPI" | "Card" | "Split" | "Unpaid";
export type OrderStatus =
  | "new"
  | "preparing"
  | "ready"
  | "served"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export interface Order {
  refunded?: number;
  id: string;
  orderNumber: string;
  tokenNumber: number;
  type: OrderType;
  channel: OrderChannel;
  outletId: string;
  outletSlug?: string;
  tableId?: string;
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  deliveryAddress?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  discountLabel?: string;
  cgst: number;
  sgst: number;
  packagingCharge: number;
  total: number;
  paymentMode: PaymentMode;
  paymentStatus: "paid" | "pending";
  status: OrderStatus;
  kotStatus: "pending" | "preparing" | "ready" | "bumped";
  riderOtp?: string;
  riderCheckedIn?: boolean;
  createdAt: number;
  offlineQueued?: boolean;
}

export interface InventoryItem {
  id: string;
  outletId?: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minThreshold: number;
  costPerUnit: number;
  vendorName: string;
  lastUpdated: string;
}

export interface WastageLog {
  id: string;
  outletId?: string;
  itemName: string;
  quantity: number;
  unit: string;
  reason: string;
  costImpact: number;
  date: string;
}

export interface StaffMember {
  authUserId?:string;
  id: string;
  outletId?: string;
  name: string;
  role: "Owner" | "Store Manager" | "Cashier" | "Captain" | "Head Chef";
  outlet: string;
  phone: string;
  active: boolean;
  permissions: string[];
}

export interface CustomerRecord {
  id: string;
  outletId?: string;
  outletSlug?: string;
  source?: "POS" | "QR" | "Storefront";
  name: string;
  phone: string;
  email: string;
  visits: number;
  totalSpent: number;
  loyaltyPoints: number;
  tier: "Silver" | "Gold" | "Platinum";
  lastVisit: string;
}

export interface TableReservation {
  assignedTableId?:string;
  id: string;
  outletId: string;
  outletSlug: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  partySize: number;
  date: string;
  timeSlot: string;
  seatingPreference: "Main Hall" | "AC Lounge" | "Rooftop Patio" | "Any";
  specialRequests?: string;
  status: "pending" | "confirmed" | "seated" | "cancelled";
  createdAt: string;
}

export interface StorefrontAccount {
  id: string;
  name: string;
  phone: string;
  email: string;

  address: string;
  outletSlug?: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  outletId?: string;
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  active: boolean;
  usageCount: number;
  expiresAt?:string;
  maxUses?:number;
  perAccountLimit?:number;
}

export interface WebsiteConfig {
  published?: boolean;
  template: WebsiteTemplateId;
  logoUrl?: string;
  desktopBannerUrl?: string;
  mobileBannerUrl?: string;
  heroBadge?: string;
  heroHeadline?: string;
  heroSubtitle?: string;
  aboutTitle?: string;
  aboutStory?: string;
  openingHoursWeekday?: string;
  openingHoursWeekend?: string;
  contactPhone?: string;
  contactEmail?: string;
  whatsappNumber?: string;
  addressLine?: string;
  showReservations?: boolean;
  showReviews?: boolean;
  showGallery?: boolean;
}

export interface BrandOutlet {
  id: string;
  brandName: string;
  outletName: string;
  slug: string;
  workspaceKey?: string;
  customDomain?: string;
  ownerEmail?: string;
  theme?: BrandTheme;
  tagline?: string;
  heroImage?: string;
  websiteConfig?: WebsiteConfig;
  city: string;
  outletType: string;
  plan: "Core POS" | "Growth Suite" | "Enterprise";
  status: "active" | "trial" | "suspended";
  renewalDate: string;
  trialEndsAt?: string;
  subscriptionEndsAt?: string;
  annualFee: number;
  gstin?: string;
  fssai?: string;
  gstRate?: number;
  billingCycle?: "monthly" | "annual";
  paymentStatus: "paid" | "due" | "overdue";
  addons: string[];
  onboardingSteps: { label: string; done: boolean }[];
}

export interface DemoLead {
  id: string;
  name: string;
  restaurantName: string;
  phone: string;
  email: string;
  city: string;
  outletCount: string;
  outletType: string;
  status: "New" | "Demo Scheduled" | "Onboarding" | "Converted";
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  outletId?: string;
  outletName: string;
  subject: string;
  category: "Website theme" | "Website logo" | "Website theme and logo" | "Billing & POS" | "Printer & Hardware" | "Swiggy/Zomato Sync" | "Inventory" | "Account & Plan";
  priority: "Low" | "Medium" | "High" | "Urgent";
  status: "Open" | "In Progress" | "Resolved";
  createdAt: string;
  messages: { sender: string; text: string; time: string }[];
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface OwnerAlert {
  id: string;
  outletId?: string;
  type: "low_stock" | "cancelled_bill" | "high_discount" | "waiter_call";
  title: string;
  detail: string;
  time: string;
  severity: "warning" | "critical" | "info";
}

export interface PlatformAdmin {
  id: string;
  name: string;
  email: string;
  role: "Founder / Super Admin" | "Platform Ops" | "Billing Admin" | "Support Lead";
  workspaceKey: string;
  active: boolean;
  lastLogin: string;
}

export interface PlatformServiceHealth {
  id: string;
  name: string;
  category: string;
  latency: string;
  uptime: string;
  enabled: boolean;
}

export interface PlatformSettings {
  id: string;
  defaultGst: string;
  graceDays: number;
  autoSuspend: boolean;
  services: PlatformServiceHealth[];
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: "All Outlets" | "Growth Suite & Enterprise" | "Enterprise Only";
  active: boolean;
  createdAt: string;
}

export type UserRole = "sub_admin" | "super_admin" | "owner" | "staff";

export interface UserProfile {
  adminPermissions?: string[];
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  staffRole?: string;
  outletId: string | null;
  active: boolean;
}
