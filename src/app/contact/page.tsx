"use client";

import Link from "next/link";
import { ScrollProgressBar, ScrollReveal } from "@/components/marketing/ScrollMotion";
import { ArrowRight, MapPin, Phone, Mail, Clock, MessageCircle, Building2, Plus } from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";

const CONTACT_CARDS = [
  {
    icon: MapPin,
    label: "Registered Office",
    title: "Chennai Headquarters",
    lines: [
      "Rakvih Software Solutions Pvt. Ltd.",
      "42 Mount Road, Guindy Industrial Estate",
      "Chennai, Tamil Nadu 600032, India",
    ],
    action: {
      label: "Open in Google Maps",
      href: "https://maps.google.com/?q=Guindy+Industrial+Estate+Chennai+600032",
      external: true,
    },
  },
  {
    icon: Phone,
    label: "Phone & WhatsApp",
    title: "+91 98401 23456",
    lines: [
      "Direct sales & onboarding desk",
      "Available on phone call and WhatsApp during working hours.",
    ],
    action: {
      label: "Chat on WhatsApp",
      href: "https://wa.me/919840123456",
      external: true,
    },
  },
  {
    icon: Mail,
    label: "Email Desk",
    title: "hello@rakvih.in",
    lines: [
      "General enquiries & partnerships: hello@rakvih.in",
      "Existing restaurant support: support@rakvih.in",
    ],
    action: {
      label: "Send an email",
      href: "mailto:hello@rakvih.in",
      external: false,
    },
  },
  {
    icon: Clock,
    label: "Business Hours",
    title: "Mon – Sat · 9:30 AM – 7:30 PM IST",
    lines: [
      "Live demos and onboarding calls run Monday through Saturday.",
      "Sunday: Closed (priority ticket desk active for live outlets).",
    ],
  },
];

export default function ContactPage() {
  return (
    <div className="showcase contact-page min-h-screen bg-[#faf6eb] text-[#103821]">
      <ScrollProgressBar />
      <MarketingHeader />
      <main>
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-10 sm:py-16 lg:grid-cols-[.85fr_1.15fr] items-stretch">
          <div className="contact-photo relative isolate flex min-h-[26rem] flex-col justify-between overflow-hidden rounded-[2rem] bg-green-950 p-8 text-white sm:p-12">
            <img
              src="/images/outlets/cafe-bakery.webp"
              alt=""
              className="absolute inset-0 -z-20 h-full w-full object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#031a10]/95 via-[#092718]/80 to-[#031a10]/95" />
            <div>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-[#ccf5ab]">Contact Rakvih</p>
              <h1 className="my-5 text-5xl font-extrabold tracking-tight sm:text-6xl">
                Reach our team <em className="block font-serif font-normal text-[#fff1c5]">anytime you need.</em>
              </h1>
              <p className="max-w-sm text-sm leading-7 text-emerald-100/90">
                Call, WhatsApp, email, or visit our Chennai office for restaurant onboarding, hardware
                guidance, or partnership discussions.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="https://wa.me/919840123456"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1FB858]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Us
              </a>
              <a
                href="tel:+919840123456"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Phone className="h-4 w-4" />
                Call Now
              </a>
            </div>
          </div>

          <ScrollReveal className="flex flex-col justify-between gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {CONTACT_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="flex flex-col justify-between rounded-[1.75rem] border border-green-900/10 bg-white p-6 shadow-xl shadow-green-950/5"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EDF7E7] text-[#247634]">
                          <Icon className="h-5 w-5" />
                        </span>
                        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#247634]">
                          {card.label}
                        </p>
                      </div>
                      <h2 className="mt-4 text-lg font-extrabold tracking-tight text-[#103821]">
                        {card.title}
                      </h2>
                      <div className="mt-2 space-y-1 text-sm leading-6 text-slate-600">
                        {card.lines.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                      </div>
                    </div>

                    {card.action && (
                      <a
                        href={card.action.href}
                        target={card.action.external ? "_blank" : undefined}
                        rel={card.action.external ? "noopener noreferrer" : undefined}
                        className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#247634] hover:underline"
                      >
                        {card.action.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-start justify-between gap-4 rounded-[1.75rem] bg-[#0b3624] p-6 text-white sm:flex-row sm:items-center sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#ccf5ab]">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-base font-extrabold">Want a live walkthrough for your restaurant?</p>
                  <p className="mt-1 text-sm text-emerald-100/80">
                    Book a quick 15-minute live demo on our home page and our team will contact you on
                    WhatsApp.
                  </p>
                </div>
              </div>
              <Link
                href="/#book-demo"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#bcf59b] px-5 py-3 text-xs font-extrabold text-[#0b3624] transition hover:bg-[#d1f9ba]"
              >
                Book a Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>
        </div>

        <section className="mx-auto grid max-w-7xl gap-8 px-6 pb-24 pt-10 lg:grid-cols-[.85fr_1.15fr]">
          <h2 className="text-4xl font-extrabold tracking-tight">Before you get in touch</h2>
          <div>
            {[
              [
                "Where do I book a live product demo?",
                "Click Book a Demo in the top-right header (or visit our home page) to submit your restaurant details for a live walkthrough.",
              ],
              [
                "How can existing clients reach support?",
                "Signed-in restaurant owners can raise a ticket directly from their Owner Portal or reach us by phone and email during business hours.",
              ],
              [
                "Can I visit your office for a discussion?",
                "Yes—please call or WhatsApp ahead so our onboarding team can schedule a dedicated slot at our Chennai office.",
              ],
            ].map(([question, answer]) => (
              <details key={question} className="group border-b border-green-900/20 py-6">
                <summary className="flex cursor-pointer items-center justify-between gap-3 text-lg font-bold">
                  {question}
                  <Plus className="transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-4 leading-7 text-slate-600">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
