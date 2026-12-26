"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, CloudRain, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { st, tr, villageDisplay } from "@/lib/i18n";

const HOURS = ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00"];
const START_MIN = 7 * 60;
const END_MIN = 18 * 60;
const TOTAL_SPAN = END_MIN - START_MIN;

function toMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function SchedulingPage() {
  const { state, rainRescheduleVillage } = useDharti();
  const lang = state.language;
  const [dateFilter, setDateFilter] = useState("2026-12-26");

  const activeMachines = state.equipment.filter(
    (e) =>
      state.bookings.some((b) => b.equipmentId === e.id && b.date === dateFilter) ||
      e.status === "Maintenance" ||
      e.status === "Breakdown" ||
      e.id === "eq-1" ||
      e.id === "eq-9"
  );

  return (
    <AppShell
      title={tr(lang, "Smart Scheduling Timeline", "स्मार्ट शेड्यूल टाइमलाइन")}
      subtitle={tr(
        lang,
        `${dateFilter} • Zero-overlap conflict protection with inter-village travel buffers`,
        `${dateFilter} • गांवों के बीच यात्रा बफ़र सहित शून्य डबल-बुकिंग सुरक्षा`
      )}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#C1C8C2] bg-white text-xs font-semibold"
          />
          <button
            onClick={() => rainRescheduleVillage("ALL", 1)}
            className="h-9 px-3.5 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#075985] border border-[#7DD3FC] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <CloudRain className="w-4 h-4" />
            {tr(lang, "Rain Reschedule (+1 Day)", "बारिश रिशेड्यूल (+1 दिन)")}
          </button>
          <Link
            href="/bookings"
            className="h-9 px-4 rounded-xl btn-dharti-primary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#B7F34A]" />
            {tr(lang, "Assign New Slot", "नया स्लॉट दें")}
          </Link>
        </div>
      }
    >
      <div className="dharti-card p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#123B2A]">
          <ShieldCheck className="w-5 h-5 text-[#10B981]" />
          <span>
            {tr(
              lang,
              "Overlap Prevention Active: 0 double-booked machines • Travel buffers included",
              "टकराव सुरक्षा सक्रिय: 0 डबल-बुक मशीनें • यात्रा समय बफ़र लागू"
            )}
          </span>
        </div>
        <StatusBadge tone="emerald">
          {tr(lang, `${state.equipment.length} Machines Tracked`, `${state.equipment.length} मशीनें ट्रैक हो रही हैं`)}
        </StatusBadge>
      </div>

      <div className="dharti-card p-5 overflow-x-auto">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-12 border-b border-[#E4EBE5] pb-3 mb-2 text-xs font-semibold text-[#414844]">
            <div className="col-span-3">{tr(lang, "Machine & Operator", "मशीन व ऑपरेटर")}</div>
            <div className="col-span-9 flex justify-between px-2 tabular-nums">
              {HOURS.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#EEF2EF]">
            {activeMachines.map((eq) => {
              const op = state.operators.find((o) => o.id === eq.assignedOperatorId);
              const dayBookings = state.bookings.filter(
                (b) => b.equipmentId === eq.id && b.date === dateFilter && b.status !== "Cancelled"
              );
              const blocked = eq.status === "Maintenance" || eq.status === "Breakdown";

              return (
                <div key={eq.id} className="grid grid-cols-12 items-center py-4 gap-3">
                  <div className="col-span-3 pr-2">
                    <div className="font-semibold text-xs text-[#101C2C]">
                      {eq.code} {eq.name.split("+")[0]}
                    </div>
                    <div className="text-[11px] text-[#414844] mt-0.5">
                      {op?.name || tr(lang, "Unassigned", "नियुक्त नहीं")} ({op ? st(lang, op.status) : "-"})
                    </div>
                  </div>

                  <div className="col-span-9 relative h-14 bg-[#F9FBF9] rounded-xl border border-[#EEF2EF]">
                    {dayBookings.map((b) => {
                      const leftPct = Math.max(0, ((toMin(b.startTime) - START_MIN) / TOTAL_SPAN) * 100);
                      const widthPct = Math.max(12, ((toMin(b.endTime) - toMin(b.startTime)) / TOTAL_SPAN) * 100);
                      const transitPct = (b.travelMins / TOTAL_SPAN) * 100;

                      return (
                        <div key={b.id}>
                          <div
                            className={`absolute top-1.5 bottom-1.5 rounded-xl px-3 flex flex-col justify-center border text-xs overflow-hidden ${
                              b.status === "Active"
                                ? "bg-[#FEF3C7] border-[#F59E0B] text-[#78350F]"
                                : "bg-[#E4F5E9] border-[#10B981] text-[#0D3727]"
                            }`}
                            style={{ left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` }}
                          >
                            <div className="font-bold truncate">
                              {villageDisplay(lang, b.villageName, state.villages)} • {b.farmerName}
                            </div>
                            <div className="text-[10px] tabular-nums truncate">
                              {b.startTime}–{b.endTime} • {tr(lang, `Travel ${b.travelMins}m`, `यात्रा ${b.travelMins} मि.`)}
                            </div>
                          </div>

                          {leftPct + widthPct + transitPct <= 99 && (
                            <div
                              className="absolute top-2 bottom-2 rounded-lg border border-dashed border-[#C1C8C2] bg-[#F1F5F2] flex items-center justify-center text-[10px] font-medium text-[#717973]"
                              style={{ left: `${leftPct + widthPct + 0.5}%`, width: `${Math.max(4, transitPct)}%` }}
                              title={`${b.travelMins}m inter-village transit buffer`}
                            >
                              {tr(lang, "Transit", "यात्रा")}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {blocked && (
                      <div
                        className="absolute top-1.5 bottom-1.5 right-2 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A] text-[#93000A] px-3 flex flex-col justify-center text-xs"
                        style={{ left: "58%" }}
                      >
                        <div className="font-bold truncate">
                          {tr(lang, "Blocked:", "अवरुद्ध:")}{" "}
                          {eq.status === "Breakdown"
                            ? tr(lang, "Breakdown Alert", "खराबी अलर्ट")
                            : tr(lang, "250hr Service Overdue", "250 घं. सर्विस बाकी")}
                        </div>
                        <div className="text-[10px]">
                          {tr(lang, "Mechanic assigned • Vikram Sharma", "मैकेनिक नियुक्त • विक्रम शर्मा")}
                        </div>
                      </div>
                    )}

                    {dayBookings.length === 0 && !blocked && (
                      <div className="h-full flex items-center justify-center text-[11px] text-[#717973]">
                        {tr(lang, "Open all day — ready for dispatch", "पूरे दिन उपलब्ध — भेजने के लिए तैयार")}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 grid sm:grid-cols-3 gap-4">
        <div className="dharti-card p-4">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, "Available Operators Today", "आज उपलब्ध ऑपरेटर")}
          </div>
          <div className="font-display text-2xl font-bold text-[#123B2A] mt-1 tabular-nums">
            {state.operators.filter((o) => o.status !== "Leave").length} / {state.operators.length}
          </div>
          <div className="text-[11px] text-[#92400E] mt-0.5">
            {tr(
              lang,
              `${state.operators.filter((o) => o.status === "Leave").length} on leave (own field sowing)`,
              `${state.operators.filter((o) => o.status === "Leave").length} अवकाश पर (अपने खेत की बुवाई)`
            )}
          </div>
        </div>
        <div className="dharti-card p-4">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, `Bookings on ${dateFilter}`, `${dateFilter} की बुकिंग`)}
          </div>
          <div className="font-display text-2xl font-bold text-[#123B2A] mt-1 tabular-nums">
            {state.bookings.filter((b) => b.date === dateFilter).length}
          </div>
          <div className="text-[11px] text-[#006C49] mt-0.5">
            {tr(lang, "FIFO token order preserved", "FIFO टोकन क्रम सुरक्षित")}
          </div>
        </div>
        <div className="dharti-card p-4">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, "Total Pending Queue", "कुल लंबित कतार")}
          </div>
          <div className="font-display text-2xl font-bold text-[#123B2A] mt-1 tabular-nums">
            {state.bookings.filter((b) => b.status === "Queued" || b.status === "Scheduled").length}
          </div>
          <div className="text-[11px] text-[#414844] mt-0.5">
            {tr(lang, "Shift safely with Rain Reschedule", "बारिश रिशेड्यूल से सुरक्षित आगे बढ़ाएं")}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
