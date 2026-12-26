"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { api, ApiError, ApiMachine } from "@/lib/api";
import { formatINR, tr } from "@/lib/i18n";

export default function AnalyticsPage() {
  const { state, authUser, notify } = useDharti();
  const lang = state.language;

  const [machines, setMachines] = useState<ApiMachine[]>([]);
  const [subsidies, setSubsidies] = useState<
    Array<{
      id: number;
      machine_id: number | null;
      machine_name: string | null;
      scheme: string;
      eligible_amount: number;
      disbursed_amount: number;
      stage: "Applied" | "Verified" | "Disbursed";
      bank_ref: string | null;
    }>
  >([]);
  const [emis, setEmis] = useState<
    Array<{
      id: number;
      machine_id: number;
      machine_name: string;
      lender: string;
      monthly_amount: number;
      due_day: number;
      total_months: number;
      paid_months: number;
      status: "active" | "closed";
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [subScheme, setSubScheme] = useState("SMAM 40% Harvester Subsidy");
  const [subEligible, setSubEligible] = useState("800000");
  const [subBankRef, setSubBankRef] = useState("");
  const [emiMachineId, setEmiMachineId] = useState("");
  const [emiLender, setEmiLender] = useState("");
  const [emiAmount, setEmiAmount] = useState("18000");
  const [emiMonths, setEmiMonths] = useState("60");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, sRes, eRes] = await Promise.all([
        api.getMachines(),
        api.getSubsidies(),
        api.getEmis(),
      ]);
      setMachines(mRes.machines);
      setSubsidies(sRes.subsidies);
      setEmis(eRes.emis);
      setEmiMachineId((prev) => prev || (mRes.machines[0] ? String(mRes.machines[0].id) : ""));
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to load finance data.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (authUser?.role === "admin") loadAll();
  }, [authUser, loadAll]);

  const handleAddSubsidy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createSubsidy({
        scheme: subScheme.trim(),
        eligible_amount: Number(subEligible) || 0,
        bank_ref: subBankRef.trim() || undefined,
      });
      setSubBankRef("");
      notify("Subsidy claim saved!", "success");
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to save subsidy.", "error");
    }
  };

  const handleAddEmi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emiMachineId || !emiLender.trim()) return;
    try {
      await api.createEmi({
        machine_id: Number(emiMachineId),
        lender: emiLender.trim(),
        monthly_amount: Number(emiAmount) || 0,
        total_months: Number(emiMonths) || 60,
      });
      setEmiLender("");
      notify("Tractor EMI added!", "success");
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to add EMI.", "error");
    }
  };

  return (
    <AppShell
      title={tr(lang, "Subsidies & Tractor EMIs", "सब्सिडी व ट्रैक्टर EMI")}
      subtitle={tr(
        lang,
        "40% harvester subsidy claim tracking & monthly loan EMIs (SQLite)",
        "40% हार्वेस्टर सब्सिडी ट्रैकिंग और मासिक ट्रैक्टर लोन EMI"
      )}
      actions={
        <div className="flex gap-2">
          <a
            href="/api/dashboard/export?period=season"
            className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={loadAll}
            className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      }
    >
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        {/* 40% Subsidy Claims */}
        <div className="dharti-card p-5 space-y-4">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            40% Harvester Subsidy Claims ({subsidies.length})
          </h2>
          <form onSubmit={handleAddSubsidy} className="grid grid-cols-2 gap-2 text-xs">
            <input
              required
              value={subScheme}
              onChange={(e) => setSubScheme(e.target.value)}
              className="col-span-2 h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Scheme"
            />
            <input
              required
              type="number"
              min="1"
              value={subEligible}
              onChange={(e) => setSubEligible(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Eligible Rs"
            />
            <input
              value={subBankRef}
              onChange={(e) => setSubBankRef(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Bank ref (optional)"
            />
            <button type="submit" className="col-span-2 h-9 rounded-lg btn-dharti-primary font-semibold">
              Add Subsidy Claim
            </button>
          </form>

          {subsidies.length === 0 ? (
            <p className="text-xs text-[#414844]">No subsidy claims tracked yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {subsidies.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-[#101C2C]">{s.scheme}</span>
                    <StatusBadge tone={s.stage === "Disbursed" ? "emerald" : "amber"}>{s.stage}</StatusBadge>
                  </div>
                  <div className="text-[#414844]">
                    Disbursed: <strong>{formatINR(s.disbursed_amount)}</strong> / {formatINR(s.eligible_amount)}
                    {s.bank_ref ? ` • Ref: ${s.bank_ref}` : ""}
                  </div>
                  {s.stage !== "Disbursed" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateSubsidy(s.id, { stage: "Disbursed" });
                        notify("Subsidy marked Disbursed!", "success");
                        await loadAll();
                      }}
                      className="px-3 py-1 rounded-lg bg-[#123B2A] text-white font-semibold"
                    >
                      Mark Disbursed
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tractor Loan EMIs */}
        <div className="dharti-card p-5 space-y-4">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            Tractor Loan EMIs ({emis.length})
          </h2>
          <form onSubmit={handleAddEmi} className="grid grid-cols-2 gap-2 text-xs">
            <select
              value={emiMachineId}
              onChange={(e) => setEmiMachineId(e.target.value)}
              className="col-span-2 h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
            >
              {machines.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              required
              value={emiLender}
              onChange={(e) => setEmiLender(e.target.value)}
              className="col-span-2 h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Bank / Lender (e.g. SBI Indore)"
            />
            <input
              required
              type="number"
              min="1"
              value={emiAmount}
              onChange={(e) => setEmiAmount(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Monthly Rs"
            />
            <input
              required
              type="number"
              min="1"
              value={emiMonths}
              onChange={(e) => setEmiMonths(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Total months"
            />
            <button type="submit" className="col-span-2 h-9 rounded-lg btn-dharti-primary font-semibold">
              Add Tractor EMI
            </button>
          </form>

          {emis.length === 0 ? (
            <p className="text-xs text-[#414844]">No tractor EMIs tracked yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {emis.map((em) => (
                <div key={em.id} className="p-3 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] flex justify-between items-center gap-2">
                  <div>
                    <div className="font-semibold text-[#101C2C]">
                      {em.machine_name} — {em.lender}
                    </div>
                    <div className="text-[#414844]">
                      {formatINR(em.monthly_amount)}/mo • Paid {em.paid_months}/{em.total_months} months
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={em.status === "closed" ? "emerald" : "amber"}>{em.status}</StatusBadge>
                    {em.status === "active" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.payEmi(em.id);
                          notify("EMI installment recorded!", "success");
                          await loadAll();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#123B2A] text-white font-semibold"
                      >
                        Pay 1 EMI
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
