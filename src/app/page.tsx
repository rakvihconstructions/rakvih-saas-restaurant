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
    <div className="showcase min-h-screen bg-[#F8FCF5] text-[#16212E]">
      <ScrollProgressBar />
      <MarketingHeader />
      <HeroBannerSlider />
      <section className="service-field relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          {[Coffee, ChefHat, Soup, Receipt, Pizza, Utensils].map((Icon, i) => (
            <Icon key={i} strokeWidth={1} className="absolute size-16 sm:size-24"
              style={{ top: (6 + i * 16) + "%", [i % 2 ? "right" : "left"]: "1%", animationDelay: -i * 2 + "s" }} />
          ))}
        </div>
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <ScrollReveal>
          <div className="grid items-end gap-5 lg:grid-cols-[3fr_2fr]">
            <h2 className="text-4xl font-extrabold tracking-tight text-[#103821] sm:text-6xl">
              One workspace.<br/><span className="text-[#287b41]">Every part of service.</span>
            </h2>
            <p className="max-w-lg leading-7 text-slate-600">Give each team member the tools they need, from taking orders at the table to checking sales after closing.</p>
          </div>
        </ScrollReveal>
        <SoftwareFeatureCards />
        </div>
      </section>
      <StickySoftwareStory />
      <TeamWorkspace />
      <SoftwarePlansCTA />
      <BookDemoSection />
      <MarketingFooter />
    </div>
  );
}
