"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Users,
  Sparkles,
  CheckCircle2,
  Armchair,
  Copy,
  Check,
  Utensils,
  Sun,
  Moon,
  MapPin,
  PartyPopper,
  Lock,
  LogIn,
  UserPlus,
  ShieldCheck,
} from "lucide-react";
import { DiningTable, TableReservation } from "@/types/pos";

interface TableBookingSectionProps {
  brandTitle: string;
  addressText: string;
  outletId: string;
  outletSlug: string;
  tables: DiningTable[];
  heroGradient: string;
  heroBg: string;
  isDark: boolean;
  isRoyal: boolean;
  headingFontClass: string;
  cardSurfaceClass: string;
  mutedTextClass: string;
  primaryAccentBg: string;
  accentTextClass: string;
  isAuthenticated: boolean;
  onRequireLogin: (defaultTab?: "login" | "register") => void;
  initialName?: string;
  initialPhone?: string;
  initialEmail?: string;
  compact?: boolean;
  onCreateReservation: (payload: {
    outletId: string;
    outletSlug: string;
    guestName: string;
    guestPhone: string;
    guestEmail?: string;
    partySize: number;
    date: string;
    timeSlot: string;
    seatingPreference: TableReservation["seatingPreference"];
    specialRequests?: string;
  }) => Promise<TableReservation|null>;
}

const PARTY_SIZES = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const LUNCH_SLOTS = [
  { time: "12:00 PM", status: "Available" },
  { time: "12:30 PM", status: "Available" },
  { time: "1:00 PM", status: "Popular" },
  { time: "1:30 PM", status: "Popular" },
  { time: "2:00 PM", status: "Available" },
  { time: "2:30 PM", status: "Available" },
];
const DINNER_SLOTS = [
  { time: "6:30 PM", status: "Available" },
  { time: "7:00 PM", status: "Available" },
  { time: "7:30 PM", status: "Popular" },
  { time: "8:00 PM", status: "Fast Filling" },
  { time: "8:30 PM", status: "Fast Filling" },
  { time: "9:00 PM", status: "Popular" },
  { time: "9:30 PM", status: "Available" },
  { time: "10:00 PM", status: "Available" },
];
const OCCASIONS = [
  "Family Dinner",
  "Birthday",
  "Anniversary",
  "Date Night",
  "Business Lunch",
  "Celebration",
];
const SEATING_ZONES: {
  id: TableReservation["seatingPreference"];
  label: string;
  note: string;
}[] = [
  { id: "Main Hall", label: "Main Hall", note: "Lively central dining" },
  { id: "AC Lounge", label: "AC Lounge", note: "Plush & quiet booths" },
  { id: "Rooftop Patio", label: "Rooftop Patio", note: "Open-air evening breeze" },
  { id: "Any", label: "Any Available", note: "Fastest seating" },
];

