"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CalendarCheck, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StudioAsset } from "@/components/StudioAsset";
import { StatusBadge } from "@/components/Badge";
import { catLabel, formatINR, st, tr, unitLabel } from "@/lib/i18n";
import { EquipmentCategory } from "@/lib/types";

const CATEGORIES: Array<"ALL" | EquipmentCategory> = [
  "ALL",
  "Tractor + Rotavator",
  "Seed Drill",
  "Combine Harvester",
  "Straw Reaper",
];

export default function EquipmentPage() {
  const { state } = useDharti();
  const lang = state.language;
  const [filter, setFilter] = useState<"ALL" | EquipmentCategory>("ALL");

  const items = state.equipment.filter(
    (e) => filter === "ALL" || e.category === filter
  );

  return (
    <AppShell
      title={tr(
        lang,
        `Machinery Inventory (${state.equipment.length} Units)`,
        `मशीनरी सूची (${state.equipment.length} मशीनें)`
      )}
      subtitle={tr(
        lang,
        "8 Tractors + Rotavators • 5 Seed Drills • 2 Combine Harvesters • 2 Straw Reapers",
        "8 ट्रैक्टर + रोटावेटर • 5 सीड ड्रिल • 2 कंबाइन हार्वेस्टर • 2 स्ट्रॉ रीपर"
      )}
      actions={
        <div className="flex gap-2">
          <Link
            href="/scheduling"
            className="h-9 px-3.5 rounded-xl btn-dharti-soft text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <CalendarCheck className="w-4 h-4" />
            {tr(lang, "View Schedule", "शेड्यूल देखें")}
          </Link>
          <Link
            href="/bookings"
            className="h-9 px-4 rounded-xl btn-dharti-primary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#B7F34A]" />
            {tr(lang, "New Booking", "नई बुकिंग")}
          </Link>
        </div>
      }
    >
      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {CATEGORIES.map((c) => {
          const count =
            c === "ALL"
              ? state.equipment.length
              : state.equipment.filter((e) => e.category === c).length;
          return (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                filter === c
                  ? "bg-[#123B2A] text-white border-[#123B2A]"
                  : "bg-white text-[#414844] border-[#C1C8C2] hover:bg-[#E4F5E9]"
              }`}
            >
              {c === "ALL" ? tr(lang, "All Fleet", "सभी मशीनें") : catLabel(lang, c)} ({count})
            </button>
          );
        })}
      </div>

      {/* Equipment Cards Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {items.map((eq) => {
          const operator = state.operators.find((o) => o.id === eq.assignedOperatorId);
          const hrsSinceService = eq.engineHours - eq.lastServiceHours;
          const serviceRemaining = Math.round(eq.serviceIntervalHours - hrsSinceService);
          const overdue = serviceRemaining <= 0;
          const netProfit = eq.totalRevenue - eq.fuelCost - eq.maintenanceCost;

          return (
            <div key={eq.id} className="group dharti-card dharti-card-hover kpi-card-pro p-4 flex flex-col">
              <div className="relative mb-3.5 rounded-xl overflow-hidden">
                <StudioAsset src={eq.image} alt={eq.name} className="h-44 transition-transform duration-500 group-hover:scale-105" />
                {eq.subsidyEligible && (
                  <div className="absolute top-2.5 left-2.5">
                    <StatusBadge tone="lime">{tr(lang, "40% Subsidy", "40% सब्सिडी")}</StatusBadge>
                  </div>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-base text-[#101C2C] leading-snug">
                    {eq.name}
                  </h3>
                  <div className="text-xs text-[#414844] mt-0.5 tabular-nums">
                    ID: {eq.code} • {formatINR(eq.rate)}/{unitLabel(lang, eq.unit)}
                  </div>
                </div>
                <StatusBadge
                  tone={
                    eq.status === "Available"
                      ? "emerald"
                      : eq.status === "On Field"
                      ? "amber"
                      : "danger"
                  }
                >
                  {st(lang, eq.status)}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs my-4 pt-3 border-t border-[#EEF2EF]">
                <div>
                  <div className="text-[#717973]">{tr(lang, "Operator", "ऑपरेटर")}</div>
                  <div className="font-semibold text-[#101C2C]">
                    {operator?.name || tr(lang, "Unassigned", "नियुक्त नहीं")}
                  </div>
                </div>
                <div>
                  <div className="text-[#717973]">{tr(lang, "Engine Hours", "इंजन घंटे")}</div>
                  <div className="font-semibold text-[#101C2C] tabular-nums">
                    {eq.engineHours} {tr(lang, "hrs", "घंटे")}
                  </div>
                </div>
                <div>
                  <div className="text-[#717973]">{tr(lang, "Season Net P&L", "सीज़न शुद्ध लाभ")}</div>
                  <div className="font-semibold text-[#006C49] tabular-nums">{formatINR(netProfit)}</div>
                </div>
                <div>
                  <div className="text-[#717973]">{tr(lang, "Service Due", "अगली सर्विस")}</div>
                  <div
                    className={`font-semibold tabular-nums flex items-center gap-1 ${
                      overdue ? "text-[#BA1A1A]" : serviceRemaining <= 40 ? "text-[#92400E]" : "text-[#101C2C]"
                    }`}
                  >
                    {overdue && <AlertTriangle className="w-3.5 h-3.5" />}
                    {overdue
                      ? tr(lang, `${Math.abs(serviceRemaining)}h overdue`, `${Math.abs(serviceRemaining)} घं. विलंबित`)
                      : tr(lang, `In ${serviceRemaining} hrs`, `${serviceRemaining} घं. में`)}
                  </div>
                </div>
              </div>

              {/* Utilisation bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#414844] mb-1">
                  <span>{tr(lang, "Utilisation", "उपयोग दर")}</span>
                  <span className="tabular-nums text-[#006C49]">{eq.utilisationPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E9F0EA] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10B981]"
                    style={{ width: `${eq.utilisationPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-auto flex gap-2">
                {eq.status === "Available" ? (
                  <Link
                    href={`/bookings?eq=${eq.id}`}
                    className="flex-1 h-9 rounded-xl btn-dharti-primary text-xs font-semibold flex items-center justify-center"
                  >
                    {tr(lang, "Book Machine", "मशीन बुक करें")}
                  </Link>
                ) : (
                  <Link
                    href="/scheduling"
                    className="flex-1 h-9 rounded-xl btn-dharti-soft text-xs font-semibold flex items-center justify-center"
                  >
                    {tr(lang, "View Timeline", "टाइमलाइन देखें")}
                  </Link>
                )}
                <Link
                  href="/maintenance"
                  className="px-3 h-9 rounded-xl btn-dharti-glass text-xs font-semibold flex items-center justify-center"
                >
                  {tr(lang, "Service", "सर्विस")}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
