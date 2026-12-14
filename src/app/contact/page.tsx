"use client";

import React, { useState } from "react";
import { Phone, Mail, MapPin, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { ScrollProgressBar } from "@/components/marketing/ScrollMotion";
import { usePos } from "@/context/PosContext";

export default function ContactPage() {
  const { addDemoLead } = usePos();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    restaurantName: "",
    phone: "",
    email: "",
    city: "",
    outletCount: "1 Outlet",
    outletType: "Fine Dine",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.restaurantName) return;
    addDemoLead(form);
    setSubmitted(true);
    setForm({
      name: "",
      restaurantName: "",
      phone: "",
      email: "",
      city: "",
      outletCount: "1 Outlet",
      outletType: "Fine Dine",
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FCF2]">
      <ScrollProgressBar />
      <MarketingHeader />

      {/* Signature Deep-Emerald Contact Hero */}
      <section
        style={{
          background:
            "radial-gradient(circle at 80% 20%, rgba(57,169,75,0.24) 0%, transparent 45%), linear-gradient(135deg, #071D12 0%, #0E3320 52%, #13442A 100%)",
        }}
        className="border-b border-emerald-400/20 pt-14 pb-24 text-white relative overflow-hidden"
      >
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] border border-emerald-300/25 text-[#8CF29E] text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#F8C146]" />
            Book a Free Demo
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Talk to our restaurant{" "}
            <span className="bg-gradient-to-r from-[#8CF29E] to-[#C8F59E] bg-clip-text text-transparent">
              POS specialists.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-emerald-100/80 max-w-2xl mx-auto leading-relaxed">
            Get a live 20-minute walkthrough tailored to your outlet format, printer hardware, and Swiggy/Zomato setup.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-12 pb-20 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Deep-Emerald Contact Card */}
          <div
            style={{
              background:
                "linear-gradient(155deg, #092416 0%, #103A24 60%, #0A2819 100%)",
            }}
            className="lg:col-span-5 rounded-3xl p-7 sm:p-8 border border-emerald-400/25 shadow-[0_24px_60px_-18px_rgba(4,20,12,0.45)] text-white space-y-6"
          >
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#7CE88F] mb-2">
                Direct Support &amp; Sales
              </p>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                We&apos;re live 24×7 for Indian hospitality teams.
              </h2>
            </div>

            <div className="space-y-4 text-sm pt-2 border-t border-emerald-300/15">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 text-[#7CE88F] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-white">Sales &amp; 24×7 Support</p>
                  <p className="text-emerald-100/80">+91 1800-212-8900</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 text-[#7CE88F] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-white">Email Us</p>
                  <p className="text-emerald-100/80">sales@dinepulse.in · support@dinepulse.in</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 text-[#7CE88F] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-white">Headquarters</p>
                  <p className="text-emerald-100/80">100 Feet Road, Indiranagar, Bengaluru 560038</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 text-[#F8C146] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-white">Onboarding Turnaround</p>
                  <p className="text-emerald-100/80">Under 24 hours with complimentary menu digitization</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#D4EBC2] shadow-elevated">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#E6F9ED] text-[#247634] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-extrabold text-[#0B2317]">We&apos;ve received your request!</h2>
                <p className="text-sm text-[#445B4E] max-w-md mx-auto">
                  Our onboarding specialist will contact you within 15 minutes to schedule your personalized demo.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F3823] to-[#2E9240] text-white text-sm font-bold shadow-brand"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-xl font-extrabold text-[#0B2317]">Request Your Personalized Demo</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Full Name *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Arun Krishnan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFE4BE] bg-[#FAFDFA] text-sm focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Restaurant Name *</label>
                    <input
                      required
                      value={form.restaurantName}
                      onChange={(e) => setForm({ ...form, restaurantName: e.target.value })}
                      placeholder="e.g. Southern Spice Kitchen"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFE4BE] bg-[#FAFDFA] text-sm focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Phone Number *</label>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98450 00000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFE4BE] bg-[#FAFDFA] text-sm focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Work Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="owner@restaurant.in"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFE4BE] bg-[#FAFDFA] text-sm focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">City</label>
                    <input
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Chennai / Bengaluru / Mumbai"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFE4BE] bg-[#FAFDFA] text-sm focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Outlet Format</label>
                    <select
                      value={form.outletType}
                      onChange={(e) => setForm({ ...form, outletType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFE4BE] bg-[#FAFDFA] text-sm focus:outline-none focus:border-[#2E9240] focus:ring-2 focus:ring-[#2E9240]/15"
                    >
                      <option>Fine Dine</option>
                      <option>QSR &amp; Fast Food</option>
                      <option>Cafe &amp; Bakery</option>
                      <option>Cloud Kitchen</option>
                      <option>Food Court</option>
                      <option>Bar &amp; Brewery</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Number of Outlets</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["1 Outlet", "2-5 Outlets", "6+ Chain"].map((cnt) => (
                      <button
                        type="button"
                        key={cnt}
                        onClick={() => setForm({ ...form, outletCount: cnt })}
                        className={`py-2.5 rounded-xl text-xs font-extrabold border transition ${
                          form.outletCount === cnt
                            ? "bg-[#0C2B1B] border-[#0C2B1B] text-[#8CF29E] shadow-xs"
                            : "border-[#CFE4BE] bg-[#FAFDFA] text-[#2C4736] hover:bg-[#EFF8E2]"
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-shimmer w-full py-3.5 rounded-full bg-gradient-to-r from-[#0F3823] via-[#1C5E3A] to-[#2E9240] hover:brightness-110 text-white font-extrabold text-sm shadow-brand transition"
                >
                  Schedule Free Demo →
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
