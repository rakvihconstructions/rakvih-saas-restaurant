"use client";

import { useState } from "react";
import Link from "next/link";
import { ScrollProgressBar, ScrollReveal } from "@/components/marketing/ScrollMotion";
import {
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  Building2,
  Plus,
  Send,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";

import {useSiteSettings} from "@/lib/useSiteSettings";
import {formatWhatsAppPhone} from "@/lib/whatsapp";

export default function ContactPage() {
  const cms=useSiteSettings();
  const phone=cms.contact_phone||"+91 98401 23456";
  const chat="https://wa.me/"+formatWhatsAppPhone(phone);
  const email=cms.contact_email||"support@rakvih.in";
  const office=cms.office_address||"Bengaluru, Karnataka, India";
  const hours=cms.business_hours||"Mon–Sat · 9:00 AM – 8:00 PM IST";
  const CONTACT_CARDS=[
    {icon:MapPin,label:"Office",title:cms.brand_name||"Rakvih Software",lines:[office],action:{label:"Open in Google Maps",href:"https://maps.google.com/?q="+encodeURIComponent(office),external:true}},
    {icon:Phone,label:"Phone & WhatsApp",title:phone,lines:["Sales and onboarding"],action:{label:"Chat on WhatsApp",href:chat,external:true}},
    {icon:Mail,label:"Email Desk",title:email,lines:["Enquiries and restaurant support"],action:{label:"Send an email",href:"mailto:"+email,external:false}},
    {icon:Clock,label:"Business Hours",title:hours,lines:["Contact us to arrange a live demo."]}
  ];
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleEnquirySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") || "").trim(),
          phone: String(data.get("phone") || "").trim(),
          email: String(data.get("email") || "").trim(),
          subject: String(data.get("subject") || "General Enquiry").trim(),
          message: String(data.get("message") || "").trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not submit your enquiry. Please check your details.");
        return;
      }
      setSubmitted(true);
      form.reset();
    } catch {
      setError("Network error while sending your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="showcase contact-page min-h-screen bg-[#faf6eb] text-[#103821]">
      <ScrollProgressBar />
      <MarketingHeader />
      <main>
        {/* Neat Compact Contact Banner */}
        <section className="relative isolate overflow-hidden border-b border-emerald-300/20 bg-gradient-to-br from-[#071D12] via-[#103A24] to-[#174C23] px-5 py-8 text-white sm:px-8 sm:py-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#39A94B]/20 blur-3xl"
          />
          <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#9BD966]">
                Contact Rakvih
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                We&apos;re here to help{" "}
                <em className="font-serif font-normal text-[#E4F5CC]">your restaurant grow.</em>
              </h1>
              <p className="mt-2 text-sm leading-6 text-emerald-100/85">
                Reach our team for POS onboarding, hardware guidance, pricing questions, or general enquiries.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={chat}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#39A94B] to-[#247634] px-5 py-2.5 text-xs font-extrabold text-white shadow-brand transition hover:from-[#2E9240] hover:to-[#1D5E2B]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Us
              </a>
              <a
                href={"tel:+"+formatWhatsAppPhone(phone)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Phone className="h-4 w-4" />
                Call Now
              </a>
              <a
                href="#enquiry-form"
                className="inline-flex items-center gap-2 rounded-full border border-[#9BD966]/40 bg-[#9BD966]/10 px-5 py-2.5 text-xs font-bold text-[#E4F5CC] transition hover:bg-[#9BD966]/20"
              >
                Send Enquiry
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* Office & Direct Contact Section */}
        <section className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[.85fr_1.15fr] items-stretch">
          <div className="contact-photo relative isolate flex min-h-[22rem] flex-col justify-between overflow-hidden rounded-[2rem] bg-green-950 p-7 text-white sm:p-9">
            <img
              src="/images/outlets/cafe-bakery.webp"
              alt=""
              className="absolute inset-0 -z-20 h-full w-full object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#031a10]/95 via-[#092718]/80 to-[#031a10]/95" />
            <div>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-[#9BD966]">Direct Desk</p>
              <h2 className="my-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Reach our team <em className="block font-serif font-normal text-[#E4F5CC]">anytime you need.</em>
              </h2>
              <p className="max-w-sm text-sm leading-6 text-emerald-100/90">
                Call, WhatsApp, email, or visit our office for restaurant onboarding, hardware
                guidance, or partnership discussions.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={chat}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#39A94B] to-[#247634] px-5 py-2.5 text-xs font-extrabold text-white shadow-brand transition hover:from-[#2E9240] hover:to-[#1D5E2B]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Us
              </a>
              <a
                href={"tel:+"+formatWhatsAppPhone(phone)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Phone className="h-4 w-4" />
                Call Now
              </a>
            </div>
          </div>

          <ScrollReveal className="flex flex-col justify-between gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {CONTACT_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="flex flex-col justify-between rounded-[1.5rem] border border-green-900/10 bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-elevated"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#E4F5CC] text-[#247634]">
                          <Icon className="h-5 w-5" />
                        </span>
                        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#247634]">
                          {card.label}
                        </p>
                      </div>
                      <h3 className="mt-3 text-base font-extrabold tracking-tight text-[#103821]">
                        {card.title}
                      </h3>
                      <div className="mt-1.5 space-y-1 text-sm leading-6 text-slate-600">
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
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#247634] hover:underline"
                      >
                        {card.action.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-start justify-between gap-4 rounded-[1.5rem] bg-[#0b3624] p-5 text-white sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#9BD966]">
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
                className="demo-link inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold"
              >
                Book a Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>
        </section>

        {/* FAQ Section */}
        <section className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[.85fr_1.15fr]">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Before you get in touch</h2>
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
                "Yes—please call or WhatsApp ahead so our onboarding team can schedule a dedicated slot at our office.",
              ],
            ].map(([question, answer]) => (
              <details key={question} className="group border-b border-green-900/20 py-4">
                <summary className="flex cursor-pointer items-center justify-between gap-3 text-base font-bold sm:text-lg">
                  {question}
                  <Plus className="shrink-0 transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-3 text-sm leading-7 text-slate-600">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Bottom General Enquiry Card */}
        <section id="enquiry-form" className="scroll-mt-24 mx-auto max-w-7xl px-5 pb-10 pt-4 sm:px-8 sm:pb-12">
          <ScrollReveal>
            <div className="overflow-hidden rounded-[2rem] border border-green-900/10 bg-white shadow-elevated">
              <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
                <div className="flex flex-col justify-between bg-gradient-to-br from-[#0B2919] via-[#103821] to-[#174C23] p-6 text-white sm:p-9">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#9BD966]">
                      Quick Enquiry
                    </p>
                    <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                      Have a question?{" "}
                      <em className="block font-serif font-normal text-[#E4F5CC]">Send us an enquiry.</em>
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-emerald-100/80">
                      Drop your question about software modules, hardware compatibility, multi-outlet
                      pricing, or partnerships. Our team reviews every enquiry directly from our admin desk.
                    </p>
                  </div>
                  <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs leading-6 text-emerald-100/85">
                    <p className="font-bold text-[#9BD966]">Typical response time</p>
                    <p className="mt-1">Within 2–4 business hours. {hours}</p>
                  </div>
                </div>

                <div className="p-6 sm:p-9">
                  {submitted ? (
                    <div
                      role="status"
                      className="flex h-full flex-col justify-center space-y-3 rounded-2xl border border-[#C8EA9E] bg-[#F2FAE6] p-6 text-[#174C23]"
                    >
                      <div className="flex items-center gap-2 text-lg font-extrabold">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E9240]" />
                        <span>Enquiry submitted successfully!</span>
                      </div>
                      <p className="text-sm leading-6 text-[#1D5E2B]">
                        Thank you for reaching out to Rakvih Software. Our team has received your message and
                        will get back to you shortly via phone, WhatsApp, or email.
                      </p>
                      <div>
                        <button
                          type="button"
                          onClick={() => setSubmitted(false)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#2E9240] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#247634]"
                        >
                          Send another enquiry
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleEnquirySubmit} className="space-y-4">
                      {error && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-semibold text-[#103821]">
                          Your name
                          <input
                            name="name"
                            type="text"
                            required
                            autoComplete="name"
                            placeholder="Arjun Kumar"
                            className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                          />
                        </label>

                        <label className="block text-sm font-semibold text-[#103821]">
                          Phone / WhatsApp
                          <input
                            name="phone"
                            type="tel"
                            required
                            autoComplete="tel"
                            placeholder="+91 98765 43210"
                            className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                          />
                        </label>

                        <label className="block text-sm font-semibold text-[#103821]">
                          Email address
                          <input
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@restaurant.com"
                            className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                          />
                        </label>

                        <label className="block text-sm font-semibold text-[#103821]">
                          Enquiry topic
                          <select
                            name="subject"
                            defaultValue="General Enquiry"
                            className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                          >
                            <option value="General Enquiry">General Enquiry</option>
                            <option value="Pricing & Plans">Pricing &amp; Plans</option>
                            <option value="Hardware & Setup">Hardware &amp; Setup</option>
                            <option value="Partnership">Partnership</option>
                            <option value="Existing Outlet Support">Existing Outlet Support</option>
                            <option value="Other">Other</option>
                          </select>
                        </label>
                      </div>

                      <label className="block text-sm font-semibold text-[#103821]">
                        Your message
                        <textarea
                          name="message"
                          required
                          rows={3}
                          placeholder="Tell us what you'd like to know..."
                          className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                        />
                      </label>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#39A94B] to-[#247634] px-7 py-3 text-sm font-extrabold text-white shadow-brand transition hover:from-[#2E9240] hover:to-[#1D5E2B] disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" />
                        {submitting ? "Sending enquiry..." : "Submit Enquiry"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
