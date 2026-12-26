"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { api, ApiError } from "@/lib/api";
import { formatINR, tr } from "@/lib/i18n";

export default function MaintenancePage() {
  const { state, authUser, notify } = useDharti();
  const lang = state.language;

  const [tickets, setTickets] = useState<
    Array<{
      id: number;
      machine_id: number;
      machine_name: string;
      machine_type: string;
      service_date: string;
      description: string;
      cost: number;
      status: "open" | "done";
    }>
  >([]);
  const [machines, setMachines] = useState<
    Array<{
      id: number;
      name: string;
      type: string;
      status: string;
      engine_hours: number;
      service_due: boolean;
      next_service_at: number;
    }>
  >([]);
  const [parts, setParts] = useState<
    Array<{
      id: number;
      name: string;
      machine_type: string | null;
      quantity: number;
      min_stock: number;
      unit_cost: number;
    }>
  >([]);
  const [waitingAlert, setWaitingAlert] = useState<
    Array<{ booking_id: number; farmer_name: string; phone: string; village: string; start_time: string }>
  >([]);

  const [machineId, setMachineId] = useState("");
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState("");
  const [partName, setPartName] = useState("");
  const [partQty, setPartQty] = useState("2");
  const [partCost, setPartCost] = useState("500");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getMaintenance();
      setTickets(res.tickets);
      setMachines(res.machines);
      setParts(res.spare_parts);
      setMachineId((prev) => prev || (res.machines[0] ? String(res.machines[0].id) : ""));
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to load maintenance.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (authUser?.role === "admin") loadAll();
  }, [authUser, loadAll]);

  const handleLogTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineId || !description.trim()) return;
    setSaving(true);
    try {
      const res = await api.createMaintenance({
        machine_id: Number(machineId),
        description: description.trim(),
        cost: Number(cost) || 0,
      });
      setWaitingAlert(res.waiting_farmers);
      setDescription("");
      setCost("");
      notify(
        tr(
          lang,
          `Ticket logged! ${res.waiting_farmers.length} waiting farmer(s) affected.`,
          `टिकट दर्ज! ${res.waiting_farmers.length} किसान प्रतीक्षा में।`
        ),
        res.waiting_farmers.length > 0 ? "warning" : "success"
      );
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to create ticket.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddPart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partName.trim()) return;
    setSaving(true);
    try {
      await api.addSparePart({
        name: partName.trim(),
        quantity: Number(partQty) || 0,
        min_stock: 2,
        unit_cost: Number(partCost) || 0,
      });
      setPartName("");
      notify(tr(lang, "Spare part added!", "स्पेयर पार्ट जोड़ा गया!"), "success");
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to add part.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title={tr(lang, "Maintenance & Spare Parts", "रखरखाव व स्पेयर पार्ट्स")}
      subtitle={tr(
        lang,
        "Breakdown alerts, waiting farmers, engine hours service tracker & spares (SQLite)",
        "ब्रेकडाउन अलर्ट, प्रतीक्षारत किसान, इंजन घंटे व स्पेयर पार्ट्स"
      )}
      actions={
        <button
          type="button"
          onClick={loadAll}
          className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      }
    >
      {waitingAlert.length > 0 && (
        <div className="mb-4 p-4 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-xs text-[#78350F] space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Waiting Farmers to Notify ({waitingAlert.length})
          </div>
          {waitingAlert.map((w) => (
            <div key={w.booking_id}>
              Booking #{w.booking_id} — <strong>{w.farmer_name}</strong> ({w.village}, {w.phone}) at {w.start_time}
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleLogTicket} className="lg:col-span-4 dharti-card p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[#101C2C]">
            <Wrench className="w-4 h-4 text-[#006C49]" />
            Log Breakdown / Service
          </div>
          <label className="block space-y-1">
            <span className="font-semibold">Machine</span>
            <select
              value={machineId}
              onChange={(e) => setMachineId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#C1C8C2] bg-white"
            >
              {machines.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name} ({m.engine_hours} hrs)
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Issue / Service Description</span>
            <input
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Snapped drive belt"
              className="w-full h-10 px-3 rounded-xl border border-[#C1C8C2] bg-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Estimated Cost (Rs)</span>
            <input
              type="number"
              min="0"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="2500"
              className="w-full h-10 px-3 rounded-xl border border-[#C1C8C2] bg-white"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 rounded-xl btn-dharti-primary font-semibold inline-flex items-center justify-center gap-1.5"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Log Ticket &amp; Check Waiting Farmers
          </button>
        </form>

        <div className="lg:col-span-8 dharti-card p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            Service Tickets ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-[#414844]">No maintenance tickets yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-[#101C2C]">
                      #{t.id} {t.machine_name} — {t.description}
                    </div>
                    <div className="text-[#414844]">
                      {t.service_date} • {formatINR(t.cost)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={t.status === "done" ? "emerald" : "danger"}>{t.status}</StatusBadge>
                    {t.status === "open" ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.completeMaintenance(t.id);
                          notify("Service marked done — machine is now idle!", "success");
                          await loadAll();
                        }}
                        className="px-3 py-1 rounded-lg bg-[#123B2A] text-white font-semibold"
                      >
                        Mark Done
                      </button>
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Spare Parts Stock */}
      <div className="dharti-card p-5 mt-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            Spare Parts Store ({parts.length})
          </h2>
          <form onSubmit={handleAddPart} className="flex flex-wrap gap-2 text-xs">
            <input
              required
              value={partName}
              onChange={(e) => setPartName(e.target.value)}
              placeholder="Part name (e.g. Drive belt)"
              className="h-9 px-3 rounded-lg border border-[#C1C8C2] bg-white"
            />
            <input
              type="number"
              min="0"
              value={partQty}
              onChange={(e) => setPartQty(e.target.value)}
              className="w-16 h-9 px-2 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Qty"
            />
            <input
              type="number"
              min="0"
              value={partCost}
              onChange={(e) => setPartCost(e.target.value)}
              className="w-24 h-9 px-2 rounded-lg border border-[#C1C8C2] bg-white"
              placeholder="Cost"
            />
            <button type="submit" className="h-9 px-3 rounded-lg btn-dharti-primary font-semibold">
              Add Part
            </button>
          </form>
        </div>
        {parts.length === 0 ? (
          <p className="text-xs text-[#414844]">No spare parts added yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {parts.map((p) => (
              <div key={p.id} className="p-3 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] flex justify-between items-center">
                <div>
                  <div className="font-semibold text-[#101C2C]">{p.name}</div>
                  <div className="text-[#414844]">
                    Stock: <strong>{p.quantity}</strong> • {formatINR(p.unit_cost)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.restockSparePart(p.id, 1);
                    await loadAll();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#C1C8C2] font-semibold"
                >
                  +1
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
