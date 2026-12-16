"use client";
import {useSiteSettings} from "@/lib/useSiteSettings";
/** The supplied platform identity. Restaurant portal branding stays independent. */
export function PlatformLogo({ compact = false }: { compact?: boolean }) {
  const cms=useSiteSettings();
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${compact ? "w-[184px]" : "w-[210px] sm:w-[232px]"}`}>
      <img src={cms.logo_url||"/images/rakvih-saas-logo-3.png"} alt={(cms.brand_name||"Rakvih Software")+" SaaS"} width={2172} height={724} className="block h-auto w-full object-contain" />
    </span>
  );
}
