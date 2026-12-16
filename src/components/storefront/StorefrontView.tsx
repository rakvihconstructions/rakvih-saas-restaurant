"use client";

import Link from "next/link";
import { usePos } from "@/context/PosContext";
import { RestaurantHero, designFor } from "./RestaurantHero";
import type { BrandOutlet } from "@/types/pos";
import type { StorefrontPageKey } from "./StorefrontHeader";

interface Props {
  outlet?: BrandOutlet;
  requestedSlug?: string;
  activePage?: StorefrontPageKey;
  initialCategory?: string;
}
export function StorefrontView({ outlet, requestedSlug, activePage = "home" }: Props) {
  const { menuItems } = usePos();
  if (!outlet)
    return (
      <main className="grid min-h-screen place-items-center bg-[#F7FCF2] p-6">
        <div>
          <h1 className="text-2xl font-bold">Restaurant website unavailable</h1>
          <p className="mt-3">Please contact the restaurant directly.</p>
        </div>
      </main>
    );
  const design = designFor(outlet.websiteConfig?.template),
    config = outlet.websiteConfig || { template: design.id };
  const base = "/r/" + encodeURIComponent(outlet.slug || requestedSlug || "");
  const dishes = menuItems.filter((m) => m.outletId === outlet.id && m.available);
  const dark = design.id === "midnight-lounge";
  const surface = dark ? "bg-[#111] text-[#f9ecda]" : "bg-[#faf8f0] text-[#173d30]";
  return (
    <div className={surface + " min-h-screen"}>
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5">
        <Link href={base} className="inline-flex items-center gap-3 text-xl font-bold">
          {config.logoUrl && <img src={config.logoUrl} className="size-12 rounded-xl object-contain" alt="" />}
          {outlet.brandName}
        </Link>
        <nav aria-label="Restaurant navigation" className="flex flex-wrap gap-5 text-sm font-semibold">
          {[
            ["Home", ""],
            ["Menu", "/menu"],
            ["Our story", "/about"],
            ["Contact", "/contact"],
          ].map(([label, path]) => (
            <Link key={label} href={base + path}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
      {activePage === "home" && (
        <RestaurantHero
          template={design.id}
          name={outlet.brandName}
          city={outlet.city}
          config={{ ...config, showReservations: false }}
          hideHeader
          menuHref={base + "/menu"}
          images={dishes.map((m) => m.image)}
        />
      )}
      <main className="mx-auto max-w-7xl px-6 py-12">
        {activePage === "home" && (
          <section className="max-w-3xl">
            <h2 className="text-3xl font-bold">{config.aboutTitle || "Welcome to " + outlet.brandName}</h2>
            <p className="mt-5 leading-8">
              {config.aboutStory || "Find us at " + outlet.outletName + ", " + outlet.city + "."}
            </p>
            <Link
              href={base + "/menu"}
              className="mt-6 inline-block rounded-full border border-current px-6 py-3 font-bold"
            >
              Explore our menu
            </Link>
          </section>
        )}
        {activePage === "menu" && (
          <section>
            <h1 className="text-4xl font-bold">Our menu</h1>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {dishes.map((m) => (
                <article key={m.id} className="overflow-hidden rounded-2xl border border-current/15">
                  {m.image && <img src={m.image} alt={m.name} className="aspect-[4/3] w-full object-cover" />}
                  <div className="p-5">
                    <h2 className="text-xl font-bold">{m.name}</h2>
                    <p className="mt-2 text-sm leading-7 opacity-75">{m.description}</p>
                    <p className="mt-4 font-bold">₹{m.price}</p>
                  </div>
                </article>
              ))}
            </div>
            {!dishes.length && <p className="mt-6">Our menu will be available soon.</p>}
          </section>
        )}
        {activePage === "about" && (
          <section className="max-w-3xl">
            <h1 className="text-4xl font-bold">{config.aboutTitle || "Our story"}</h1>
            <p className="mt-6 whitespace-pre-wrap leading-8">
              {config.aboutStory ||
                outlet.brandName + " welcomes you to " + outlet.outletName + ", " + outlet.city + "."}
            </p>
          </section>
        )}
        {(activePage === "contact" || activePage === "reservations") && (
          <section className="max-w-3xl">
            <h1 className="text-4xl font-bold">Visit {outlet.brandName}</h1>
            <p className="mt-6 leading-8">{config.addressLine || outlet.outletName + ", " + outlet.city}</p>
            {config.contactPhone && (
              <p className="mt-4">
                <a className="underline" href={"tel:" + config.contactPhone.replace(/[^+0-9]/g, "")}>
                  {config.contactPhone}
                </a>
              </p>
            )}
            {config.contactEmail && (
              <p className="mt-3">
                <a className="underline" href={"mailto:" + config.contactEmail}>
                  {config.contactEmail}
                </a>
              </p>
            )}
            <div className="mt-8 space-y-3 text-sm">
              {config.openingHoursWeekday && <p>{config.openingHoursWeekday}</p>}
              {config.openingHoursWeekend && <p>{config.openingHoursWeekend}</p>}
            </div>
          </section>
        )}
      </main>
      <footer className="mx-auto mt-12 max-w-7xl border-t border-current/15 px-6 py-8 text-sm opacity-70">
        © {new Date().getFullYear()} {outlet.brandName}
      </footer>
    </div>
  );
}
