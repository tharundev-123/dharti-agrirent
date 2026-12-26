"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Wrench, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { formatINR, st, tr } from "@/lib/i18n";

export default function MaintenancePage() {
  const { state, logMaintenance, completeMaintenance, reorderSparePart } = useDharti();
  const lang = state.language;
  const [modalOpen, setModalOpen] = useState(false);
  const [eqId, setEqId] = useState(state.equipment[14]?.id || state.equipment[0]?.id || "");
  const [type, setType] = useState<"Breakdown" | "Preventive Service">("Breakdown");
  const [issue, setIssue] = useState("Snapped main drive belt mid-field");
  const [cost, setCost] = useState("4200");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const eq = state.equipment.find((x) => x.id === eqId);
    if (!eq) return;
    logMaintenance({
      equipmentId: eq.id,
      equipmentCode: eq.code,
      equipmentName: eq.name,
      type,
      issue,
      mechanicName: "Vikram Sharma",
      estimatedCost: Number(cost) || 3500,
      status: "Open",
    });
    setModalOpen(false);
  };

  return (
    <AppShell
      title={tr(lang, "Maintenance & Breakdown Tracking", "रखरखाव व खराबी ट्रैकिंग")}
      subtitle={tr(
        lang,
        "Engine-hour service triggers • Instant mechanic alerts • Pre-season spare parts inventory",
        "इंजन घंटे सर्विस अलर्ट • मैकेनिक को तुरंत सूचना • सीज़न पूर्व स्पेयर पार्ट्स स्टॉक"
      )}
      actions={
        <button
          onClick={() => setModalOpen(true)}
          className="h-9 px-4 rounded-xl btn-dharti-danger text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {tr(lang, "Log Breakdown", "खराबी दर्ज करें")}
        </button>
      }
    >
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {state.maintenanceTickets.map((t) => (
            <div
              key={t.id}
              className={`dharti-card p-5 flex items-center justify-between gap-4 border-l-4 ${
                t.status === "Completed"
                  ? "border-l-[#10B981]"
                  : t.type === "Breakdown"
                  ? "border-l-[#BA1A1A]"
                  : "border-l-[#F59E0B]"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    tone={
                      t.status === "Completed"
                        ? "emerald"
                        : t.type === "Breakdown"
                        ? "danger"
                        : "amber"
                    }
                  >
                    {t.status === "Completed"
                      ? st(lang, "Completed")
                      : t.type === "Breakdown"
                      ? st(lang, "Breakdown")
                      : tr(lang, "Preventive Service", "नियमित सर्विस")}
                  </StatusBadge>
                  {t.waitingFarmersNotified > 0 && (
                    <StatusBadge tone="sky">
                      {tr(
                        lang,
                        `${t.waitingFarmersNotified} waiting farmers notified in Hindi`,
                        `${t.waitingFarmersNotified} प्रतीक्षारत किसानों को हिंदी सूचना भेजी`
                      )}
                    </StatusBadge>
                  )}
                </div>
                <h3 className="font-display font-bold text-base text-[#101C2C]">
                  {t.equipmentCode} {t.equipmentName}
                </h3>
                <p className="text-xs text-[#414844]">{t.issue}</p>
                <div className="text-[11px] text-[#717973]">
                  {tr(lang, "Mechanic:", "मैकेनिक:")} {t.mechanicName} • {tr(lang, "Est. Cost", "अनुमानित खर्च")} {formatINR(t.estimatedCost)} • {t.reportedAt}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center ${
                    t.status === "Completed"
                      ? "bg-[#E4F5E9] text-[#10B981]"
                      : t.type === "Breakdown"
                      ? "bg-[#FFDAD6] text-[#BA1A1A]"
                      : "bg-[#FEF3C7] text-[#F59E0B]"
                  }`}
                >
                  {t.status === "Completed" ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : t.type === "Breakdown" ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <Wrench className="w-5 h-5" />
                  )}
                </div>
                {t.status !== "Completed" && (
                  <button
                    onClick={() => completeMaintenance(t.id)}
                    className="px-3 py-1 rounded-lg bg-[#123B2A] text-white text-[11px] font-semibold"
                  >
                    {tr(lang, "Mark Fixed", "ठीक हो गया")}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 dharti-card p-5 space-y-4">
          <div>
            <h2 className="font-display font-bold text-base text-[#101C2C]">
              {tr(lang, "Spare Parts Inventory", "स्पेयर पार्ट्स स्टॉक")}
            </h2>
            <p className="text-xs text-[#414844]">
              {tr(lang, "Pre-season stock checks avoid mid-harvest downtime", "कटाई के बीच खराबी रोकने के लिए समय पर स्टॉक")}
            </p>
          </div>

          <div className="divide-y divide-[#EEF2EF]">
            {state.spareParts.map((part) => {
              const low = part.stock <= part.minStock;
              return (
                <div key={part.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#101C2C]">{part.name}</div>
                    <div className="text-[11px] text-[#717973]">
                      {tr(lang, "Min:", "न्यूनतम:")} {part.minStock} {part.unit} • {formatINR(part.unitCost)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold tabular-nums ${low ? "text-[#BA1A1A]" : "text-[#123B2A]"}`}>
                      {part.stock} {part.unit} {low ? tr(lang, "(Reorder)", "(कम स्टॉक)") : ""}
                    </span>
                    <button
                      onClick={() => reorderSparePart(part.id, 5)}
                      className="px-2.5 py-1 rounded-lg bg-[#E4F5E9] hover:bg-[#C0EDD4] text-[#0D3727] text-[11px] font-semibold"
                    >
                      +5
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-[#D8E2DB]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">
                {tr(lang, "Log Breakdown / Service Ticket", "खराबी / सर्विस टिकट दर्ज करें")}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Machine", "मशीन")}</label>
              <select
                value={eqId}
                onChange={(e) => setEqId(e.target.value)}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
              >
                {state.equipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.code} — {eq.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Type", "प्रकार")}</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "Breakdown" | "Preventive Service")}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
              >
                <option value="Breakdown">{tr(lang, "Breakdown (Alerts waiting farmers)", "खराबी (प्रतीक्षारत किसानों को अलर्ट)")}</option>
                <option value="Preventive Service">{tr(lang, "Preventive Service", "नियमित सर्विस")}</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Issue Description", "समस्या का विवरण")}</label>
              <input
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#414844]">{tr(lang, "Estimated Repair Cost (₹)", "अनुमानित मरम्मत खर्च (₹)")}</label>
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl btn-dharti-danger text-xs font-semibold"
            >
              {tr(lang, "Alert Mechanic & Notify Waiting Farmers", "मैकेनिक व प्रतीक्षारत किसानों को अलर्ट भेजें")}
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
