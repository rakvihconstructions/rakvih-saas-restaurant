"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, AlertCircle, MessageCircle, Clock, ShieldCheck } from "lucide-react";
import { ScrollReveal } from "@/components/marketing/ScrollMotion";

export function BookDemoSection() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") || "").trim(),
          email: String(data.get("email") || "").trim(),
          phone: String(data.get("phone") || "").trim(),
          restaurantName: String(data.get("restaurant") || "").trim(),
          city: String(data.get("city") || "").trim() || "India",
          outletType: String(data.get("outletType") || "Fine Dine").trim(),
          outletCount: "1 Outlet",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not submit your demo request. Please check your details.");
        return;
      }
      setSubmitted(true);
      form.reset();
    } catch {
      setError("Network error while booking your demo. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="book-demo" className="scroll-mt-24 bg-[#faf6eb] py-8 sm:py-10 text-[#103821]">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 sm:px-8 lg:grid-cols-[.85fr_1.15fr] items-stretch">
        <ScrollReveal
          direction="right"
          distance={36}
          className="glass-sheen relative isolate flex flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#092416] via-[#103A24] to-[#174C23] p-7 text-white sm:p-9"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#39A94B]/20 blur-3xl animate-aurora"
          />
          <div className="relative">
            <p className="text-xs font-extrabold uppercase tracking-[.22em] text-[#9BD966]">Book a free demo</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              See Rakvih live <em className="block font-serif font-normal text-[#E4F5CC]">for your restaurant.</em>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-emerald-100/85">
              Share your basic outlet details and our team will reach out on WhatsApp to give you a live
              walkthrough and explain the right setup for your counters.
            </p>
          </div>

          <ul className="relative mt-6 space-y-3.5 text-sm text-emerald-50">
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#63C24B]" />
              <span>15-minute live walkthrough covering billing, KOT, reports, and staff controls.</span>
            </li>
            <li className="flex items-start gap-3">
              <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#63C24B]" />
              <span>Our booking team contacts you directly on WhatsApp or phone to schedule.</span>
            </li>
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#63C24B]" />
              <span>No need to pick a plan now—we will guide you through the best option during the demo.</span>
            </li>
          </ul>
        </ScrollReveal>

        <ScrollReveal
          direction="left"
          distance={26}
          delay={80}
          className="rounded-[2rem] border border-green-900/10 bg-white p-6 shadow-xl shadow-green-950/5 sm:p-8"
        >
          <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Schedule your live demo</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Fill in your details below and our team will get in touch shortly.
          </p>

          {submitted ? (
            <div
              role="status"
              className="mt-6 space-y-2 rounded-2xl border border-[#C8EA9E] bg-[#F2FAE6] p-6 text-[#174C23]"
            >
              <div className="flex items-center gap-2 text-base font-extrabold">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E9240]" />
                <span>Demo request received!</span>
              </div>
              <p className="text-sm leading-6">
                Thank you for booking a demo. Our team will contact you on WhatsApp or phone to schedule
                your live walkthrough and explain everything step by step.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#247634] underline"
              >
                Book another demo
              </button>
            </div>
          ) : (
            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2">
                {[
                  ["name", "Your name", "text", true, "name", "Arjun Kumar"],
                  ["phone", "WhatsApp / Phone number", "tel", true, "tel", "+91 98765 43210"],
                  ["email", "Email address", "email", true, "email", "owner@restaurant.com"],
                  ["restaurant", "Restaurant name", "text", true, undefined, "Spice Route Kitchen"],
                  ["city", "City", "text", false, "address-level2", "Chennai"],
                ].map(([name, label, type, required, autoComplete, placeholder]) => (
                  <label key={String(name)} className="block text-sm font-semibold">
                    {String(label)}
                    <input
                      name={String(name)}
                      type={String(type)}
                      required={Boolean(required)}
                      autoComplete={autoComplete as string | undefined}
                      placeholder={String(placeholder)}
                      className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                    />
                  </label>
                ))}

                <label className="block text-sm font-semibold">
                  Outlet type
                  <select
                    name="outletType"
                    defaultValue="Fine Dine"
                    className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                  >
                    <option value="Fine Dine">Fine Dine</option>
                    <option value="QSR & Fast Food">QSR &amp; Fast Food</option>
                    <option value="Cafe & Bakery">Cafe &amp; Bakery</option>
                    <option value="Cloud Kitchen">Cloud Kitchen</option>
                  </select>
                </label>
              </div>

              <label className="block text-sm font-semibold">
                Notes (optional)
                <textarea
                  name="message"
                  rows={2}
                  className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-[#FBFDF9] p-3 text-sm outline-none focus:border-[#2E9240]"
                  placeholder="Preferred time for a call or number of counters"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="btn-shimmer inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#39A94B] to-[#247634] px-7 py-3.5 text-sm font-extrabold text-white shadow-brand transition hover:from-[#2E9240] hover:to-[#1D5E2B] hover:-translate-y-0.5 disabled:opacity-60"
              >
                {submitting ? "Booking demo..." : "Book a Demo"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}
