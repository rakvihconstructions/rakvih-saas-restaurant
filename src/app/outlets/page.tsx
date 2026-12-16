"use client";
import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ScrollProgressBar } from "@/components/marketing/ScrollMotion";
import Link from "next/link";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";

const formats = [
  [
    "Restaurants",
    "Manage dine-in tables, running bills, waiter orders and kitchen preparation.",
    "/images/outlets/restaurant.webp",
  ],
  [
    "Quick-service counters",
    "Record counter orders, create takeaway bills and show pickup tokens.",
    "/images/outlets/quick-service.webp",
  ],
  [
    "Cafés and bakeries",
    "Maintain your menu, record customer details and review daily counter sales.",
    "/images/outlets/cafe-bakery.webp",
  ],
  [
    "Cloud kitchens",
    "Manually enter orders received by your team and follow preparation on kitchen screens.",
    "/images/outlets/cloud-kitchen.webp",
  ],
  [
    "Food court counters",
    "Organize counter billing, staff access and order collection.",
    "/images/outlets/food-court.webp",
  ],
];
export default function Outlets() {
  const [active, setActive] = useState(0);
  return (
    <div className="showcase min-h-screen bg-[#f7faf2] text-[#0c3420]">
      <ScrollProgressBar />
      <MarketingHeader />
      <main>
        <section className="relative isolate flex min-h-[40svh] items-end overflow-hidden bg-[#082415] text-white">
          <img src={formats[active][2]} key={active} alt="" className="venue absolute inset-0 -z-20 h-full w-full object-cover"/>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#031a10]/95 via-[#031a10]/60 to-transparent"/>
          <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
            <p className="mb-3 text-xs font-bold uppercase tracking-[.24em] text-[#9BD966]">Outlet types</p>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-.04em] sm:text-6xl lg:text-7xl">Built for the way<br/><span className="font-serif font-normal italic text-[#9BD966]">you serve.</span></h1>
            <a href="#formats" className="mt-5 inline-flex items-center gap-3 rounded-full border border-white/50 bg-black/20 px-5 py-2.5 text-sm font-bold backdrop-blur hover:bg-white/20">Find your format <ArrowRight className="rotate-90" size={17}/></a>
          </div>
        </section>
        <section id="formats" className="mx-auto grid max-w-7xl scroll-mt-20 items-center gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[4fr_5fr] lg:gap-12 lg:py-12">
          <div>
            <h2 className="mb-7 text-3xl font-extrabold tracking-tight sm:text-5xl">How do you serve?</h2>
            {formats.map(([name, description], i) => (
              <div key={name} className="format border-b border-green-900/15">
                <button aria-pressed={active === i} onClick={() => setActive(i)} className="flex w-full items-center gap-4 py-5 text-left text-lg font-bold hover:text-green-700 aria-pressed:text-green-700 sm:text-2xl">
                  <span className="font-mono text-xs">0{i+1}</span>{name}
                  <ArrowUpRight className="ml-auto shrink-0 transition-transform" style={{rotate:active===i ? "45deg":"0deg"}}/>
                </button>
                {active === i && <p className="status pb-5 pl-8 leading-7 text-slate-600">{description}</p>}
              </div>
            ))}
          </div>
          <figure className="venue-frame relative overflow-hidden rounded-[2rem] bg-green-950 shadow-xl">
            <img key={active} src={formats[active][2]} alt={formats[active][0] + " interior illustration"} className="venue aspect-[5/4] w-full object-cover lg:aspect-square"/>
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-7 pt-20 text-2xl font-bold text-white">{formats[active][0]}</figcaption>
          </figure>
        </section>
        <section className="flex flex-wrap items-center justify-center gap-5 bg-[#103821] px-5 py-8 text-white">
          <h2 className="text-3xl font-bold tracking-tight">Find your plan</h2>
          <Link href="/pricing" className="demo-link inline-flex items-center gap-3 rounded-full px-6 py-4 font-bold">Compare software plans <ArrowRight size={18}/></Link>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
