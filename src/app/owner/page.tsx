"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  IndianRupee,
  Users,
  Star,
  ArrowRight,
  Calendar,
  BarChart3,
  UtensilsCrossed,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { StatCard } from "@/components/ui/StatCard";

export default function OwnerDashboardPage() {
  const { orders, menuItems, customers, currentBrandOutlet } = usePos();
  const [range, setRange] = useState("Last 30 Days");

  const validOrders = orders.filter((o) => o.status !== "cancelled");
  const liveSales = validOrders.reduce((s, o) => s + o.total, 0);
  const avgBill = validOrders.length ? Math.round(liveSales / validOrders.length) : 296;
  const recentOrders = validOrders.slice(0, 4);
  const topItems = menuItems.slice(0, 4);

  const statusPill = (status: string) => {
    if (status === "completed" || status === "bumped")
      return { label: "Completed", cls: "bg-[#E6F8EB] text-[#1E873C]" };
    if (status === "ready")
      return { label: "Delivered", cls: "bg-[#E0F5F0] text-[#0E7C66]" };
    return { label: "Preparing", cls: "bg-[#FFF3D6] text-[#B86E00]" };
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#16212E] tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#6D8276] mt-0.5">
            Welcome back, {currentBrandOutlet?.brandName || "Admin"}! Here&apos;s what&apos;s happening today.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E5EFE0] shadow-xs self-start sm:self-auto">
          <Calendar className="w-4 h-4 text-[#1E873C]" />
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="text-xs font-bold text-[#1A2E22] bg-transparent focus:outline-none cursor-pointer"
          >
            <option>Today</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* 4 KPI Cards (Exact Reference Palette: Mint, Gold, Lavender, Emerald) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Orders"
          value={240 + validOrders.length}
          subtext="+12% vs last period"
          subtextTone="positive"
          icon={ShoppingBag}
          iconBg="bg-[#B8F0CB]"
          iconColor="text-[#167936]"
          sparkColor="green"
        />
        <StatCard
          label="Total Revenue"
          value={`₹${(48750 + liveSales).toLocaleString("en-IN")}`}
          subtext="+18% vs last period"
          subtextTone="positive"
          icon={IndianRupee}
          iconBg="bg-[#FDE293]"
          iconColor="text-[#B46900]"
          sparkColor="gold"
        />
        <StatCard
          label="Active Customers"
          value={(1240 + customers.length).toLocaleString("en-IN")}
          subtext="+10% repeat diners"
          subtextTone="positive"
          icon={Users}
          iconBg="bg-[#D4C5FF]"
          iconColor="text-[#5B3BD4]"
          sparkColor="lavender"
        />
        <StatCard
          label="Avg Order Value"
          value={`₹${avgBill}`}
          subtext="+8% basket growth"
          subtextTone="positive"
          icon={Star}
          iconBg="bg-[#B6F2D9]"
          iconColor="text-[#0F7B52]"
          sparkColor="mint"
        />
      </div>

      {/* Middle Row: Sales Overview Chart + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Smooth Area-Line Sales Overview Chart */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-[#EBF3E6] shadow-soft flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base sm:text-lg font-extrabold text-[#16212E] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#1EA84B]" />
              <span>Sales Overview</span>
            </h2>
            <div className="flex items-center gap-4 text-xs font-bold text-[#6D8276]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1EA84B]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B4ECC4]" /> Orders
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 640 220" className="w-full min-w-[460px] h-56" role="img" aria-label="Sales trend chart">
              <defs>
                <linearGradient id="salesArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#28B457" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#28B457" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              {[30, 75, 120, 165, 195].map((y, idx) => (
                <g key={y}>
                  <line x1="42" y1={y} x2="625" y2={y} stroke="#EEF5EA" strokeWidth="1" />
                  <text x="34" y={y + 4} textAnchor="end" fontSize="10" fill="#8AA092" fontWeight="600">
                    {["40k", "30k", "20k", "10k", "0"][idx]}
                  </text>
                </g>
              ))}

              {/* Smooth Area Fill */}
              <path
                d="M50 172 C95 145, 130 132, 170 148 C215 162, 245 112, 290 128 C335 144, 365 92, 410 104 C455 116, 485 68, 535 52 C575 40, 600 66, 620 58 L620 195 L50 195 Z"
                fill="url(#salesArea)"
              />
              {/* Smooth Curve */}
              <path
                d="M50 172 C95 145, 130 132, 170 148 C215 162, 245 112, 290 128 C335 144, 365 92, 410 104 C455 116, 485 68, 535 52 C575 40, 600 66, 620 58"
                fill="none"
                stroke="#1EA84B"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Data Dots */}
              {[
                [50, 172],
                [112, 139],
                [170, 148],
                [235, 126],
                [290, 128],
                [355, 108],
                [410, 104],
                [472, 79],
                [535, 52],
                [620, 58],
              ].map(([cx, cy], i) => (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r="4.5"
                  fill="#FFFFFF"
                  stroke="#1EA84B"
                  strokeWidth="2.5"
                />
              ))}

              {/* X-Axis Labels */}
              {[
                { x: 50, label: "Nov 10" },
                { x: 192, label: "Nov 17" },
                { x: 335, label: "Nov 24" },
                { x: 478, label: "Dec 01" },
                { x: 615, label: "Dec 08" },
              ].map((tick) => (
                <text
                  key={tick.label}
                  x={tick.x}
                  y="214"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#6D8276"
                  fontWeight="600"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Recent Orders Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-[#EBF3E6] shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-extrabold text-[#16212E]">Recent Orders</h2>
            <Link
              href="/owner/orders"
              className="text-xs font-extrabold text-[#1E873C] hover:underline inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#F0F6EC]">
            {recentOrders.map((ord, idx) => {
              const badge = statusPill(ord.kotStatus || ord.status);
              const thumb =
                menuItems.find((m) => m.id === ord.items[0]?.menuItemId)?.image ||
                menuItems[idx % Math.max(1, menuItems.length)]?.image;
              return (
                <div key={ord.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {thumb && (
                      <img
                        src={thumb}
                        alt={ord.orderNumber}
                        className="w-11 h-11 rounded-2xl object-cover shrink-0 border border-[#EBF3E6]"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#16212E] truncate">
                        #{ord.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#7A9183] truncate">
                        {ord.tableNumber ? `Table ${ord.tableNumber}` : ord.channel}
                        {ord.customerName && ord.customerName !== "Walk-in Guest"
                          ? ` · ${ord.customerName}`
                          : ""}{" "}
                        · {ord.items.reduce((s, i) => s + i.quantity, 0)} items
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-[#16212E]">
                      ₹{ord.total}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Selling Items + Grow Your Restaurant Promo Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-[#EBF3E6] shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-[#16212E] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#1EA84B]" />
              <span>Top Selling Items</span>
            </h2>
            <Link
              href="/owner/menu"
              className="text-xs font-extrabold text-[#1E873C] hover:underline inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {topItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAFDF7] border border-[#EBF3E6] hover:border-[#BFE5B0] transition"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#16212E] line-clamp-2 leading-snug">
                    {item.name}
                  </p>
                  <p className="text-[11px] font-semibold text-[#7A9183] mt-0.5">
                    {124 - idx * 18} orders
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Grow Your Restaurant Promo Card (Exact Match to Reference) */}
        <div
          className="lg:col-span-4 rounded-3xl p-6 border border-[#D8EECD] shadow-soft flex items-center gap-4 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #EEF9E6 0%, #E1F4D5 100%)",
          }}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/80 text-[#1EA84B] flex items-center justify-center shrink-0 shadow-xs">
            <UtensilsCrossed className="w-7 h-7" />
          </div>
          <div className="space-y-2.5 relative z-10">
            <div>
              <h3 className="text-base font-extrabold text-[#16212E]">Grow Your Restaurant</h3>
              <p className="text-xs text-[#546B5D] leading-relaxed mt-0.5">
                Launch commission-free direct ordering &amp; smart GST reports across all branches.
              </p>
            </div>
            <Link
              href="/owner/reports"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#38AA4C] to-[#268B3C] hover:brightness-105 text-white text-xs font-extrabold shadow-brand transition"
            >
              <span>Explore Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
