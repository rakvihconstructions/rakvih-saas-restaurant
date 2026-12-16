"use client";
import {useSiteSettings} from "@/lib/useSiteSettings";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PlatformLogo } from "@/components/ui/PlatformLogo";

const groups = [
  { title: "Product", links: [["Features", "/features"], ["Outlet types", "/outlets"], ["Pricing", "/pricing"], ["View demo", "/#tour"]] },
  { title: "Restaurant tools", links: [["Counter billing", "/features#billing"], ["Kitchen & floor", "/features#service"], ["Inventory", "/features#management"], ["Compare plans", "/features#compare-plans"]] },
];

export function MarketingFooter() {
  const cms=useSiteSettings();
  return (
    <footer className="site-footer relative isolate overflow-hidden text-white">
      <svg aria-hidden="true" viewBox="0 0 1440 400" preserveAspectRatio="none"
        className="footer-waves pointer-events-none absolute -left-[10%] top-0 -z-10 h-[14rem] w-[120%]" fill="none">
        {Array.from({length:24}, (_,i) => (
          <path key={i} stroke={i%6 === 0 ? "#ffe49c" : "#63C24B"} strokeOpacity={0.28-i*.009}
            d={`M0 ${100+i*8} C520 ${580-i*10} 840 ${-260+i*19} 1440 ${130+i*7}`}/>
        ))}
      </svg>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 py-6 sm:py-8">
          <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] sm:text-3xl lg:text-4xl">
            {cms.home_content?.ctaHeadline || <>Good service <em className="font-serif font-normal text-[#9BD966]">starts here.</em></>}
            <span className="block text-sm font-normal mt-2">{cms.home_content?.ctaSubtitle}</span>
          </h2>
          <Link href="/contact" className="demo-link group inline-flex items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5 text-sm font-extrabold">
            Contact us
            <ArrowUpRight className="size-8 rounded-full bg-white/20 p-1.5 text-white transition-transform motion-safe:group-hover:rotate-45"/>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 border-y border-white/15 py-6 md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex"><PlatformLogo compact/></Link>
            <p className="mt-3 max-w-md text-sm leading-6 text-emerald-50/85">
              {cms.home_content?.footerTagline || "Built for modern Indian restaurants, cafés, and cloud kitchens—bringing counter GST billing, tableside waiter ordering, live kitchen displays, and owner closing reports into one reliable workspace."}
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {["GST Billing", "Kitchen Display", "Offline-Ready", "Multi-Outlet"].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center rounded-full border border-emerald-300/20 bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-[#9BD966]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          {groups.map(({title,links}) => (
            <nav aria-label={title} key={title}>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-[#9BD966]">{title}</h3>
              {links.map(([label,href]) => <Link key={href} href={href} className="flex min-h-9 w-fit items-center text-sm text-white/85 transition hover:text-[#9BD966] motion-safe:hover:translate-x-1">{label}</Link>)}
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs text-white/80">
          <p>© {new Date().getFullYear()} {cms.brand_name||"Rakvih Software"} {cms.brand_tagline && " · "+cms.brand_tagline}</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5">
            <Link href="/policies#privacy">Privacy</Link><Link href="/policies#terms">Terms</Link>
            <Link href="/policies#refunds">Refund information</Link>
          </nav>
          <a
            href="https://www.rakvih.in"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-emerald-300/20 text-emerald-100/90 font-semibold shrink-0 transition-all duration-300 hover:border-[#FACC15]/80 hover:bg-[#FACC15]/10 hover:text-white hover:shadow-[0_0_20px_rgba(250,204,21,0.45)]"
          >
            <span>Developed &amp; powered by:-</span>
            <span className="font-extrabold tracking-wide text-[#FACC15] transition-all duration-300 group-hover:text-[#FEF08A] group-hover:drop-shadow-[0_0_10px_rgba(250,204,21,0.95)]">
              RAKVIH
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
