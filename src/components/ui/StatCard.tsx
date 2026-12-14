import React from "react";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  subtextTone?: "neutral" | "positive" | "warning" | "danger";
  icon?: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  sparkColor?: "green" | "gold" | "lavender" | "mint";
}

const SPARK_COLORS = {
  green: { stroke: "#2E9E52", fill: "#D4F5DE" },
  gold: { stroke: "#E8A225", fill: "#FDECC2" },
  lavender: { stroke: "#8D6AF6", fill: "#E5DCFF" },
  mint: { stroke: "#22A366", fill: "#CCF5E3" },
};

export function StatCard({
  label,
  value,
  subtext,
  subtextTone = "neutral",
  icon: Icon,
  iconBg = "bg-[#C8F2D6]",
  iconColor = "text-[#1E873C]",
  sparkColor = "green",
}: StatCardProps) {
  const toneClass =
    subtextTone === "positive"
      ? "text-[#1E873C]"
      : subtextTone === "warning" || subtextTone === "danger"
        ? "text-[#C47D0E]"
        : "text-[#6D8276]";

  const spark = SPARK_COLORS[sparkColor];

  return (
    <div className="bg-white rounded-3xl p-5 border border-[#EBF3E6] shadow-soft hover:shadow-elevated transition relative overflow-hidden flex items-center gap-4">
      {Icon && (
        <div
          className={`w-12 h-12 rounded-full ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}

      <div className="min-w-0 flex-1 relative z-10">
        <p className="text-xs font-semibold text-[#6D8276] truncate">{label}</p>
        <p className="text-2xl font-extrabold text-[#16212E] tracking-tight mt-0.5 leading-tight">
          {value}
        </p>
        {subtext && (
          <p className={`text-[11px] font-bold mt-1 truncate ${toneClass}`}>
            {subtextTone === "positive" ? "↑ " : ""}
            {subtext}
          </p>
        )}
      </div>

      {/* Subtle mini sparkline wave matching reference image */}
      <svg
        viewBox="0 0 80 34"
        fill="none"
        className="w-20 h-9 shrink-0 absolute right-2 bottom-1.5 opacity-80 pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M2 28 C16 26, 22 18, 34 20 C46 22, 52 10, 64 12 C70 13, 74 6, 78 5 L78 34 L2 34 Z"
          fill={spark.fill}
          fillOpacity="0.65"
        />
        <path
          d="M2 28 C16 26, 22 18, 34 20 C46 22, 52 10, 64 12 C70 13, 74 6, 78 5"
          stroke={spark.stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
