"use client";

import { useState } from "react";
import { Utensils, CreditCard, Printer, Table2, ListPlus, Send, Clock, Bell, CookingPot, HandPlatter, Settings, Users, ClipboardCheck, Receipt, Smartphone, ChefHat, BarChart3, Check, ArrowUpRight, ShieldCheck, WifiOff } from "lucide-react";
import Link from "next/link";
import { ScrollReveal, ScrollTiltShowcase, ScrollParallaxTrack } from "./ScrollMotion";

const ROLES = [
  {
    icons: [Utensils, Receipt, CreditCard, Printer],
    label: "Cashier POS", icon: Receipt, tag: "AT THE COUNTER",
    title: "Every bill, from the first dish to settlement.",
    description: "Keep dine-in and takeaway orders organised. Add dishes to running bills, calculate GST, record payments and give guests a printed receipt.",
    tasks: ["Create and update restaurant bills", "Save customer details with the bill", "Reconcile the counter at closing"],
    screen: "Counter workspace", steps: ["Choose dishes", "Review bill & GST", "Record payment", "Print receipt"],
    note: "A clear path through a busy counter shift.",
  },
  {
    icons: [Table2, ListPlus, Send, Clock],
    label: "Waiter app", icon: Smartphone, tag: "ON THE FLOOR",
    title: "Take the order where the conversation happens.",
    description: "Give the floor team a table-focused workspace. Select the table, send dishes to the kitchen and add another round without starting a separate bill.",
    tasks: ["See table and order status", "Send dishes from the waiter device", "Add items to an existing table bill"],
    screen: "Table service workspace", steps: ["Select table", "Add guest orders", "Send to kitchen", "Follow service status"],
    note: "Keep the floor and counter working from the same order.",
  },
  {
    icons: [Receipt, CookingPot, Bell, HandPlatter],
    label: "Kitchen display", icon: ChefHat, tag: "BEHIND THE PASS",
    title: "Make the next ticket easy to find and follow.",
    description: "Bring incoming restaurant orders into the kitchen queue. Filter by station, follow preparation and mark dishes ready so the service team knows what comes next.",
    tasks: ["View incoming kitchen tickets", "Track preparing and ready statuses", "Keep pickup tokens visible at the counter"],
    screen: "Kitchen workspace", steps: ["Receive ticket", "Start preparation", "Mark order ready", "Hand over for service"],
    note: "A shared order queue for a coordinated kitchen.",
  },
  {
    icons: [Settings, Users, BarChart3, ClipboardCheck],
    label: "Owner dashboard", icon: BarChart3, tag: "IN THE BACK OFFICE",
    title: "See the operation beyond the counter.",
    description: "Manage menus, staff access and ingredient records from your restaurant dashboard. Review recorded sales and payment totals to understand how the shift finished.",
    tasks: ["Manage menus, tables and staff access", "Review purchases and ingredient stock", "Check sales, GST and closing reports"],
    screen: "Management workspace", steps: ["Set up the restaurant", "Manage team access", "Review recorded sales", "Check closing reports"],
    note: "Day-to-day operations and reports in one place.",
  },
];

const WORKFLOW_TAGS = [
  "Counter POS Billing",
  "Tableside Waiter App",
  "Live Kitchen Display",
  "Pickup Token Screen",
  "GST & Z-Reports",
  "Recipe Stock Tracking",
  "Role-Based Access",
  "Offline Wi-Fi Mode",
];

