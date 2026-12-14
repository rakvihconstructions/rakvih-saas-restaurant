"use client";

import React, { useState } from "react";
import { Phone, Mail, MapPin, CheckCircle2, Clock, Sparkles, AlertCircle } from "lucide-react";
import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";
import { ScrollProgressBar } from "@/components/marketing/ScrollMotion";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    restaurantName: "",
    phone: "",
    email: "",
    city: "",
    plan: "Growth Suite" as "Core POS" | "Growth Suite" | "Enterprise",
    outletCount: "1 Outlet",
    outletType: "Fine Dine",
  });

  const [cycle,setCycle]=useState("annual");
  React.useEffect(()=>{
    const params=new URLSearchParams(location.search),plan=params.get("plan");
    if(plan==="Core POS"||plan==="Growth Suite"||plan==="Enterprise")setForm(f=>({...f,plan}));
    if(params.get("cycle")==="monthly")setCycle("monthly");
  },[]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.restaurantName || !form.email) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName: form.name.trim(),
          brandName: form.restaurantName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim().toLowerCase(),
          city: form.city.trim() || "India",
          plan: form.plan,cycle,
          outletCount: form.outletCount,
          outletType: form.outletType,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not submit your request. Please try again.");
        setSubmitting(false);
        return;
      }

      setSubmitted(true);
      setForm({
        name: "",
        restaurantName: "",
        phone: "",
        email: "",
        city: "",
        plan: "Growth Suite",
        outletCount: "1 Outlet",
        outletType: "Fine Dine",
      });
    } catch {
      setError("Network error while submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
            Book a Free 30-Day Demo Trial
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Talk to our restaurant{" "}
            <span className="bg-gradient-to-r from-[#8CF29E] to-[#C8F59E] bg-clip-text text-transparent">
              POS specialists.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-emerald-100/80 max-w-2xl mx-auto leading-relaxed">
            Submit your restaurant details and preferred package. Once approved, you’ll receive a private email link to set your password.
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
                  <p className="text-emerald-100/80">sales@rakvih.in · support@rakvih.in</p>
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
                  <p className="font-extrabold text-white">Verified Trial Approval</p>
                  <p className="text-emerald-100/80">30-day free trial activated after review with your own isolated workspace</p>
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
                <h2 className="text-2xl font-extrabold text-[#0B2317]">Trial Request Submitted!</h2>
                <p className="text-sm text-[#445B4E] max-w-md mx-auto">
                  Check your inbox for a secure invitation once your trial is approved. You’ll set your own password.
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
                <h2 className="text-xl font-extrabold text-[#0B2317]">Request Your 30-Day Free Trial</h2><select aria-label="Billing cycle" value={cycle} onChange={e=>setCycle(e.target.value)} className="rounded-xl border px-3 py-2 text-sm"><option value="annual">Annual billing</option><option value="monthly">Monthly billing</option></select>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Owner Full Name *</label>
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
                    <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Work Email (Owner Login ID) *</label>
                    <input
                      type="email"
                      required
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
                  <label className="block text-xs font-bold text-[#1F3A2A] mb-1">Select Package *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: "Core POS", sub: cycle==="monthly"?"₹1,099/mo":"₹10,000/yr" },
                        { id: "Growth Suite", sub: cycle==="monthly"?"₹1,899/mo":"₹18,000/yr" },
                        { id: "Enterprise", sub: cycle==="monthly"?"₹2,999/mo":"₹28,000/yr" },
                      ] as const
                    ).map((pkg) => (
                      <button
                        type="button"
                        key={pkg.id}
                        onClick={() => setForm({ ...form, plan: pkg.id })}
                        className={`p-3 rounded-xl text-left border transition ${
                          form.plan === pkg.id
                            ? "bg-[#0C2B1B] border-[#0C2B1B] text-[#8CF29E] shadow-xs"
                            : "border-[#CFE4BE] bg-[#FAFDFA] text-[#2C4736] hover:bg-[#EFF8E2]"
                        }`}
                      >
                        <p className="text-xs font-extrabold">{pkg.id}</p>
                        <p className="text-[11px] opacity-80">{pkg.sub}</p>
                      </button>
                    ))}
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
                  disabled={submitting}
                  className="btn-shimmer w-full py-3.5 rounded-full bg-gradient-to-r from-[#0F3823] via-[#1C5E3A] to-[#2E9240] hover:brightness-110 text-white font-extrabold text-sm shadow-brand transition disabled:opacity-60"
                >
                  {submitting ? "Submitting Request..." : "Submit Demo & Trial Request →"}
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
