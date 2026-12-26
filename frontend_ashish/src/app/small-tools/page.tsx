"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Sprout } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { api, ApiError, ApiFarmer, ApiMachine } from "@/lib/api";
import { formatINR, tr } from "@/lib/i18n";

interface CheckoutItem {
  id: number;
  machine_id: number;
  machine_name: string;
  farmer_id: number;
  farmer_name: string;
  farmer_phone: string;
  farmer_village: string;
  checkout_date: string;
  due_date: string | null;
  return_date: string | null;
  daily_rate: number;
  deposit: number;
  condition_out: string | null;
  condition_in: string | null;
  damage_charge: number;
  late_fee: number;
  refund_amount: number | null;
  overdue_days: number;
  status: "out" | "returned";
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function SmallToolsPage() {
  const { state, authUser, notify } = useDharti();
  const lang = state.language;

  const [tools, setTools] = useState<ApiMachine[]>([]);
  const [checkouts, setCheckouts] = useState<CheckoutItem[]>([]);
  const [farmers, setFarmers] = useState<ApiFarmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Checkout form state
  const [toolId, setToolId] = useState("");
  const [farmerId, setFarmerId] = useState("");
  const [dueDate, setDueDate] = useState(todayIso);
  const [deposit, setDeposit] = useState("1000");
  const [condOut, setCondOut] = useState("Good");
  const [saving, setSaving] = useState(false);

  // Return modal state
  const [returnTarget, setReturnTarget] = useState<CheckoutItem | null>(null);
  const [condIn, setCondIn] = useState("Good");
  const [damageCharge, setDamageCharge] = useState("0");
  const [returnDate, setReturnDate] = useState(todayIso);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [toolsRes, farmersRes] = await Promise.all([api.getTools(), api.getFarmers()]);
      setTools(toolsRes.tools);
      setCheckouts(toolsRes.checkouts);
      setFarmers(farmersRes.farmers);
      const firstIdle = toolsRes.tools.find((t) => t.status === "idle");
      setToolId((prev) => prev || (firstIdle ? String(firstIdle.id) : ""));
      setFarmerId((prev) => prev || (farmersRes.farmers[0] ? String(farmersRes.farmers[0].id) : ""));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load small tools.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authUser?.role === "admin") loadAll();
  }, [authUser, loadAll]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolId || !farmerId) return;
    setSaving(true);
    try {
      await api.checkoutTool({
        machine_id: Number(toolId),
        farmer_id: Number(farmerId),
        due_date: dueDate,
        condition_out: condOut,
        deposit: Number(deposit) || 1000,
      });
      notify(tr(lang, "Tool checked out!", "उपकरण जारी हो गया!"), "success");
      setToolId("");
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Checkout failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    setSaving(true);
    try {
      const res = await api.returnTool(returnTarget.id, {
        condition_in: condIn,
        damage_charge: Number(damageCharge) || 0,
        return_date: returnDate,
      });
      notify(
        tr(
          lang,
          `Returned! Late fee ${formatINR(res.late_fee)}, Damage ${formatINR(res.damage_charge)}, Refund ${formatINR(res.refund_amount)}.`,
          `वापस हुआ! लेट शुल्क ${formatINR(res.late_fee)}, नुकसान ${formatINR(res.damage_charge)}, वापसी ${formatINR(res.refund_amount)}।`
        ),
        "success"
      );
      setReturnTarget(null);
      setDamageCharge("0");
      setCondIn("Good");
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Return failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title={tr(lang, "Small Tools Store", "छोटे उपकरण स्टोर")}
      subtitle={tr(
        lang,
        "Rs 300/day • Rs 1,000 deposit • Automatic late fee & damage deduction (SQLite)",
        "₹300/दिन • ₹1,000 जमा • लेट शुल्क व नुकसान कटौती"
      )}
      actions={
        <button
          type="button"
          onClick={loadAll}
          className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          {tr(lang, "Refresh", "ताज़ा करें")}
        </button>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-[#FFDAD6] text-[#93000A] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Issue Tool Form */}
        <form onSubmit={handleCheckout} className="lg:col-span-4 dharti-card p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[#101C2C]">
            <Sprout className="w-4 h-4 text-[#006C49]" />
            {tr(lang, "Check Out Tool", "उपकरण जारी करें")}
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-[#414844]">{tr(lang, "Tool (idle)", "उपकरण (उपलब्ध)")}</span>
            <select
              required
              value={toolId}
              onChange={(e) => setToolId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#C1C8C2] bg-white"
            >
              <option value="">{tr(lang, "Select tool...", "उपकरण चुनें...")}</option>
              {tools
                .filter((t) => t.status === "idle")
                .map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name} ({formatINR(t.rate)}/day)
                  </option>
                ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-[#414844]">{tr(lang, "Farmer", "किसान")}</span>
            <select
              required
              value={farmerId}
              onChange={(e) => setFarmerId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#C1C8C2] bg-white"
            >
              <option value="">{tr(lang, "Select farmer...", "किसान चुनें...")}</option>
              {farmers.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.name} ({f.village})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="font-semibold text-[#414844]">{tr(lang, "Due Date", "वापसी तिथि")}</span>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-[#C1C8C2] bg-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#414844]">{tr(lang, "Deposit (Rs)", "जमा (₹)")}</span>
              <input
                type="number"
                min="0"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-[#C1C8C2] bg-white"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-[#414844]">{tr(lang, "Condition Out", "जारी करते समय स्थिति")}</span>
            <select
              value={condOut}
              onChange={(e) => setCondOut(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#C1C8C2] bg-white"
            >
              <option value="Good">Good</option>
              <option value="Minor Wear">Minor Wear</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={saving || farmers.length === 0}
            className="w-full h-10 rounded-xl btn-dharti-primary font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {tr(lang, "Issue Tool", "उपकरण जारी करें")}
          </button>
        </form>

        {/* Checkouts & Overdue List */}
        <div className="lg:col-span-8 dharti-card p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            {tr(lang, "Tool Checkouts & Returns", "उपकरण जारी व वापसी")} ({checkouts.length})
          </h2>

          {returnTarget && (
            <form
              onSubmit={handleReturn}
              className="p-4 rounded-xl bg-[#E4F5E9] border border-[#10B981] space-y-3 text-xs"
            >
              <div className="font-bold text-[#0D3727]">
                {tr(lang, `Return: ${returnTarget.machine_name} (${returnTarget.farmer_name})`, `वापसी: ${returnTarget.machine_name}`)}
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="font-semibold">Return Date</span>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[#C1C8C2] bg-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Condition In</span>
                  <select
                    value={condIn}
                    onChange={(e) => setCondIn(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[#C1C8C2] bg-white"
                  >
                    <option value="Good">Good</option>
                    <option value="Minor Wear">Minor Wear</option>
                    <option value="Cracked">Cracked / Damaged</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Damage Charge (Rs)</span>
                  <input
                    type="number"
                    min="0"
                    value={damageCharge}
                    onChange={(e) => setDamageCharge(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[#C1C8C2] bg-white"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-[#123B2A] text-white font-semibold"
                >
                  {tr(lang, "Confirm Return & Calculate Refund", "वापसी दर्ज करें")}
                </button>
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#C1C8C2]"
                >
                  {tr(lang, "Cancel", "रद्द")}
                </button>
              </div>
            </form>
          )}

          {checkouts.length === 0 ? (
            <p className="text-xs text-[#414844] py-4">
              {tr(lang, "No tool checkouts yet.", "अभी कोई उपकरण जारी नहीं हुआ है।")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E4EBE5] text-left text-[#414844]">
                    <th className="py-2 px-2">Tool</th>
                    <th className="py-2 px-2">Farmer</th>
                    <th className="py-2 px-2">Due / Status</th>
                    <th className="py-2 px-2 text-right">Deposit</th>
                    <th className="py-2 px-2 text-right">Fees / Refund</th>
                    <th className="py-2 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {checkouts.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 px-2 font-semibold">{c.machine_name}</td>
                      <td className="py-2 px-2">
                        {c.farmer_name} <span className="text-[#717973]">({c.farmer_village})</span>
                      </td>
                      <td className="py-2 px-2">
                        <div>{c.due_date || c.checkout_date}</div>
                        <StatusBadge
                          tone={
                            c.status === "returned"
                              ? "emerald"
                              : c.overdue_days > 0
                              ? "danger"
                              : "amber"
                          }
                        >
                          {c.status === "returned"
                            ? "returned"
                            : c.overdue_days > 0
                            ? `${c.overdue_days}d late`
                            : "out"}
                        </StatusBadge>
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums">{formatINR(c.deposit)}</td>
                      <td className="py-2 px-2 text-right tabular-nums">
                        {c.status === "returned" ? (
                          <div>
                            <div>Late: {formatINR(c.late_fee)} | Dmg: {formatINR(c.damage_charge)}</div>
                            <div className="font-bold text-[#006C49]">
                              Refund: {formatINR(c.refund_amount || 0)}
                            </div>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2 px-2 text-right">
                        {c.status === "out" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReturnTarget(c);
                              setCondIn("Good");
                              setDamageCharge("0");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#123B2A] text-white font-semibold"
                          >
                            {tr(lang, "Return", "वापसी")}
                          </button>
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] inline" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
