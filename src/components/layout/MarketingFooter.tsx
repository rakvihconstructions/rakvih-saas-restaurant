import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { PlatformLogo } from "@/components/ui/PlatformLogo";

const groups = [
  { title: "Product", links: [["Features", "/features"], ["Outlet types", "/outlets"], ["Pricing", "/pricing"], ["View demo", "/#tour"]] },
  { title: "Restaurant tools", links: [["Counter billing", "/features#billing"], ["Kitchen & floor", "/features#service"], ["Inventory", "/features#management"], ["Compare plans", "/features#compare-plans"]] },
];

export function MarketingFooter() {
  return (
    <footer className="site-footer relative isolate overflow-hidden text-white">
      <svg aria-hidden="true" viewBox="0 0 1440 400" preserveAspectRatio="none"
        className="footer-waves pointer-events-none absolute -left-[10%] top-0 -z-10 h-[24rem] w-[120%]" fill="none">
        {Array.from({length:32}, (_,i) => (
          <path key={i} stroke={i%6 === 0 ? "#ffe49c" : "#9df8bd"} strokeOpacity={0.36-i*.009}
            d={`M0 ${100+i*8} C520 ${580-i*10} 840 ${-260+i*19} 1440 ${130+i*7}`}/>
        ))}
      </svg>
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-8 py-14 sm:py-20">
          <h2 className="text-5xl font-extrabold leading-[1.02] tracking-[-.045em] sm:text-7xl lg:text-8xl">
            Good service<br/><em className="font-serif font-normal text-[#d9ffad]">starts here.</em>
          </h2>
          <Link href="/contact" className="demo-link group inline-flex items-center gap-6 rounded-full py-2 pl-6 pr-2 font-bold">
            Contact us <ArrowUpRight className="size-10 rounded-full bg-[#07291e] p-2 text-white transition-transform motion-safe:group-hover:rotate-45"/>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 border-y border-white/15 py-10 md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex"><PlatformLogo compact/></Link>
            <p className="mt-3 max-w-xs text-sm leading-7 text-green-50/75">One place for billing, table service, kitchen orders and owner reports.</p>
          </div>
          {groups.map(({title,links}) => (
            <nav aria-label={title} key={title}>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-[#ccf8ac]">{title}</h3>
              {links.map(([label,href]) => <Link key={href} href={href} className="flex min-h-11 w-fit items-center text-sm text-white/85 transition hover:text-[#ccf8ac] motion-safe:hover:translate-x-1">{label}</Link>)}
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-6 text-xs text-white/80">
          <p>© {new Date().getFullYear()} Rakvih Software</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5">
            <Link href="/policies#privacy">Privacy</Link><Link href="/policies#terms">Terms</Link>
            <Link href="/policies#refunds">Refund information</Link>
          </nav>
          <a href="#top" className="flex min-h-11 items-center gap-2">Back to top <ArrowUp size={16}/></a>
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
