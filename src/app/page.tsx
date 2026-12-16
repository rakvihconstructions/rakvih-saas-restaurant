"use client";

import { ChefHat, Receipt, Utensils, Coffee, Pizza, Soup } from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { SoftwareFeatureCards } from "@/components/marketing/SoftwareFeatureCards";
import { StickySoftwareStory } from "@/components/marketing/StickySoftwareStory";
import { TeamWorkspace, SoftwarePlansCTA } from "@/components/marketing/TeamWorkspace";
import { BookDemoSection } from "@/components/marketing/BookDemoSection";
import { HeroBannerSlider } from "@/components/marketing/HeroBannerSlider";
import { ScrollProgressBar, ScrollReveal } from "@/components/marketing/ScrollMotion";

export default function Home() {
  return (
    <div id="top" className="showcase min-h-screen bg-[#F8FCF5] text-[#16212E]">
      <ScrollProgressBar />
      <MarketingHeader />
      {/* Section 1 Motion: Staggered slide-in + vertical hero showcase + aurora drift */}
      <HeroBannerSlider />
      {/* Section 2 Motion: Scale-pop reveal + 3D mouse tilt + cursor spotlight + floating backdrop */}
      <section className="service-field relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          {[Coffee, ChefHat, Soup, Receipt, Pizza, Utensils].map((Icon, i) => (
            <Icon key={i} strokeWidth={1} className="absolute size-16 sm:size-24"
              style={{ top: (6 + i * 16) + "%", [i % 2 ? "right" : "left"]: "1%", animationDelay: -i * 2 + "s" }} />
          ))}
        </div>
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
          <div className="grid items-end gap-4 lg:grid-cols-[3fr_2fr]">
            <ScrollReveal direction="right" distance={34}>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#103821] sm:text-5xl">
                One workspace.<br/><span className="text-[#2E9240]">Every part of service.</span>
              </h2>
            </ScrollReveal>
            <ScrollReveal direction="left" distance={34} delay={100}>
              <p className="max-w-lg text-sm leading-7 text-slate-600 sm:text-base">Give each team member the tools they need, from taking orders at the table to checking sales after closing.</p>
            </ScrollReveal>
          </div>
          <SoftwareFeatureCards />
        </div>
      </section>
      {/* Section 3 Motion: Alternating horizontal step glide + sticky Ken Burns crossfade */}
      <StickySoftwareStory />
      {/* Section 4 Motion: Wave cascade tabs + panel glide + scroll-driven parallax ribbon */}
      <TeamWorkspace />
      {/* Section 5 Motion: 3D scroll-linked perspective tilt-into-focus */}
      <SoftwarePlansCTA />
      {/* Section 6 Motion: Split opposing horizontal chapter glide + glass sheen */}
      <BookDemoSection />
      <MarketingFooter />
    </div>
  );
}
