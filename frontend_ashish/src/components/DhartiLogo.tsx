"use client";

import { useDharti } from "./DhartiProvider";
import { tr } from "@/lib/i18n";

export function DhartiLogo({
  variant = "light",
  size = "md",
  showWordmark = true,
  className = "",
}: {
  variant?: "light" | "dark-surface";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}) {
  const { state } = useDharti();
  const lang = state.language;

  const iconSize =
    size === "sm"
      ? "w-10 h-10"
      : size === "lg"
      ? "w-14 h-14"
      : "w-11 h-11";

  const isDark = variant === "dark-surface";

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <div
        className={`${iconSize} rounded-full overflow-hidden bg-white p-[1px] shrink-0 ${
          isDark
            ? "ring-2 ring-white/25 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.4)]"
            : "ring-1 ring-[#0F3B26]/15 shadow-[0_4px_12px_-4px_rgba(15,59,38,0.18)]"
        }`}
      >
        <img
          src="/images/dharti-logo.png?v=2"
          alt="Dharti Rentale Ai"
          className="w-full h-full object-cover rounded-full"
        />
      </div>

      {showWordmark && (
        <div className="leading-tight min-w-0">
          <div className={`font-display font-bold text-[15px] tracking-tight truncate ${lang === "hi" ? "font-hindi" : ""}`}>
            <span className={isDark ? "text-white" : "text-[#0B3A24]"}>
              {tr(lang, "Dharti ", "धरती ")}
            </span>
            <span className={isDark ? "text-[#B7F34A]" : "text-[#3BA000]"}>
              {tr(lang, "Rentale ", "रेंटल ")}
            </span>
            <span className={isDark ? "text-white" : "text-[#0B3A24]"}>
              {tr(lang, "Ai", "AI")}
            </span>
          </div>
          <div
            className={`text-[10px] font-medium truncate ${
              lang === "hi" ? "font-hindi" : ""
            } ${isDark ? "text-[#C0EDD4]" : "text-[#5A6560]"}`}
          >
            {tr(lang, "Smart Machinery • Smarter Farming", "स्मार्ट मशीनरी • बेहतर खेती")}
          </div>
        </div>
      )}
    </div>
  );
}