function RolePreview({ index }: { index: number }) {
  return (
    <span aria-hidden="true" className="role-preview">
      {index === 0 && <span className="mini-bill">TABLE 08<br/>2 × Dosa<br/>2 × Coffee<b>₹340</b></span>}
      {index === 1 && <span className="mini-floor">{["01","02","03","04","05","06"].map(n => <b key={n}>{n}</b>)}</span>}
      {index === 2 && ["PREP", "READY"].map((state,i) => <span key={state} className="mini-kot">#10{i+1}<b>{state}</b></span>)}
      {index === 3 && <span className="mini-sales">{[28,50,37,72,55,90,80].map(h => <i key={h} style={{height:h+"%"}}/>)}</span>}
    </span>
  );
}

export function TeamWorkspace() {
  const [active, setActive] = useState(0);
  const role = ROLES[active];
  return (
    <section className="team-stage relative overflow-hidden px-5 py-8 sm:px-8 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-[#39A94B]/15 blur-3xl animate-aurora" />
      <div className="relative mx-auto max-w-7xl">
        <ScrollReveal direction="scale" delay={0}>
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#9BD966]">One restaurant. A connected team.</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">A workspace for <em className="font-serif font-normal text-[#9BD966]">your team.</em></h2>
            <p className="mt-3 text-sm leading-7 text-green-100/80 sm:text-base">Select a role to see how each person handles their part of a shift.</p>
          </div>
        </ScrollReveal>

        {/* Scroll-driven horizontal parallax ribbon unique to Team Workspace */}
        <div className="mt-5">
          <ScrollParallaxTrack items={WORKFLOW_TAGS} direction={1} dark />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" role="tablist" aria-label="Restaurant team workspaces">
          {ROLES.map(({ label, icon: Icon }, index) => (
            <ScrollReveal key={label} direction="up" distance={26} delay={index * 80} className="h-full">
              <button type="button" role="tab" id={`team-tab-${index}`} aria-selected={index === active} aria-controls="team-workspace-panel"
                tabIndex={index === active ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={(event) => {
                  let next = index;
                  if (event.key === "ArrowRight") next = (index + 1) % ROLES.length;
                  else if (event.key === "ArrowLeft") next = (index + ROLES.length - 1) % ROLES.length;
                  else if (event.key === "Home") next = 0;
                  else if (event.key === "End") next = ROLES.length - 1;
                  else return;
                  event.preventDefault();
                  setActive(next);
                  document.getElementById(`team-tab-${next}`)?.focus();
                }}
                className="role-card w-full h-full">
                <span className="flex items-center justify-between"><Icon size={20}/><span className="font-mono text-xs opacity-85">0{index+1}</span></span>
                <RolePreview index={index}/>
                <span className="flex items-center justify-between gap-1">{label}<ArrowUpRight className="shrink-0 transition-transform duration-300" size={16}/></span>
              </button>
            </ScrollReveal>
          ))}
        </div>
        <div id="team-workspace-panel" role="tabpanel" aria-labelledby={`team-tab-${active}`} tabIndex={0} className="mt-5 grid overflow-hidden rounded-[2rem] bg-[#fffdf4] shadow-elevated lg:grid-cols-2">
          <div key={`copy-${active}`} className="self-center p-6 motion-safe:animate-panel-glide sm:p-8 lg:p-10">
            <p className="flex items-center gap-3 text-[11px] font-extrabold tracking-[0.18em] text-[#247634]"><role.icon className="size-10 rounded-2xl bg-[#E4F5CC] p-2 text-[#247634]"/>{role.tag}</p>
            <h3 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-[#0B2317] sm:text-3xl xl:text-4xl">
              {active === 0 ? <>Every bill, from the first dish <em className="font-serif font-normal text-[#2E9240]">to settlement.</em></> : role.title}</h3>
            <p className="mt-3.5 text-sm leading-7 text-slate-600">{role.description}</p>
            <ul className="mt-5 space-y-3">
              {role.tasks.map((task) => <li key={task} className="flex items-start gap-3 text-sm font-semibold text-[#1D5E2B]"><Check className="h-5 w-5 shrink-0 rounded-full bg-[#E4F5CC] p-0.5 text-[#247634]" />{task}</li>)}
            </ul>
            <Link href="/features" className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#39A94B] to-[#247634] px-5 py-2.5 text-sm font-bold text-white shadow-brand transition hover:from-[#2E9240] hover:to-[#1D5E2B]">Explore software features <ArrowUpRight className="h-4 w-4" /></Link>
          </div>
          <div className="workflow-board flex flex-col justify-center p-4 sm:p-8">
            <h4 className="mb-4 flex items-center gap-3 text-base font-extrabold text-[#103821]">
              {role.screen}<span className="h-px flex-1 bg-green-900/20"/>
            </h4>
            <ol key={active} className="grid grid-cols-2 gap-3 sm:gap-3.5">
              {role.steps.map((step, index) => {
                const Icon = role.icons[index];
                return (
                  <li key={step} style={{ animationDelay: index*70+"ms" }}
                    className="workflow-tile group relative flex min-h-32 flex-col justify-between gap-4 overflow-hidden rounded-3xl p-4 sm:min-h-36 sm:p-5">
                    <div className="flex items-center justify-between">
                      <Icon className="transition-transform motion-safe:group-hover:-rotate-12" size={26} strokeWidth={1.6}/>
                      <span className="font-mono text-xs">0{index+1}</span>
                    </div>
                    <span className="relative max-w-36 text-sm font-extrabold leading-tight sm:text-base">{step}</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-sm leading-6 text-[#345942]">{role.note}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {[{ icon: ShieldCheck, title: "Access that fits the role", text: "Assign staff permissions so each team member can use the screens they need." }, { icon: WifiOff, title: "Keep service moving on restaurant Wi-Fi", text: "A configured Windows local counter supports connected restaurant devices during an internet outage, with sales reconciled when online." }].map(({ icon: Icon, title, text }, idx) => (
            <ScrollReveal key={title} direction={idx === 0 ? "right" : "left"} distance={24} delay={idx * 90}>
              <div className="flex h-full items-start gap-4 rounded-2xl border border-white/15 bg-white/5 p-4 transition-colors hover:bg-white/10 sm:p-5"><Icon className="size-10 shrink-0 rounded-2xl bg-[#39A94B]/20 p-2 text-[#9BD966]" /><div><h3 className="text-base font-extrabold text-white">{title}</h3><p className="mt-1 text-sm leading-6 text-green-50/75">{text}</p></div></div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SoftwarePlansCTA() {
  return (
    <section className="bg-[#F8FCF5] px-5 py-8 sm:px-8 sm:py-10">
      {/* 3D Scroll-Driven Perspective Tilt-into-Focus unique to Plans CTA */}
      <ScrollTiltShowcase className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-[28px] border border-emerald-300/20 bg-gradient-to-br from-[#092416] via-[#103A24] to-[#17482C] p-6 text-white shadow-elevated sm:p-9 lg:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-[380px] w-[380px] rounded-full border-[50px] border-[#63C24B]/[0.07] animate-orbit" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <ScrollReveal direction="right" distance={30}>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#9BD966]">Your next shift starts here</p>
                <h2 className="mt-3 max-w-xl text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">Choose software that fits your restaurant.</h2>
                <p className="mt-4 max-w-lg text-sm leading-7 text-emerald-100/75">From a café counter to a full-service dining room, start with the tools your team needs. Compare plans, review the included modules and choose monthly or annual billing.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/pricing" className="demo-link btn-shimmer group inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold">View software plans <ArrowUpRight className="h-4 w-4 transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" /></Link>
                  <Link href="/contact" className="inline-flex items-center rounded-full border border-emerald-200/30 bg-white/5 px-6 py-3 text-sm font-bold transition hover:bg-white/10">Talk to Rakvih</Link>
                </div>
              </div>
            </ScrollReveal>
            <div className="rounded-3xl border border-emerald-200/20 bg-[#061D12]/50 p-5 backdrop-blur sm:p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-100/60">A considered start</p>
              <ol className="mt-4 space-y-4">
                {[
                  ["Find your fit", "Compare Core POS, Growth Suite and Enterprise for your restaurant format."],
                  ["Choose your tools", "Review billing, kitchen, stock and team access included in your plan."],
                  ["Prepare your workspace", "Set up your menu, tables and staff before the first shift."],
                ].map(([title, text], index) => (
                  <ScrollReveal key={title} direction="left" distance={22} delay={index * 90}>
                    <li className="flex gap-3.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#63C24B]/35 bg-[#39A94B]/20 text-xs font-extrabold text-[#9BD966]">0{index + 1}</span><div><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-xs leading-5 text-emerald-100/65">{text}</p></div></li>
                  </ScrollReveal>
                ))}
              </ol>
              <p className="mt-5 border-t border-emerald-200/15 pt-4 text-xs leading-5 text-[#F8C146]">Need help choosing? Send us your restaurant requirements.</p>
            </div>
          </div>
        </div>
      </ScrollTiltShowcase>
    </section>
  );
}
