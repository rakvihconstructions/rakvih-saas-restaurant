import { BrandTheme, WebsiteTemplateId } from "@/types/pos";

export interface ThemeTokens {
  label: string;
  heroBg: string;
  heroGradient: string;
  badgeBg: string;
  accentBtn: string;
  accentSoft: string;
  accentText: string;
  ringColor: string;
  swatch: string;
}

export const BRAND_THEMES: Record<BrandTheme, ThemeTokens> = {
  crimson: {
    label: "Royal Sapphire & Gold",
    heroBg: "bg-slate-900",
    heroGradient: "linear-gradient(135deg, #0B1D3A 0%, #173F73 52%, #0E294B 100%)",
    badgeBg: "bg-sky-400/20 text-sky-100 border border-sky-300/35",
    accentBtn: "bg-blue-700 hover:bg-blue-800 text-white",
    accentSoft: "bg-blue-50 text-blue-700 hover:bg-blue-700 hover:text-white",
    accentText: "text-blue-700",
    ringColor: "border-blue-600",
    swatch: "bg-blue-700",
  },
  amber: {
    label: "Warm Copper & Espresso",
    heroBg: "bg-stone-900",
    heroGradient: "linear-gradient(135deg, #2A160C 0%, #6E3614 52%, #3D1F0E 100%)",
    badgeBg: "bg-amber-300/20 text-amber-100 border border-amber-300/35",
    accentBtn: "bg-amber-600 hover:bg-amber-700 text-white",
    accentSoft: "bg-amber-50 text-amber-800 hover:bg-amber-600 hover:text-white",
    accentText: "text-amber-700",
    ringColor: "border-amber-500",
    swatch: "bg-amber-600",
  },
  emerald: {
    label: "Botanical Jade & Gold",
    heroBg: "bg-teal-950",
    heroGradient: "linear-gradient(135deg, #062C24 0%, #0D6150 52%, #0A3E33 100%)",
    badgeBg: "bg-teal-300/20 text-teal-100 border border-teal-300/35",
    accentBtn: "bg-teal-600 hover:bg-teal-700 text-white",
    accentSoft: "bg-teal-50 text-teal-800 hover:bg-teal-600 hover:text-white",
    accentText: "text-teal-700",
    ringColor: "border-teal-500",
    swatch: "bg-teal-600",
  },
  indigo: {
    label: "Velvet Plum & Amethyst",
    heroBg: "bg-violet-950",
    heroGradient: "linear-gradient(135deg, #1E1038 0%, #4C2380 52%, #2B154E 100%)",
    badgeBg: "bg-violet-300/20 text-violet-100 border border-violet-300/35",
    accentBtn: "bg-violet-600 hover:bg-violet-700 text-white",
    accentSoft: "bg-violet-50 text-violet-800 hover:bg-violet-600 hover:text-white",
    accentText: "text-violet-700",
    ringColor: "border-violet-500",
    swatch: "bg-violet-600",
  },
};

export interface WebsiteTemplateMeta {
  id: WebsiteTemplateId;
  name: string;
  category: string;
  description: string;
  layoutHighlights: string[];
  previewColors: {
    bg: string;
    hero: string;
    card: string;
    accent: string;
  };
}

export const WEBSITE_TEMPLATES: Record<WebsiteTemplateId, WebsiteTemplateMeta> = {
  "royal-dine": {
    id: "royal-dine",
    name: "Royal Fine Dining",
    category: "Fine Dine & Heritage",
    description:
      "Full-bleed cinematic hero banner with centered serif typography, warm ivory canvas, and editorial 2-column tasting menu cards.",
    layoutHighlights: [
      "Full-bleed banner + centered serif title",
      "Warm ivory canvas (#FAF7F2) with gold borders",
      "2-column editorial tasting menu layout",
    ],
    previewColors: {
      bg: "#FAF7F2",
      hero: "#1A1410",
      card: "#FFFFFF",
      accent: "#C59B38",
    },
  },
  "street-bistro": {
    id: "street-bistro",
    name: "Modern Bistro & Kitchen",
    category: "Casual Dining & Grill",
    description:
      "Split-screen hero with featured dish card, bold modern headings, and photo-forward 3-column menu showcase.",
    layoutHighlights: [
      "Asymmetric split hero with framed banner",
      "Crisp photo-forward 3-column dish grid",
      "High-contrast badges & instant quick-add",
    ],
    previewColors: {
      bg: "#F8FCF5",
      hero: "#0B1D3A",
      card: "#FFFFFF",
      accent: "#2E9240",
    },
  },
  "minimal-cafe": {
    id: "minimal-cafe",
    name: "Nordic Minimal Café",
    category: "Cafés, Bakeries & Patisseries",
    description:
      "Airy centered typographic header over a wide rounded banner, with clean horizontal menu rows and right-aligned thumbnails.",
    layoutHighlights: [
      "Light minimal header + wide rounded banner",
      "Horizontal 2-column menu rows with thumbnails",
      "Soft warm stone surface (#F8F7F4)",
    ],
    previewColors: {
      bg: "#F8F7F4",
      hero: "#FFFFFF",
      card: "#FFFFFF",
      accent: "#78350F",
    },
  },
  "cloud-express": {
    id: "cloud-express",
    name: "Quick-Serve Express",
    category: "Cloud Kitchens & QSR",
    description:
      "App-first conversion layout with compact promo banner, search bar right at the fold, and fast-order grid.",
    layoutHighlights: [
      "Compact banner putting menu above the fold",
      "Prominent delivery ETA & promo strip",
      "Dense high-conversion ordering cards",
    ],
    previewColors: {
      bg: "#F5F7FA",
      hero: "#15803D",
      card: "#FFFFFF",
      accent: "#EA580C",
    },
  },
  "midnight-lounge": {
    id: "midnight-lounge",
    name: "Midnight Lounge & Grill",
    category: "Lounges, Pubs & Late-Night",
    description:
      "Full dark-mode restaurant website with moody slate cards, glowing amber highlights, and cinematic photography.",
    layoutHighlights: [
      "Full dark-mode website (#0B0F17 canvas)",
      "Elevated dark glass cards & amber accents",
      "Dramatic hero & table reservation lounge",
    ],
    previewColors: {
      bg: "#0B0F17",
      hero: "#131A26",
      card: "#161F2E",
      accent: "#F59E0B",
    },
  },
};
