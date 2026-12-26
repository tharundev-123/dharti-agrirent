"use client";

import React, { useId } from "react";

export type BadgeTone = "emerald" | "amber" | "danger" | "sky" | "lavender" | "neutral" | "lime";

export function StatusBadge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  const map: Record<BadgeTone, string> = {
    emerald: "bg-[#E4F5E9] text-[#0D3727] border-[#B7DFC5] shadow-[0_2px_8px_-4px_rgba(16,185,129,0.45)]",
    amber: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]/70 shadow-[0_2px_8px_-4px_rgba(245,158,11,0.4)]",
    danger: "bg-[#FFDAD6] text-[#93000A] border-[#FCA5A5]/80 shadow-[0_2px_8px_-4px_rgba(186,26,26,0.4)]",
    sky: "bg-[#E0F2FE] text-[#075985] border-[#7DD3FC]/70 shadow-[0_2px_8px_-4px_rgba(56,189,248,0.4)]",
    lavender: "bg-[#EDE9FE] text-[#5B21B6] border-[#C4B5FD]/70 shadow-[0_2px_8px_-4px_rgba(167,139,250,0.4)]",
    neutral: "bg-[#F1F5F2] text-[#414844] border-[#D4DDD6]",
    lime: "bg-[#B7F34A] text-[#0F3B26] border-[#96D12A] shadow-[0_3px_10px_-4px_rgba(183,243,74,0.8)]",
  };
  const dotMap: Record<BadgeTone, string> = {
    emerald: "bg-[#10B981]",
    amber: "bg-[#F59E0B]",
    danger: "bg-[#BA1A1A]",
    sky: "bg-[#38BDF8]",
    lavender: "bg-[#A78BFA]",
    neutral: "bg-[#717973]",
    lime: "bg-[#123B2A]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${map[tone]}`}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5">
          {(tone === "emerald" || tone === "danger") && (
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotMap[tone]}`} />
          )}
          <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${dotMap[tone]}`} />
        </span>
      )}
      {children}
    </span>
  );
}

export function MiniSparkline({
  points,
  color = "#10B981",
}: {
  points: number[];
  color?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const w = 78;
  const h = 28;
  const coords = points.map((p, i) => ({
    x: (i / (points.length - 1 || 1)) * w,
    y: h - ((p - min) / range) * (h - 8) - 4,
  }));
  const d = coords
    .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");
  const area = `${d} L${w},${h} L0,${h} Z`;
  const last = coords[coords.length - 1];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${uid})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {last && <circle cx={last.x} cy={last.y} r="3" fill="#FFFFFF" stroke={color} strokeWidth="2" />}
    </svg>
  );
}
