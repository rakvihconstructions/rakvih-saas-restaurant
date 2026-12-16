"use client";
import { useEffect, useState } from "react";
type Settings = {
  brand_name?: string;
  brand_tagline?: string;
  logo_url?: string;
  contact_phone?: string;
  contact_email?: string;
  office_address?: string;
  business_hours?: string;
  home_content?: { ctaHeadline?: string; ctaSubtitle?: string; footerTagline?: string };
  hero_slides?: Record<string, string>[];
};
let pending: Promise<Settings> | undefined;
export function useSiteSettings() {
  const [settings, setSettings] = useState<Settings>({});
  useEffect(() => {
    let live = true;
    function load() {
      pending ??= fetch("/api/site-settings", { cache: "no-store" })
        .then((r) => r.json())
        .then((v) => v.settings || {})
        .catch(() => ({}))
        .finally(() => {
          pending = undefined;
        });
      void pending.then((data) => {
        if (live) setSettings(data);
      });
    }
    load();
    window.addEventListener("rk-cms", load);
    return () => {
      live = false;
      window.removeEventListener("rk-cms", load);
    };
  }, []);
  return settings;
}