export function TableBookingSection({
  brandTitle,
  addressText,
  outletId,
  outletSlug,
  tables,
  heroGradient,
  heroBg,
  isDark,
  isRoyal,
  headingFontClass,
  cardSurfaceClass,
  mutedTextClass,
  primaryAccentBg,
  accentTextClass,
  isAuthenticated,
  onRequireLogin,
  initialName = "",
  initialPhone = "",
  initialEmail = "",
  compact = false,
  onCreateReservation,
}: TableBookingSectionProps) {
  const upcomingDates = useMemo(() => {
    const days: { value: string; dayShort: string; dateNum: string; subLabel: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const dayShort = d.toLocaleDateString("en-IN", { weekday: "short" });
      const monthShort = d.toLocaleDateString("en-IN", { month: "short" });
      const dateNum = String(d.getDate());
      const subLabel = i === 0 ? "Today" : i === 1 ? "Tomorrow" : monthShort;
      const value =
        i === 0
          ? `Today (${dateNum} ${monthShort})`
          : i === 1
          ? `Tomorrow (${dateNum} ${monthShort})`
          : `${dayShort}, ${dateNum} ${monthShort}`;
      days.push({ value, dayShort, dateNum, subLabel });
    }
    return days;
  }, []);

  const [partySize, setPartySize] = useState(4);
  const [selectedDate, setSelectedDate] = useState(upcomingDates[0]?.value || "Today");
  const [mealPeriod, setMealPeriod] = useState<"lunch" | "dinner">("dinner");
  const [timeSlot, setTimeSlot] = useState("8:00 PM");
  const [seatingZone, setSeatingZone] =
    useState<TableReservation["seatingPreference"]>("Main Hall");
  const [selectedTableNumber, setSelectedTableNumber] = useState<string>("");
  const [occasion, setOccasion] = useState<string>("");

  const [guestName, setGuestName] = useState(initialName);
  const [guestPhone, setGuestPhone] = useState(initialPhone);
  const [guestEmail, setGuestEmail] = useState(initialEmail);
  const [specialNotes, setSpecialNotes] = useState("");
  const [confirmation, setConfirmation] = useState<TableReservation | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Sync if customer logs in while viewing page
  React.useEffect(() => {
    if (initialName && !guestName) setGuestName(initialName);
    if (initialPhone && !guestPhone) setGuestPhone(initialPhone);
    if (initialEmail && !guestEmail) setGuestEmail(initialEmail);
  }, [initialName, initialPhone, initialEmail, guestName, guestPhone, guestEmail]);

  const matchingTables = useMemo(() => {
    return tables.filter((t) => {
      if (seatingZone !== "Any" && t.section !== seatingZone) return false;
      return t.seats >= Math.min(partySize, 8);
    });
  }, [tables, seatingZone, partySize]);

  const slots = mealPeriod === "lunch" ? LUNCH_SLOTS : DINNER_SLOTS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireLogin("login");
      return;
    }
    if (!guestName.trim() || !guestPhone.trim()) return;

    const noteParts: string[] = [];
    if (selectedTableNumber) noteParts.push(`Preferred Table: ${selectedTableNumber}`);
    if (occasion) noteParts.push(`Occasion: ${occasion}`);
    if (specialNotes.trim()) noteParts.push(specialNotes.trim());

    const created = await onCreateReservation({
      outletId,
      outletSlug,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      guestEmail: guestEmail.trim() || undefined,
      partySize,
      date: selectedDate,
      timeSlot,
      seatingPreference: seatingZone,
      specialRequests: noteParts.length > 0 ? noteParts.join(" · ") : undefined,
    });
    if(!created)return;
    setConfirmation(created);
    setSpecialNotes("");
  };

  const handleCopyRef = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  const inputClass = isDark
    ? "bg-[#0B0F17] border-white/15 text-white placeholder:text-slate-500 focus:border-amber-400"
    : isRoyal
    ? "bg-[#FCFBF8] border-[#E5DAC2] text-[#1C1917] focus:border-[#8C6239]"
    : "bg-white border-[#DCEAD5] text-[#16212E] focus:border-[#2E9240]";

  const chipIdle = isDark
    ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
    : isRoyal
    ? "bg-[#FAF6EE] border-[#E7DEC8] text-[#4B3F2E] hover:border-[#8C6239]"
    : "bg-[#F8FCF5] border-[#DCEAD5] text-[#2C4736] hover:border-[#2E9240]";

  const chipActive = isDark
    ? "bg-amber-500 border-amber-400 text-slate-950 shadow-sm"
    : isRoyal
    ? "bg-[#8C6239] border-[#8C6239] text-white shadow-sm"
    : "bg-[#2E9240] border-[#2E9240] text-white shadow-sm";

  return (
    <div
      className={`rounded-3xl overflow-hidden border shadow-soft grid grid-cols-1 ${
        compact ? "" : "lg:grid-cols-12"
      } ${cardSurfaceClass}`}
    >
      {/* Left Branded Hospitality Showcase Panel (hidden in compact modal) */}
      {!compact && (
        <div
          style={{ background: isDark ? undefined : heroGradient }}
          className={`${
            isDark
              ? "bg-gradient-to-br from-[#0F172A] via-[#131C2E] to-[#1A1424] border-b lg:border-b-0 lg:border-r border-white/10"
              : heroBg
          } lg:col-span-4 p-6 sm:p-8 text-white flex flex-col justify-between gap-6`}
        >
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-extrabold">
              <Calendar className="w-3.5 h-3.5 text-[#FDE047]" /> Live Table Reservations
            </span>
            <h2 className={`text-2xl sm:text-3xl font-extrabold leading-tight ${headingFontClass}`}>
              Reserve Your Table at {brandTitle}
            </h2>
            <p className="text-sm text-gray-200 leading-relaxed">
              Pick your exact date, dining zone, preferred table, and time slot. Confirmed bookings sync instantly with our restaurant host stand.
            </p>
          </div>

          {/* Live Floor Summary Card */}
          <div className="rounded-2xl bg-black/25 border border-white/15 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold uppercase tracking-wider text-[#FDE047]">
                Live Floor Capacity
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 font-bold">
                Instant Sync
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {(["Main Hall", "AC Lounge", "Rooftop Patio"] as const).map((zone) => {
                const count = tables.filter((t) => t.section === zone).length;
                return (
                  <div key={zone} className="rounded-xl bg-white/10 p-2">
                    <p className="text-base font-extrabold text-white">{count}</p>
                    <p className="text-[10px] text-gray-200 truncate">{zone}</p>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-gray-300 flex items-center gap-1.5 pt-1 border-t border-white/10">
              <MapPin className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
              <span className="truncate">{addressText}</span>
            </p>
          </div>

          <div className="space-y-2 text-xs text-gray-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FDE047] shrink-0" />
              <span>Zero booking fee · Hold time 15 mins</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FDE047] shrink-0" />
              <span>Lunch 12:00–3:00 PM · Dinner 6:30–10:30 PM</span>
            </div>
          </div>
        </div>
      )}

      {/* Right Interactive Table Booking Builder */}
      <div className={`${compact ? "p-5 sm:p-6" : "lg:col-span-8 p-6 sm:p-8"}`}>
        {confirmation ? (
          /* VIP DIGITAL RESERVATION PASS */
          <div className="py-4 space-y-6">
            <div className="text-center space-y-2">
              <div
                className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${
                  isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-[#ECF9E6] text-[#1E873C]"
                }`}
              >
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className={`text-2xl font-extrabold ${headingFontClass}`}>
                Reservation requested
              </h3>
              <p className={`text-xs sm:text-sm ${mutedTextClass}`}>
                Your booking has been sent directly to {brandTitle}&apos;s floor host panel.
              </p>
            </div>

            <div
              className={`rounded-3xl border-2 border-dashed p-5 sm:p-6 space-y-4 ${
                isDark
                  ? "bg-[#0F172A] border-amber-400/40"
                  : isRoyal
                  ? "bg-[#FAF7F2] border-[#D4AF37]/60"
                  : "bg-[#F7FCF4] border-[#2E9240]/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/10">
                <div>
                  <p className={`text-[10px] font-extrabold uppercase tracking-widest ${accentTextClass}`}>
                    VIP Dining Pass · {brandTitle}
                  </p>
                  <p className="text-lg font-extrabold font-mono mt-0.5">{confirmation.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyRef(confirmation.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${chipIdle}`}
                >
                  {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedRef ? "Copied!" : "Copy Ref"}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className={`text-[10px] uppercase font-bold ${mutedTextClass}`}>Guest</p>
                  <p className="font-extrabold mt-0.5">{confirmation.guestName}</p>
                </div>
                <div>
                  <p className={`text-[10px] uppercase font-bold ${mutedTextClass}`}>Party Size</p>
                  <p className="font-extrabold mt-0.5">{confirmation.partySize} Guests</p>
                </div>
                <div>
                  <p className={`text-[10px] uppercase font-bold ${mutedTextClass}`}>Date &amp; Time</p>
                  <p className="font-extrabold mt-0.5">
                    {confirmation.date} · {confirmation.timeSlot}
                  </p>
                </div>
                <div>
                  <p className={`text-[10px] uppercase font-bold ${mutedTextClass}`}>Seating Zone</p>
                  <p className="font-extrabold mt-0.5">{confirmation.seatingPreference}</p>
                </div>
              </div>

              {confirmation.specialRequests && (
                <p className={`text-xs pt-2 border-t border-current/10 ${mutedTextClass}`}>
                  <strong>Notes:</strong> {confirmation.specialRequests}
                </p>
              )}
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className={`px-6 py-2.5 rounded-full text-xs font-extrabold shadow-brand transition ${primaryAccentBg}`}
              >
                Book Another Table
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* STEP 1: PARTY SIZE PILLS */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                <Users className={`w-3.5 h-3.5 ${accentTextClass}`} /> 1. Number of Guests
              </label>
              <div className="flex flex-wrap gap-2">
                {PARTY_SIZES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setPartySize(n);
                      setSelectedTableNumber("");
                    }}
                    className={`w-10 h-10 rounded-full border text-xs font-extrabold transition ${
                      partySize === n ? chipActive : chipIdle
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 2: 7-DAY LIVE CALENDAR STRIP */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className={`w-3.5 h-3.5 ${accentTextClass}`} /> 2. Select Date
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {upcomingDates.map((d) => {
                  const active = selectedDate === d.value;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setSelectedDate(d.value)}
                      className={`py-2.5 px-2 rounded-2xl border text-center transition ${
                        active ? chipActive : chipIdle
                      }`}
                    >
                      <p className="text-[10px] font-bold uppercase opacity-80">{d.dayShort}</p>
                      <p className="text-base font-extrabold leading-tight">{d.dateNum}</p>
                      <p className="text-[9px] font-bold truncate opacity-80">{d.subLabel}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 3: LUNCH / DINNER TOGGLE & TIME SLOTS */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className={`w-3.5 h-3.5 ${accentTextClass}`} /> 3. Choose Time Slot
                </label>
                <div
                  className={`inline-flex p-0.5 rounded-full border ${
                    isDark ? "bg-white/5 border-white/10" : "bg-[#F2F7EF] border-[#DCEAD5]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMealPeriod("lunch");
                      setTimeSlot("1:00 PM");
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold transition ${
                      mealPeriod === "lunch" ? primaryAccentBg : mutedTextClass
                    }`}
                  >
                    <Sun className="w-3 h-3" /> Lunch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMealPeriod("dinner");
                      setTimeSlot("8:00 PM");
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold transition ${
                      mealPeriod === "dinner" ? primaryAccentBg : mutedTextClass
                    }`}
                  >
                    <Moon className="w-3 h-3" /> Dinner
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((s) => {
                  const active = timeSlot === s.time;
                  return (
                    <button
                      key={s.time}
                      type="button"
                      onClick={() => setTimeSlot(s.time)}
                      className={`py-2 px-2.5 rounded-xl border text-center transition ${
                        active ? chipActive : chipIdle
                      }`}
                    >
                      <p className="text-xs font-extrabold">{s.time}</p>
                      <p className="text-[9px] font-bold opacity-75">{s.status}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 4: SEATING ZONE + VISUAL LIVE TABLE PICKER */}
            <div className="space-y-3">
              <label className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                <Armchair className={`w-3.5 h-3.5 ${accentTextClass}`} /> 4. Seating Zone &amp; Preferred Table
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SEATING_ZONES.map((z) => {
                  const active = seatingZone === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        setSeatingZone(z.id);
                        setSelectedTableNumber("");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        active ? chipActive : chipIdle
                      }`}
                    >
                      <p className="text-xs font-extrabold">{z.label}</p>
                      <p className="text-[10px] opacity-75 truncate">{z.note}</p>
                    </button>
                  );
                })}
              </div>

              {matchingTables.length > 0 && (
                <div className="space-y-1.5">
                  <p className={`text-[11px] font-bold ${mutedTextClass}`}>
                    Optional: Pick a specific table in {seatingZone} ({matchingTables.length} tables fit {partySize}+ guests):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTableNumber("")}
                      className={`px-3 py-1.5 rounded-full border text-[11px] font-extrabold transition ${
                        selectedTableNumber === "" ? chipActive : chipIdle
                      }`}
                    >
                      Best Available
                    </button>
                    {matchingTables.map((t) => {
                      const active = selectedTableNumber === t.number;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTableNumber(t.number)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-extrabold transition ${
                            active ? chipActive : chipIdle
                          }`}
                        >
                          <Utensils className="w-3 h-3" />
                          <span>{t.number}</span>
                          <span className="opacity-75">({t.seats}p)</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* STEP 5: OCCASION + GUEST DETAILS */}
            <div className="space-y-3 pt-2 border-t border-current/10">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <PartyPopper className={`w-3.5 h-3.5 ${accentTextClass}`} /> 5. Occasion &amp; Guest Details
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {OCCASIONS.map((occ) => (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setOccasion((prev) => (prev === occ ? "" : occ))}
                      className={`px-3 py-1 rounded-full border text-[11px] font-bold transition ${
                        occasion === occ ? chipActive : chipIdle
                      }`}
                    >
                      {occ}
                    </button>
                  ))}
                </div>
              </div>

              {!isAuthenticated ? (
                <div
                  className={`rounded-2xl border-2 border-dashed p-5 space-y-3.5 ${
                    isDark
                      ? "bg-amber-500/10 border-amber-400/40 text-amber-100"
                      : isRoyal
                      ? "bg-[#FAF5EB] border-[#D4AF37]/60 text-[#3F3426]"
                      : "bg-[#F4FBF0] border-[#2E9240]/35 text-[#16212E]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isDark
                          ? "bg-amber-500/20 text-amber-300"
                          : isRoyal
                          ? "bg-[#EFE6D5] text-[#6E4B27]"
                          : "bg-[#ECF9E6] text-[#1E873C]"
                      }`}
                    >
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold">Customer Login Required to Confirm Booking</p>
                      <p className={`text-xs leading-relaxed ${mutedTextClass}`}>
                        Sign in or create a free guest account to reserve{" "}
                        <strong>
                          {partySize} {partySize === 1 ? "Guest" : "Guests"} · {selectedDate} · {timeSlot}
                        </strong>{" "}
                        ({seatingZone}
                        {selectedTableNumber ? ` · ${selectedTableNumber}` : ""}). Your booking status will sync live to your account.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onRequireLogin("login")}
                      className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold shadow-brand transition ${primaryAccentBg}`}
                    >
                      <LogIn className="w-3.5 h-3.5" /> Sign In to Confirm Table
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequireLogin("register")}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border text-xs font-extrabold transition ${chipIdle}`}
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Create Guest Account
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                      isDark
                        ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-300"
                        : "bg-[#ECF9E6] border-[#CBE6B8] text-[#1E873C]"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      Verified Guest: <strong>{guestName || initialName}</strong> · Booking syncs to your account &amp; restaurant host panel
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Guest Full Name *"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputClass}`}
                    />
                    <input
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="10-Digit Mobile Number *"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="Email (Optional, for confirmation)"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputClass}`}
                    />
                    <input
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      placeholder="Special requests (cake, baby chair, quiet corner...)"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <button
                    type="submit"
                    className={`w-full py-3.5 rounded-full text-sm font-extrabold shadow-brand transition ${primaryAccentBg}`}
                  >
                    Confirm Table for {partySize} {partySize === 1 ? "Guest" : "Guests"} · {timeSlot} →
                  </button>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
