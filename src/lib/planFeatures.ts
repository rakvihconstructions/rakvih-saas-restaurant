import { BrandOutlet, WebsiteTemplateId } from "@/types/pos";

export type PlanModuleId =
  | "pos"
  | "owner"
  | "token"
  | "kds"
  | "captain"
  | "qr"
  | "storefront"
  | "kiosk"
  | "inventory"
  | "crm"
  | "coupons"
  | "aggregators"
  | "owner_mobile"
  | "premium_themes"
  | "custom_domain";

export interface ModuleEntitlementMeta {
  id: PlanModuleId;
  title: string;
  description: string;
  requiredAddon?: string;
  requiredPlanLabel: string;
  includedPlans: BrandOutlet["plan"][];
}

export const ENTERPRISE_ONLY_TEMPLATES: WebsiteTemplateId[] = [
  "royal-dine",
  "midnight-lounge",
];

export const MODULE_META: Record<PlanModuleId, ModuleEntitlementMeta> = {
  pos: {
    id: "pos",
    title: "POS Cashier Terminal",
    description: "Fast dine-in, takeaway, and delivery billing with GST invoices & barcode scanner.",
    requiredPlanLabel: "Core POS",
    includedPlans: ["Core POS", "Growth Suite", "Enterprise"],
  },
  owner: {
    id: "owner",
    title: "Owner Admin Panel",
    description: "Sales analytics, menu management, tables, staff permissions, and GST reports.",
    requiredPlanLabel: "Core POS",
    includedPlans: ["Core POS", "Growth Suite", "Enterprise"],
  },
  token: {
    id: "token",
    title: "Token Display TV",
    description: "Live counter token board and Swiggy/Zomato rider OTP dispatch screen.",
    requiredAddon: "Token Display",
    requiredPlanLabel: "Growth Suite or Token Display Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  kds: {
    id: "kds",
    title: "Kitchen Display System (KDS)",
    description: "Real-time station-wise KOT queue with prep timers and bump controls.",
    requiredAddon: "KDS",
    requiredPlanLabel: "Growth Suite or KDS Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  captain: {
    id: "captain",
    title: "Waiter Captain App",
    description: "Tableside punch-in, waiter call alerts, and instant kitchen KOT firing.",
    requiredAddon: "Captain App",
    requiredPlanLabel: "Growth Suite or Captain App Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  qr: {
    id: "qr",
    title: "QR Table Ordering",
    description: "Contactless dine-in QR menu with direct KOT, waiter call, and UPI pay.",
    requiredAddon: "QR Ordering",
    requiredPlanLabel: "Growth Suite or QR Ordering Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  storefront: {
    id: "storefront",
    title: "Branded Website, Direct Ordering & Table Booking",
    description: "Zero-commission restaurant website with online ordering, customer accounts, and live table booking.",
    requiredAddon: "Online Storefront",
    requiredPlanLabel: "Growth Suite or Online Storefront Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  inventory: {
    id: "inventory",
    title: "Recipe Inventory & Wastage Control",
    description: "Raw material stock tracking, low-stock alerts, vendor records, and wastage cost logs.",
    requiredAddon: "Inventory Pro",
    requiredPlanLabel: "Growth Suite or Inventory Pro Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  crm: {
    id: "crm",
    title: "CRM & Guest Loyalty",
    description: "Outlet-scoped guest directory, loyalty points tiers, and repeat visit insights.",
    requiredPlanLabel: "Growth Suite",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  coupons: {
    id: "coupons",
    title: "Coupons & Promo Campaigns",
    description: "Percentage and flat discount codes across POS, QR, and online storefront.",
    requiredPlanLabel: "Growth Suite",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  aggregators: {
    id: "aggregators",
    title: "Swiggy & Zomato Integration",
    description: "Auto-accept aggregator orders, channel menu pricing, and rider OTP verification.",
    requiredAddon: "Swiggy/Zomato Sync",
    requiredPlanLabel: "Growth Suite or Swiggy/Zomato Add-On",
    includedPlans: ["Growth Suite", "Enterprise"],
  },
  kiosk: {
    id: "kiosk",
    title: "Self-Order Kiosk",
    description: "Touchscreen self-checkout kiosk for high-volume QSR counters.",
    requiredAddon: "Self-Order Kiosk",
    requiredPlanLabel: "Enterprise or Self-Order Kiosk Add-On",
    includedPlans: ["Enterprise"],
  },
  owner_mobile: {
    id: "owner_mobile",
    title: "Owner Mobile PWA",
    description: "Real-time mobile sales pulse, multi-outlet numbers, and instant void/low-stock alerts.",
    requiredPlanLabel: "Enterprise",
    includedPlans: ["Enterprise"],
  },
  premium_themes: {
    id: "premium_themes",
    title: "Luxury Website Themes (Royal Fine Dine & Midnight Lounge)",
    description: "Unlock all 5 structural website templates including full-bleed serif fine-dine and dark-mode lounge layouts.",
    requiredPlanLabel: "Enterprise",
    includedPlans: ["Enterprise"],
  },
  custom_domain: {
    id: "custom_domain",
    title: "Custom Brand Domain Mapping",
    description: "Publish your restaurant website on your own domain (e.g. order.yourbrand.in).",
    requiredPlanLabel: "Enterprise",
    includedPlans: ["Enterprise"],
  },
};

export function hasModuleAccess(
  outlet: BrandOutlet | undefined,
  moduleId: PlanModuleId
): boolean {
  if (!outlet) return true;
  if (outlet.status === "suspended") return false;

  const meta = MODULE_META[moduleId];
  if (!meta) return true;

  // Included directly in the outlet's subscribed plan tier
  if (meta.includedPlans.includes(outlet.plan)) {
    return true;
  }

  // Or unlocked individually via Super Admin Add-On toggle
  if (meta.requiredAddon && outlet.addons.includes(meta.requiredAddon)) {
    return true;
  }

  return false;
}

export function isTemplateAllowedForOutlet(
  outlet: BrandOutlet | undefined,
  templateId: WebsiteTemplateId
): boolean {
  if (!ENTERPRISE_ONLY_TEMPLATES.includes(templateId)) return true;
  return hasModuleAccess(outlet, "premium_themes");
}

export function getRequiredPlanLabel(moduleId: PlanModuleId): string {
  return MODULE_META[moduleId]?.requiredPlanLabel || "Growth Suite";
}
