"use client";

import { Phone, Star } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { formatINR, st, tr, villageDisplay } from "@/lib/i18n";

export default function OperatorsPage() {
  const { state, toggleOperatorStatus } = useDharti();
  const lang = state.language;
  const totalPayroll = state.operators.reduce(
    (s, op) => s + op.hoursThisMonth * op.hourlyRate,
    0
  );

  return (
    <AppShell
      title={tr(
        lang,
        `Operators & Hourly Payroll (${state.operators.length})`,
        `ऑपरेटर टीम व मासिक वेतन (${state.operators.length})`
      )}
      subtitle={tr(
        lang,
        "Track field availability, own-field leave, and transparent monthly hour-based wages",
        "उपलब्धता, अपने खेत की छुट्टी और पारदर्शी घंटे के हिसाब से मासिक वेतन"
      )}
    >
      <div className="grid sm:grid-cols-3 gap-4 mb-5">
        <div className="dharti-card p-4">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, "Active / Available", "सक्रिय / उपलब्ध")}
          </div>
          <div className="font-display text-2xl font-bold text-[#123B2A] tabular-nums mt-1">
            {state.operators.filter((o) => o.status !== "Leave").length} / {state.operators.length}
          </div>
        </div>
        <div className="dharti-card p-4">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, "On Leave (Own Field Work)", "अवकाश पर (अपने खेत का काम)")}
          </div>
          <div className="font-display text-2xl font-bold text-[#92400E] tabular-nums mt-1">
            {state.operators.filter((o) => o.status === "Leave").length}
          </div>
        </div>
        <div className="dharti-card p-4">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, "Est. Monthly Payroll", "अनुमानित मासिक वेतन")}
          </div>
          <div className="font-display text-2xl font-bold text-[#006C49] tabular-nums mt-1">
            {formatINR(totalPayroll)}
          </div>
        </div>
      </div>

      <div className="dharti-card p-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
              <th className="py-2.5 px-3">{tr(lang, "Operator", "ऑपरेटर")}</th>
              <th className="py-2.5 px-3">{tr(lang, "Village", "गांव")}</th>
              <th className="py-2.5 px-3">{tr(lang, "Status & Leave", "स्थिति व अवकाश")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Hours", "घंटे")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Rate", "दर")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Est. Pay", "अनुमानित वेतन")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Action", "कार्रवाई")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2EF]">
            {state.operators.map((op) => (
              <tr key={op.id} className="hover:bg-[#F9FBF9]">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#123B2A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {op.initials}
                    </div>
                    <div>
                      <div className="font-semibold text-xs text-[#101C2C] flex items-center gap-1.5">
                        {op.name}
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-[#92400E]">
                          <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                          {op.rating}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#717973] flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {op.phone}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-[#414844]">
                  {villageDisplay(lang, op.village, state.villages)}
                </td>
                <td className="py-3 px-3">
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge
                      tone={op.status === "Available" ? "emerald" : op.status === "On Job" ? "sky" : "amber"}
                    >
                      {st(lang, op.status)}
                    </StatusBadge>
                    {op.leaveReason && (
                      <span className="text-[10px] text-[#92400E]">{op.leaveReason}</span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-3 text-right text-xs font-semibold tabular-nums">
                  {op.hoursThisMonth} {tr(lang, "hrs", "घंटे")}
                </td>
                <td className="py-3 px-3 text-right text-xs text-[#414844] tabular-nums">
                  ₹{op.hourlyRate}/{tr(lang, "hr", "घं.")}
                </td>
                <td className="py-3 px-3 text-right text-xs font-bold text-[#123B2A] tabular-nums">
                  {formatINR(op.hoursThisMonth * op.hourlyRate)}
                </td>
                <td className="py-3 px-3 text-right">
                  {op.status === "Leave" ? (
                    <button
                      onClick={() => toggleOperatorStatus(op.id, "Available")}
                      className="px-2.5 py-1 rounded-lg bg-[#E4F5E9] text-[#0D3727] text-xs font-semibold hover:bg-[#C0EDD4]"
                    >
                      {tr(lang, "Mark Available", "उपलब्ध करें")}
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        toggleOperatorStatus(
                          op.id,
                          "Leave",
                          tr(lang, "Own field sowing", "अपने खेत की बुवाई")
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#92400E] text-xs font-semibold hover:bg-[#FDE68A]"
                    >
                      {tr(lang, "Mark Leave", "अवकाश पर करें")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
