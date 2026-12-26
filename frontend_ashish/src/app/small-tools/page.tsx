"use client";

import { useState } from "react";
import { AlertTriangle, BellRing, CheckCircle2, Plus, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { StudioAsset } from "@/components/StudioAsset";
import { catLabel, formatINR, st, tr, villageDisplay } from "@/lib/i18n";

export default function SmallToolsPage() {
  const { state, issueSmallTool, returnSmallTool, notify } = useDharti();
  const lang = state.language;
  const [issueModalId, setIssueModalId] = useState<string | null>(null);
  const [returnModalId, setReturnModalId] = useState<string | null>(null);

  const [borrowerId, setBorrowerId] = useState(state.farmers[0]?.id || "");
  const [dueDate, setDueDate] = useState("2026-12-28");
  const [condOut, setCondOut] = useState<"Good" | "Minor Wear">("Good");

  const [condIn, setCondIn] = useState<"Good" | "Minor Wear" | "Cracked">("Good");
  const [lateDays, setLateDays] = useState("0");
  const [damageCharge, setDamageCharge] = useState("0");

  const returningTool = state.smallTools.find((t) => t.id === returnModalId);
  const calcLate = (Number(lateDays) || 0) * (returningTool?.lateRatePerDay || 150);
  const calcDmg = Number(damageCharge) || 0;
  const calcRefund = Math.max(0, (returningTool?.depositAmount || 1000) - calcLate - calcDmg);

  const overdueCount = state.smallTools.filter(
    (t) => t.status === "Issued" && t.dueDate && t.dueDate < "2026-12-26"
  ).length;

  return (
    <AppShell
      title={tr(lang, "Small Tools Issue & Return (₹300/day)", "छोटे उपकरण लेना-देना (₹300/दिन)")}
      subtitle={tr(
        lang,
        "Battery sprayers & water pumps • ₹1,000 security deposit • Automated late & damage settlement",
        "बैटरी स्प्रेयर व पानी के पंप • ₹1,000 सुरक्षा जमा • विलंब व टूट-फूट की स्वचालित कटौती"
      )}
      actions={
        <button
          onClick={() => {
            const avail = state.smallTools.find((t) => t.status === "Available");
            if (avail) setIssueModalId(avail.id);
            else notify(tr(lang, "All tools currently issued — add farmer to waitlist!", "सभी उपकरण बाहर हैं — प्रतीक्षा सूची में जोड़ें!"), "warning");
          }}
          className="h-9 px-4 rounded-xl btn-dharti-primary text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4 text-[#B7F34A]" />
          {tr(lang, "Issue Tool", "उपकरण जारी करें")}
        </button>
      }
    >
      <div className="grid lg:grid-cols-12 gap-5 mb-5">
        <div className="lg:col-span-4 dharti-card p-4 flex items-center gap-4">
          <StudioAsset src="svg:small-tools" alt="Battery sprayer and water pump" className="w-28 h-24 rounded-xl shrink-0" />
          <div>
            <div className="text-xs font-semibold text-[#414844]">{tr(lang, "Available Stock", "उपलब्ध स्टॉक")}</div>
            <div className="font-display text-3xl font-bold text-[#123B2A] tabular-nums">
              {state.smallTools.filter((t) => t.status === "Available").length} / {state.smallTools.length}
            </div>
            <div className="text-[11px] text-[#006C49] mt-0.5">
              {tr(lang, "₹1,000 refundable deposit", "₹1,000 वापसी योग्य जमा")}
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 dharti-card p-4 flex flex-col justify-center">
          <div className="text-xs font-semibold text-[#414844]">{tr(lang, "Overdue Tools (Chase Now)", "विलंबित उपकरण (अभी संपर्क करें)")}</div>
          <div className="font-display text-3xl font-bold text-[#BA1A1A] tabular-nums mt-1">
            {overdueCount}
          </div>
          <div className="text-[11px] text-[#93000A] mt-0.5">
            {tr(lang, "Late rate: ₹150/day auto-deducted from deposit", "विलंब शुल्क: ₹150/दिन जमा से कटेगा")}
          </div>
        </div>
        <div className="lg:col-span-4 dharti-card p-4 flex flex-col justify-center">
          <div className="text-xs font-semibold text-[#414844]">{tr(lang, "Whitefly Morning Waitlist", "सफेद मक्खी प्रतीक्षा सूची")}</div>
          <div className="font-display text-3xl font-bold text-[#92400E] tabular-nums mt-1">
            {state.toolWaitlist.length}
          </div>
          <div className="text-[11px] text-[#414844] mt-0.5">
            {tr(lang, "Surge requests queued fairly by timestamp", "समय के अनुसार निष्पक्ष कतार")}
          </div>
        </div>
      </div>

      <div className="dharti-card p-5 overflow-x-auto mb-5">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
              <th className="py-2.5 px-3">{tr(lang, "Tool & ID", "उपकरण व कोड")}</th>
              <th className="py-2.5 px-3">{tr(lang, "Farmer", "किसान")}</th>
              <th className="py-2.5 px-3">{tr(lang, "Issue → Due", "जारी → वापसी तिथि")}</th>
              <th className="py-2.5 px-3">{tr(lang, "Deposit", "जमा राशि")}</th>
              <th className="py-2.5 px-3">{tr(lang, "Status & Condition", "स्थिति व हालत")}</th>
              <th className="py-2.5 px-3 text-right">{tr(lang, "Actions", "कार्रवाई")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2EF]">
            {state.smallTools.map((tool) => {
              const isOverdue = tool.status === "Issued" && tool.dueDate && tool.dueDate < "2026-12-26";
              return (
                <tr key={tool.id} className="hover:bg-[#F9FBF9]">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-xs text-[#101C2C]">
                      {catLabel(lang, tool.type)} #{tool.code}
                    </div>
                    {tool.notes && <div className="text-[10px] text-[#717973] mt-0.5">{tool.notes}</div>}
                  </td>
                  <td className="py-3 px-3 text-xs">
                    {tool.currentBorrowerName ? (
                      <div>
                        <div className="font-semibold text-[#101C2C]">{tool.currentBorrowerName}</div>
                        <div className="text-[10px] text-[#717973]">{tool.borrowerPhone}</div>
                      </div>
                    ) : (
                      <span className="text-[#717973]">{tr(lang, "In Store", "स्टोर में")}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs tabular-nums">
                    {tool.issueDate ? (
                      <span className={isOverdue ? "text-[#BA1A1A] font-semibold" : "text-[#414844]"}>
                        {tool.issueDate} → {tool.dueDate}
                        {isOverdue && tr(lang, " (Overdue!)", " (विलंबित!)")}
                      </span>
                    ) : (
                      <span className="text-[#717973]">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs font-semibold tabular-nums text-[#123B2A]">
                    {formatINR(tool.depositAmount)}
                    {tool.status === "Issued" && (
                      <span className="block text-[10px] text-[#717973] font-normal">
                        {tr(lang, "Held", "जमा")}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge
                      tone={
                        isOverdue
                          ? "danger"
                          : tool.status === "Available"
                          ? "emerald"
                          : tool.status === "Damaged"
                          ? "amber"
                          : "sky"
                      }
                    >
                      {isOverdue ? tr(lang, "Overdue", "विलंबित") : st(lang, tool.status)}
                    </StatusBadge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {isOverdue && (
                        <button
                          onClick={() =>
                            notify(tr(lang, `Hindi overdue return reminder sent to ${tool.currentBorrowerName}!`, `${tool.currentBorrowerName} को हिंदी वापसी रिमाइंडर भेजा गया!`), "info")
                          }
                          className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#93000A] hover:bg-[#FCA5A5]"
                          title={tr(lang, "Send Hindi overdue reminder", "हिंदी रिमाइंडर भेजें")}
                        >
                          <BellRing className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {tool.status === "Available" ? (
                        <button
                          onClick={() => setIssueModalId(tool.id)}
                          className="px-3 py-1 rounded-lg bg-[#123B2A] text-white text-xs font-semibold"
                        >
                          {tr(lang, "Check Out", "जारी करें")}
                        </button>
                      ) : tool.status === "Issued" ? (
                        <button
                          onClick={() => {
                            setReturnModalId(tool.id);
                            setLateDays(isOverdue ? "3" : "0");
                            setCondIn("Good");
                            setDamageCharge("0");
                          }}
                          className="px-3 py-1 rounded-lg bg-[#E4F5E9] text-[#0D3727] border border-[#B7DFC5] text-xs font-semibold"
                        >
                          {tr(lang, "Check In & Settle", "जमा लें व हिसाब करें")}
                        </button>
                      ) : (
                        <button
                          onClick={() => notify(tr(lang, `${tool.code} marked repaired & ready.`, `${tool.code} मरम्मत के बाद तैयार।`))}
                          className="px-3 py-1 rounded-lg border border-[#C1C8C2] text-xs font-semibold text-[#414844]"
                        >
                          {tr(lang, "Repair Log", "मरम्मत लॉग")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="dharti-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            {tr(lang, "Whitefly / Peak-Demand Waitlist", "सफेद मक्खी / उच्च मांग प्रतीक्षा सूची")}
          </h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {state.toolWaitlist.map((w) => (
            <div key={w.id} className="p-3.5 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[#101C2C]">{w.farmerName}</span>
                <StatusBadge tone="amber">{catLabel(lang, w.toolType)}</StatusBadge>
              </div>
              <div className="text-[11px] text-[#414844]">
                {villageDisplay(lang, w.village, state.villages)} • {w.phone}
              </div>
              <div className="text-[10px] text-[#717973]">{w.reason} ({w.requestedOn})</div>
            </div>
          ))}
        </div>
      </div>

      {issueModalId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-[#D8E2DB]">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">{tr(lang, "Check Out Tool", "उपकरण जारी करें")}</h3>
              <button onClick={() => setIssueModalId(null)}><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Farmer", "किसान")}</label>
              <select
                value={borrowerId}
                onChange={(e) => setBorrowerId(e.target.value)}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
              >
                {state.farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({villageDisplay(lang, f.villageName, state.villages)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Return Due Date", "वापसी की अंतिम तिथि")}</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Check-Out Condition", "देते समय स्थिति")}</label>
              <select
                value={condOut}
                onChange={(e) => setCondOut(e.target.value as "Good" | "Minor Wear")}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
              >
                <option value="Good">{tr(lang, "Good (Photo Logged)", "अच्छी हालत (फोटो दर्ज)")}</option>
                <option value="Minor Wear">{tr(lang, "Minor Wear (Photo Logged)", "हल्का उपयोग (फोटो दर्ज)")}</option>
              </select>
            </div>
            <button
              onClick={() => {
                issueSmallTool(issueModalId, borrowerId, dueDate, condOut);
                setIssueModalId(null);
              }}
              className="w-full h-10 rounded-xl bg-[#123B2A] text-white text-xs font-semibold"
            >
              {tr(lang, "Hold ₹1,000 Deposit & Check Out", "₹1,000 जमा लेकर जारी करें")}
            </button>
          </div>
        </div>
      )}

      {returnModalId && returningTool && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-[#D8E2DB]">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">
                {tr(lang, `Check In #${returningTool.code} & Settle Deposit`, `#${returningTool.code} वापसी व जमा निपटान`)}
              </h3>
              <button onClick={() => setReturnModalId(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Return Condition", "वापसी स्थिति")}</label>
                <select
                  value={condIn}
                  onChange={(e) => {
                    const v = e.target.value as "Good" | "Minor Wear" | "Cracked";
                    setCondIn(v);
                    if (v === "Cracked") setDamageCharge("450");
                    else setDamageCharge("0");
                  }}
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                >
                  <option value="Good">{tr(lang, "Good", "अच्छी")}</option>
                  <option value="Minor Wear">{tr(lang, "Minor Wear", "हल्का उपयोग")}</option>
                  <option value="Cracked">{tr(lang, "Cracked Tank (₹450)", "टूटी टंकी (₹450)")}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Late Days (× ₹150)", "विलंब दिन (× ₹150)")}</label>
                <input
                  type="number"
                  min={0}
                  value={lateDays}
                  onChange={(e) => setLateDays(e.target.value)}
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Damage Deduction (₹)", "क्षति कटौती (₹)")}</label>
              <input
                type="number"
                min={0}
                value={damageCharge}
                onChange={(e) => setDamageCharge(e.target.value)}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm tabular-nums"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#E4F5E9] border border-[#B7DFC5] space-y-1.5 text-xs">
              <div className="flex justify-between"><span>{tr(lang, "Deposit Held", "जमा राशि")}</span><span className="tabular-nums">{formatINR(returningTool.depositAmount)}</span></div>
              <div className="flex justify-between text-[#92400E]"><span>{tr(lang, "Late Fee Deduction", "विलंब शुल्क कटौती")}</span><span className="tabular-nums">-{formatINR(calcLate)}</span></div>
              <div className="flex justify-between text-[#BA1A1A]"><span>{tr(lang, "Damage Deduction", "क्षति कटौती")}</span><span className="tabular-nums">-{formatINR(calcDmg)}</span></div>
              <div className="flex justify-between font-bold text-sm text-[#123B2A] pt-1.5 border-t border-[#B7DFC5]">
                <span>{tr(lang, "Refund to Farmer", "किसान को वापसी")}</span>
                <span className="tabular-nums">{formatINR(calcRefund)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                returnSmallTool(returnModalId, condIn, calcDmg, Number(lateDays) || 0);
                setReturnModalId(null);
              }}
              className="w-full h-10 rounded-xl bg-[#123B2A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#B7F34A]" />
              {tr(lang, `Complete Check-In & Refund ${formatINR(calcRefund)}`, `वापसी पूरी करें व ${formatINR(calcRefund)} लौटाएं`)}
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
