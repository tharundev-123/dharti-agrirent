"use client";

import React from "react";

export function StudioAsset({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  if (src === "svg:straw-reaper") {
    return (
      <div className={`dharti-studio-bg flex items-center justify-center overflow-hidden ${className}`}>
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full max-w-[320px] drop-shadow-md"
          role="img"
          aria-label={alt}
        >
          {/* Soft contact shadow */}
          <ellipse cx="185" cy="182" rx="125" ry="16" fill="#123B2A" fillOpacity="0.14" />
          {/* Rear bhusa blower chute */}
          <path
            d="M170 72 C195 36, 250 32, 286 58 L272 74 C244 54, 208 56, 192 80 Z"
            fill="#0F5A40"
            stroke="#0A3D2C"
            strokeWidth="2"
          />
          <polygon points="282,54 300,66 286,80 269,70" fill="#14B8A6" />
          {/* Main reaper body */}
          <rect x="115" y="88" width="136" height="68" rx="14" fill="#10B981" stroke="#0D3727" strokeWidth="2.5" />
          <path d="M128 88 L228 88 L216 66 L142 66 Z" fill="#123B2A" />
          {/* Inspection grille */}
          <rect x="138" y="102" width="46" height="36" rx="6" fill="#0D3727" />
          <line x1="146" y1="108" x2="176" y2="108" stroke="#B7F34A" strokeWidth="3" strokeLinecap="round" />
          <line x1="146" y1="118" x2="176" y2="118" stroke="#B7F34A" strokeWidth="3" strokeLinecap="round" />
          <line x1="146" y1="128" x2="176" y2="128" stroke="#B7F34A" strokeWidth="3" strokeLinecap="round" />
          {/* Side drive belt guard */}
          <rect x="196" y="102" width="42" height="38" rx="8" fill="#1F2937" stroke="#0D3727" strokeWidth="2" />
          <circle cx="217" cy="121" r="10" fill="#374151" stroke="#14B8A6" strokeWidth="2.5" />
          {/* Front cutter bar / pickup reel */}
          <rect x="62" y="138" width="68" height="22" rx="5" fill="#1E293B" />
          <circle cx="84" cy="136" r="18" fill="none" stroke="#0D3727" strokeWidth="4" />
          <circle cx="84" cy="136" r="6" fill="#10B981" />
          <line x1="66" y1="136" x2="102" y2="136" stroke="#14B8A6" strokeWidth="3" />
          <line x1="84" y1="118" x2="84" y2="154" stroke="#14B8A6" strokeWidth="3" />
          {/* Wheels */}
          <circle cx="145" cy="162" r="21" fill="#1F2937" />
          <circle cx="145" cy="162" r="10" fill="#D4E7DB" />
          <circle cx="145" cy="162" r="4" fill="#123B2A" />
          <circle cx="228" cy="162" r="21" fill="#1F2937" />
          <circle cx="228" cy="162" r="10" fill="#D4E7DB" />
          <circle cx="228" cy="162" r="4" fill="#123B2A" />
          {/* Hitch bar */}
          <line x1="251" y1="142" x2="294" y2="152" stroke="#101C2C" strokeWidth="6" strokeLinecap="round" />
          <circle cx="296" cy="152" r="5" fill="#B7F34A" stroke="#123B2A" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (src === "svg:small-tools") {
    return (
      <div className={`dharti-studio-bg flex items-center justify-center overflow-hidden ${className}`}>
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full max-w-[300px] drop-shadow-md"
          role="img"
          aria-label={alt}
        >
          <ellipse cx="180" cy="184" rx="115" ry="15" fill="#123B2A" fillOpacity="0.14" />
          {/* Battery Sprayer Tank */}
          <rect x="82" y="64" width="76" height="106" rx="18" fill="#10B981" stroke="#0D3727" strokeWidth="2.5" />
          <rect x="98" y="48" width="44" height="20" rx="6" fill="#123B2A" />
          <rect x="96" y="88" width="48" height="24" rx="5" fill="#E4F5E9" opacity="0.9" />
          <rect x="104" y="132" width="32" height="22" rx="4" fill="#101C2C" />
          <circle cx="120" cy="143" r="4" fill="#B7F34A" />
          {/* Spray wand */}
          <path d="M158 156 Q178 156 178 124 L178 72 L196 58" fill="none" stroke="#101C2C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="198" cy="56" r="4" fill="#14B8A6" />
          {/* Water Pump */}
          <rect x="206" y="114" width="84" height="54" rx="12" fill="#123B2A" stroke="#0D3727" strokeWidth="2.5" />
          <circle cx="248" cy="141" r="19" fill="#14B8A6" stroke="#0D3727" strokeWidth="2.5" />
          <circle cx="248" cy="141" r="9" fill="#E4F5E9" />
          <rect x="234" y="96" width="28" height="18" rx="4" fill="#10B981" />
          <rect x="288" y="132" width="20" height="18" rx="4" fill="#1F2937" />
        </svg>
      </div>
    );
  }

  return (
    <div className={`dharti-studio-bg overflow-hidden ${className}`}>
      <img src={src} alt={alt} className="w-full h-full object-cover" />
    </div>
  );
}
