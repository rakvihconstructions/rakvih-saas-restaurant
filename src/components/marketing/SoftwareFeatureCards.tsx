"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { SOFTWARE_FEATURES } from "./softwareFeatures";
import { MouseTiltStage, ScrollReveal, SpotlightCard } from "./ScrollMotion";

export function SoftwareFeatureCards() {
  return (
    <div className="feature-grid mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {SOFTWARE_FEATURES.map(({ icon: Icon, title, description }, index) => (
        <ScrollReveal key={title} delay={(index % 3) * 85} direction="up" distance={26} className="h-full">
          <MouseTiltStage intensity={5} className="h-full">
            {({ rx, ry }) => (
              <article
                style={{ transform: `rotateX(${rx}deg) rotateY(${ry}deg)` }}
                className="group relative h-full overflow-hidden rounded-3xl border border-[#DCEACF] bg-white shadow-soft transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-[#63C24B] hover:shadow-[0_24px_50px_-18px_rgba(36,118,52,0.3)] motion-reduce:!transform-none motion-reduce:transition-none"
              >
                <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full border-[18px] border-[#EDF7E7]/70 transition-transform duration-700 motion-safe:group-hover:scale-125" />
                <SpotlightCard className="h-full rounded-3xl p-6">
                  <div className="relative mb-5 flex items-center justify-between">
                    <div className="inline-flex rounded-2xl border border-[#DCEACF] bg-gradient-to-br from-[#EDF7E7] to-[#E1F2D4] p-3 text-[#247634] shadow-sm transition-transform duration-500 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-6"><Icon className="h-6 w-6" /></div>
                    <span className="text-xs font-extrabold tabular-nums tracking-widest text-[#8AAD88]">0{index + 1}</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-[#12341F]">{title}</h3>
                  <p className="mt-2.5 text-sm leading-6 text-slate-600">{description}</p>
                  <Link href="/features" aria-label={`Explore ${title}`} className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold text-[#247634] focus-visible:underline">Explore feature <ArrowUpRight className="h-4 w-4 transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" /></Link>
                </SpotlightCard>
              </article>
            )}
          </MouseTiltStage>
        </ScrollReveal>
      ))}
    </div>
  );
}
