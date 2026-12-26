"use client";

import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { catLabel, formatINR, st, tr, villageDisplay } from "@/lib/i18n";

export default function AnalyticsPage() {
  const { state, updateSubsidyStage, notify } = useDharti();
  const lang = state.language;
  const [period, setPeriod] = useState<"today" | "week" | "season">("season");

  const totalRev = state.equipment.reduce((s, e) => s + e.totalRevenue, 0);
  const totalFuel = state.equipment.reduce((s, e) => s + e.fuelCost, 0);
  const totalMaint = state.equipment.reduce((s, e) => s + e.maintenanceCost, 0);
  const totalEmi = state.equipment.reduce((s, e) => s + e.monthlyEmi, 0);
  const scale = period === "today" ? 0.012 : period === "week" ? 0.075 : 1;

  const rev = Math.round(totalRev * scale);
  const opCost = Math.round((totalFuel + totalMaint) * scale);
  const net = rev - opCost;

  const claim = state.subsidyClaims[0];
  const claimPct =
    claim && claim.eligibleAmount > 0
      ? Math.round((claim.disbursedAmount / claim.eligibleAmount) * 100)
      : 0;

  const villageDuesMap: Record<string, number> = {};
  for (const inv of state.invoices) {
    const due = Math.max(0, inv.totalAmount - inv.paidAmount);
    if (due > 0) {
      villageDuesMap[inv.villageName] = (villageDuesMap[inv.villageName] || 0) + due;
    }
  }
  const villageDues = Object.entries(villageDuesMap).sort((a, b) => b[1] - a[1]);

  const periodLabel = (p: "today" | "week" | "season") =>
    p === "today" ? tr(lang, "Today", "आज") : p === "week" ? tr(lang, "Week", "सप्ताह") : tr(lang, "Season", "सीज़न");

  const exportCsv = () => {
    const headers = "Code,Machine,Category,Revenue,FuelCost,MaintCost,NetProfit,Utilisation%\n";
    const rows = state.equipment
      .map(
        (e) =>
          `${e.code},"${e.name}","${e.category}",${e.totalRevenue},${e.fuelCost},${e.maintenanceCost},${e.totalRevenue - e.fuelCost - e.maintenanceCost},${e.utilisationPct}`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dharti-machine-profitability-2026.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify(tr(lang, "Exported Machine P&L report as CSV!", "मशीन लाभ-हानि CSV डाउनलोड हुई!"));
  };

  return (
    <AppShell
      title={tr(lang, "Financial Intelligence & Subsidy Tracking", "वित्तीय विश्लेषण व सब्सिडी ट्रैकिंग")}
      subtitle={tr(
        lang,
        "Per-machine P&L, Tractor EMIs, SMAM 40% subsidy claim & village-wise dues",
        "प्रति मशीन लाभ-हानि, ट्रैक्टर EMI, SMAM 40% सब्सिडी व गांववार बकाया"
      )}
      actions={
        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex bg-white border border-[#C1C8C2] rounded-xl p-0.5 text-xs font-semibold">
            {(["today", "week", "season"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg ${
                  period === p ? "bg-[#123B2A] text-white" : "text-[#414844]"
                }`}
              >
                {periodLabel(p)}
              </button>
            ))}
          </div>
          <button
            onClick={exportCsv}
            className="h-9 px-3.5 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-xl btn-dharti-primary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            {tr(lang, "Share / PDF", "शेयर / PDF")}
          </button>
        </div>
      }
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="dharti-card p-5">
          <div className="text-xs font-semibold text-[#414844]">
            {tr(lang, "Total Revenue", "कुल आय")} ({periodLabel(period)})
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#101C2C] tabular-nums mt-1">
            {formatINR(rev)}
          </div>
        </div>
        <div className="dharti-card p-5">
          <div className="text-xs font-semibold text-[#414844]">{tr(lang, "Fuel & Maint. Costs", "डीजल व रखरखाव खर्च")}</div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#92400E] tabular-nums mt-1">
            {formatINR(opCost)}
          </div>
        </div>
        <div className="dharti-card p-5">
          <div className="text-xs font-semibold text-[#414844]">{tr(lang, "Net Operating Profit", "शुद्ध परिचालन लाभ")}</div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#006C49] tabular-nums mt-1">
            {formatINR(net)}
          </div>
        </div>
        <div className="dharti-card p-5">
          <div className="text-xs font-semibold text-[#414844]">{tr(lang, "Tractor Loan EMIs", "ट्रैक्टर लोन EMI")}</div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A] tabular-nums mt-1">
            {formatINR(totalEmi)}/{tr(lang, "mo", "माह")}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 mb-5">
        <div className="lg:col-span-7 dharti-card p-6 space-y-4">
          {claim ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#101C2C]">
                    {tr(lang, "40% Harvester Subsidy Tracking", "40% हार्वेस्टर सब्सिडी ट्रैकिंग")}
                  </h2>
                  <p className="text-xs text-[#414844]">
                    {claim.scheme} • #{claim.id} • {tr(lang, "Bank:", "बैंक:")} {claim.bankLoanRef}
                  </p>
                </div>
                <StatusBadge tone={claim.stage === "Disbursed" ? "emerald" : "lime"}>
                  {st(lang, claim.stage)}
                </StatusBadge>
              </div>

              <div className="space-y-2">
                <div className="h-3 rounded-full bg-[#E4F5E9] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                    style={{ width: `${claimPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-semibold tabular-nums flex-wrap gap-2">
                  <span>{tr(lang, "Disbursed:", "प्राप्त:")} {formatINR(claim.disbursedAmount)} ({claimPct}%)</span>
                  <span>{tr(lang, "Total Eligible:", "कुल पात्र:")} {formatINR(claim.eligibleAmount)} (40%)</span>
                </div>
              </div>

              {claim.stage !== "Disbursed" && (
                <button
                  onClick={() => updateSubsidyStage(claim.id, "Disbursed", claim.eligibleAmount)}
                  className="px-4 py-2 rounded-xl bg-[#123B2A] text-white text-xs font-semibold no-print"
                >
                  {tr(
                    lang,
                    `Mark Final Tranche Disbursed (${formatINR(claim.eligibleAmount - claim.disbursedAmount)})`,
                    `अंतिम किस्त प्राप्त दर्ज करें (${formatINR(claim.eligibleAmount - claim.disbursedAmount)})`
                  )}
                </button>
              )}
            </>
          ) : (
            <div className="space-y-1 py-4">
              <h2 className="font-display font-bold text-lg text-[#101C2C]">
                {tr(lang, "40% Harvester Subsidy Tracking", "40% हार्वेस्टर सब्सिडी ट्रैकिंग")}
              </h2>
              <p className="text-sm text-[#414844]">
                {tr(lang, "No subsidy claims recorded yet.", "अभी कोई सब्सिडी दावा दर्ज नहीं है।")}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 dharti-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#101C2C]">
            {tr(lang, "Money Owed by Village", "गांव के अनुसार बकाया राशि")}
          </h2>
          <div className="divide-y divide-[#EEF2EF]">
            {villageDues.map(([village, amt]) => (
              <div key={village} className="py-3 flex items-center justify-between text-sm">
                <span className="font-medium text-[#101C2C]">
                  {villageDisplay(lang, village, state.villages)} {tr(lang, "Cluster", "क्लस्टर")}
                </span>
                <span className="font-bold text-[#BA1A1A] tabular-nums">{formatINR(amt)}</span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E4EBE5] text-xs text-[#414844]">
            {tr(
              lang,
              "Top Revenue Clusters: Rampur ₹5,42,000 • Sonpur ₹4,18,500 • Kheri ₹3,12,000",
              "शीर्ष आय क्लस्टर: रामपुर ₹5,42,000 • सोनपुर ₹4,18,500 • खेड़ी ₹3,12,000"
            )}
          </div>
        </div>
      </div>

      <div className="dharti-card p-5 overflow-x-auto">
        <h2 className="font-display font-bold text-base text-[#101C2C] mb-4">
          {tr(lang, "Profitability per Machine (All 17 Units)", "प्रति मशीन लाभ-हानि (सभी 17 मशीनें)")}
        </h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
              <th className="py-2.5 px-3">{tr(lang, "Machine", "मशीन")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Revenue", "आय")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Diesel", "डीजल")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Maint.", "रखरखाव")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Net Profit", "शुद्ध लाभ")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Busy %", "उपयोग %")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2EF]">
            {state.equipment.map((eq) => {
              const netEq = eq.totalRevenue - eq.fuelCost - eq.maintenanceCost;
              return (
                <tr key={eq.id} className="hover:bg-[#F9FBF9]">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-xs text-[#101C2C]">{eq.code} {eq.name}</div>
                    <div className="text-[10px] text-[#717973]">
                      {catLabel(lang, eq.category)} • {eq.engineHours} {tr(lang, "hrs", "घंटे")}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-xs font-semibold tabular-nums">{formatINR(eq.totalRevenue)}</td>
                  <td className="py-2.5 px-3 text-right text-xs text-[#92400E] tabular-nums">{formatINR(eq.fuelCost)}</td>
                  <td className="py-2.5 px-3 text-right text-xs text-[#414844] tabular-nums">{formatINR(eq.maintenanceCost)}</td>
                  <td className="py-2.5 px-3 text-right text-xs font-bold text-[#006C49] tabular-nums">{formatINR(netEq)}</td>
                  <td className="py-2.5 px-3 text-right text-xs font-semibold tabular-nums">{eq.utilisationPct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
