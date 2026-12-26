"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  X,
  MapPin,
  Phone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { bighaToAcres, formatINR, tr } from "@/lib/i18n";
import { api, ApiBillSummary, ApiError, ApiFarmer } from "@/lib/api";

const INDORE_VILLAGES = ["Rau", "Sanwer", "Depalpur", "Mhow", "Hatod", "Kampel"];

export default function FarmersPage() {
  const { state, notify } = useDharti();
  const lang = state.language;

  const [farmers, setFarmers] = useState<ApiFarmer[]>([]);
  const [bills, setBills] = useState<ApiBillSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [villageFilter, setVillageFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Add Farmer form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [village, setVillage] = useState("Rau");
  const [customVillage, setCustomVillage] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [bighaInput, setBighaInput] = useState("10");
  const [acresOverride, setAcresOverride] = useState("");
  const [crop, setCrop] = useState("Soybean");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [farmersRes, billsRes] = await Promise.all([api.getFarmers(), api.getBills()]);
      setFarmers(farmersRes.farmers);
      setBills(billsRes.bills);
      setSelectedId((prev) => {
        if (prev && farmersRes.farmers.some((f) => f.id === prev)) return prev;
        return farmersRes.farmers[0]?.id ?? null;
      });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load farmers from server.";
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const villageOptions = useMemo(() => {
    const set = new Set<string>(INDORE_VILLAGES);
    for (const f of farmers) {
      if (f.village) set.add(f.village);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [farmers]);

  const duesByFarmer = useMemo(() => {
    const map: Record<number, { dues: number; count: number }> = {};
    for (const b of bills) {
      if (!map[b.farmer_id]) map[b.farmer_id] = { dues: 0, count: 0 };
      map[b.farmer_id].dues += Number(b.balance_due) || 0;
      map[b.farmer_id].count += 1;
    }
    return map;
  }, [bills]);

  const filtered = useMemo(() => {
    return farmers.filter((f) => {
      if (villageFilter !== "ALL" && f.village.toLowerCase() !== villageFilter.toLowerCase()) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          f.village.toLowerCase().includes(q) ||
          f.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [farmers, villageFilter, search]);

  const selectedFarmer =
    farmers.find((f) => f.id === selectedId) || filtered[0] || null;
  const selectedStats = selectedFarmer
    ? duesByFarmer[selectedFarmer.id] || { dues: 0, count: 0 }
    : { dues: 0, count: 0 };

  const computedAcres = acresOverride.trim()
    ? Number(acresOverride) || 0
    : bighaToAcres(Number(bighaInput) || 0, 0.2755);

  const handleSaveFarmer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const chosenVillage = (village === "__CUSTOM__" ? customVillage : village).trim();
    if (!name.trim() || !phone.trim() || !chosenVillage) {
      setFormError(
        tr(lang, "Name, phone, and village are required.", "नाम, मोबाइल और गांव आवश्यक हैं।")
      );
      return;
    }
    if (!Number.isFinite(computedAcres) || computedAcres <= 0) {
      setFormError(
        tr(
          lang,
          "Field area in acres must be greater than 0.",
          "खेत का रकबा 0 से अधिक होना चाहिए।"
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createFarmer({
        name: name.trim(),
        phone: phone.trim(),
        village: chosenVillage,
        field: {
          acres: computedAcres,
          crop: crop.trim(),
          location_note: locationNote.trim() || undefined,
        },
      });
      notify(
        tr(
          lang,
          `Saved farmer ${res.farmer.name} (${res.field.acres} acres, ${res.field.crop}).`,
          `किसान ${res.farmer.name} सहेजा गया (${res.field.acres} एकड़, ${res.field.crop})।`
        ),
        "success"
      );
      setModalOpen(false);
      setName("");
      setPhone("");
      setLocationNote("");
      setCustomVillage("");
      setAcresOverride("");
      setSelectedId(res.farmer.id);
      await fetchData();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not save farmer.";
      setFormError(message);
      notify(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={tr(
        lang,
        `Farmer Directory (${farmers.length})`,
        `किसान निर्देशिका (${farmers.length})`
      )}
      subtitle={tr(
        lang,
        "Indore cluster • Fields saved once in acres (1 Bigha ≈ 0.2755 Acres)",
        "इंदौर क्षेत्र • खेत का रकबा एक बार एकड़ में सहेजें (1 बीघा ≈ 0.2755 एकड़)"
      )}
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold text-[#123B2A] hover:bg-[#F5F8F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {tr(lang, "Refresh", "ताज़ा करें")}
          </button>
          <button
            onClick={() => {
              setFormError(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl btn-dharti-primary text-xs font-semibold"
          >
            <Plus className="w-4 h-4 text-[#B7F34A]" />
            {tr(lang, "Add Farmer", "किसान जोड़ें")}
          </button>
        </div>
      }
    >
      {loadError && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 dharti-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-[#717973] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr(
                  lang,
                  "Search farmer, village, or phone...",
                  "किसान, गांव या मोबाइल खोजें..."
                )}
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#D4DDD6] text-xs"
              />
            </div>

            <select
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              className="h-9 px-3 rounded-full border border-[#C1C8C2] bg-white text-xs font-semibold text-[#123B2A]"
            >
              <option value="ALL">
                {tr(lang, `All Villages (${villageOptions.length})`, `सभी गांव (${villageOptions.length})`)}
              </option>
              {villageOptions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#414844]">
              <Loader2 className="w-4 h-4 animate-spin text-[#006C49]" />
              {tr(lang, "Loading farmers...", "किसान लोड हो रहे हैं...")}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#414844]">
              {tr(
                lang,
                farmers.length === 0
                  ? "No farmers yet. Add your first farmer."
                  : "No farmers found matching your filter.",
                farmers.length === 0
                  ? "अभी कोई किसान नहीं है। अपना पहला किसान जोड़ें।"
                  : "कोई किसान नहीं मिला।"
              )}
            </div>
          ) : (
            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="text-left text-xs font-semibold text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
                    <th className="py-2.5 px-3">{tr(lang, "Farmer", "किसान")}</th>
                    <th className="py-2.5 px-3">{tr(lang, "Village & Saved Area", "गांव व सहेजा रकबा")}</th>
                    <th className="py-2.5 px-3">{tr(lang, "Crop", "फसल")}</th>
                    <th className="py-2.5 px-3 text-right">{tr(lang, "Pending Dues", "बकाया राशि")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {filtered.map((f) => {
                    const totalAcres = f.fields.reduce((s, fl) => s + Number(fl.acres || 0), 0);
                    const dues = duesByFarmer[f.id]?.dues || 0;
                    const firstCrop = f.fields[0]?.crop || "-";
                    const active = selectedFarmer?.id === f.id;
                    return (
                      <tr
                        key={f.id}
                        onClick={() => setSelectedId(f.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? "bg-[#E4F5E9]/70" : "hover:bg-[#F9FBF9]"
                        }`}
                      >
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#101C2C] flex items-center gap-1.5">
                            {f.name}
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E4F5E9] text-[#0D3727] font-semibold">
                              #{f.id}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#414844]">{f.phone}</div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#414844]">
                          {f.village} •{" "}
                          <strong className="text-[#101C2C] tabular-nums">
                            {totalAcres.toFixed(2)} {tr(lang, "Acres", "एकड़")}
                          </strong>
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge
                            tone={firstCrop.toLowerCase().includes("soy") ? "emerald" : "amber"}
                          >
                            {firstCrop}
                          </StatusBadge>
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-semibold tabular-nums ${
                            dues > 0 ? "text-[#BA1A1A]" : "text-[#006C49]"
                          }`}
                        >
                          {formatINR(dues)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedFarmer && (
          <div className="lg:col-span-4 dharti-card p-5 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[#123B2A] text-white font-display font-bold flex items-center justify-center shrink-0">
                  {selectedFarmer.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-base text-[#101C2C] truncate">
                    {selectedFarmer.name}
                  </h2>
                  <div className="text-xs text-[#414844] flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" /> {selectedFarmer.village}
                  </div>
                  <div className="text-[11px] text-[#717973] flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 shrink-0" /> {selectedFarmer.phone}
                  </div>
                </div>
              </div>
              <StatusBadge tone="emerald">#{selectedFarmer.id}</StatusBadge>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F5F8F2] p-3 border border-[#E4EBE5]">
                <div className="text-[11px] font-medium text-[#414844]">
                  {tr(lang, "Total Land", "कुल भूमि")}
                </div>
                <div className="font-display font-bold text-base text-[#101C2C] mt-0.5 tabular-nums">
                  {selectedFarmer.fields
                    .reduce((s, f) => s + Number(f.acres || 0), 0)
                    .toFixed(2)}{" "}
                  {tr(lang, "Acres", "एकड़")}
                </div>
                <div className="text-[10px] text-[#717973]">
                  {tr(
                    lang,
                    `${selectedFarmer.fields.length} saved plot(s)`,
                    `${selectedFarmer.fields.length} सहेजे खेत`
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-[#F5F8F2] p-3 border border-[#E4EBE5]">
                <div className="text-[11px] font-medium text-[#414844]">
                  {tr(lang, "Pending Dues", "बकाया राशि")}
                </div>
                <div
                  className={`font-display font-bold text-base mt-0.5 tabular-nums ${
                    selectedStats.dues > 0 ? "text-[#BA1A1A]" : "text-[#006C49]"
                  }`}
                >
                  {formatINR(selectedStats.dues)}
                </div>
                <div className="text-[10px] text-[#717973]">
                  {tr(
                    lang,
                    `${selectedStats.count} bill(s)`,
                    `${selectedStats.count} बिल`
                  )}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#414844] mb-2">
                {tr(lang, "Saved Fields (Canonical Acres)", "सहेजे खेत (मानक एकड़ में)")}
              </h3>
              <div className="space-y-2">
                {selectedFarmer.fields.length === 0 ? (
                  <p className="text-xs text-[#717973]">
                    {tr(lang, "No fields saved yet.", "अभी कोई खेत दर्ज नहीं।")}
                  </p>
                ) : (
                  selectedFarmer.fields.map((fl) => (
                    <div
                      key={fl.id}
                      className="rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#101C2C]">
                          {fl.crop}
                        </div>
                        <div className="text-[11px] text-[#414844] truncate">
                          {fl.location_note || tr(lang, `Field #${fl.id}`, `खेत #${fl.id}`)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-[#123B2A] tabular-nums">
                          {fl.acres} {tr(lang, "Acres", "एकड़")}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <Link
              href={`/bookings?farmer=${selectedFarmer.id}`}
              className="w-full h-11 rounded-xl btn-dharti-primary text-xs font-semibold flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#B7F34A]" />
              {tr(
                lang,
                `Book Equipment for ${selectedFarmer.name.split(" ")[0]}`,
                `${selectedFarmer.name.split(" ")[0]} के लिए मशीन बुक करें`
              )}
            </Link>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveFarmer}
            className="w-full max-w-md bg-white rounded-2xl border border-[#D8E2DB] shadow-2xl p-5 sm:p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#101C2C]">
                {tr(lang, "Add Farmer & Save Field Once", "नया किसान व खेत जोड़ें")}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F5F8F2]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#414844]">
                  {tr(lang, "Farmer Name *", "किसान का नाम *")}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tr(lang, "e.g. Rajesh Patel", "जैसे राजेश पटेल")}
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#414844]">
                  {tr(lang, "Mobile *", "मोबाइल *")}
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9826100001"
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#414844]">
                  {tr(lang, "Village *", "गांव *")}
                </label>
                <select
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                >
                  {villageOptions.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                  <option value="__CUSTOM__">
                    {tr(lang, "+ Other village...", "+ अन्य गांव...")}
                  </option>
                </select>
              </div>
              {village === "__CUSTOM__" && (
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#414844]">
                    {tr(lang, "Enter Village Name *", "गांव का नाम लिखें *")}
                  </label>
                  <input
                    required
                    value={customVillage}
                    onChange={(e) => setCustomVillage(e.target.value)}
                    placeholder={tr(lang, "e.g. Khudel", "जैसे खुड़ैल")}
                    className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-[#414844]">
                  {tr(lang, "Crop *", "फसल *")}
                </label>
                <select
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                >
                  <option value="Soybean">{tr(lang, "Soybean", "सोयाबीन")}</option>
                  <option value="Wheat">{tr(lang, "Wheat", "गेहूं")}</option>
                  <option value="Gram">{tr(lang, "Gram / Chana", "चना")}</option>
                  <option value="Potato">{tr(lang, "Potato", "आलू")}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#414844]">
                  {tr(lang, "Location Note", "स्थान टिप्पणी")}
                </label>
                <input
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder={tr(lang, "Near temple / canal", "मंदिर / नहर के पास")}
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#E4F5E9] border border-[#B7DFC5] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-[#0D3727]">
                <span>{tr(lang, "Local Bigha → Acres", "बीघा → एकड़")}</span>
                <span>{tr(lang, "Factor: 0.2755 (Indore)", "गुणांक: 0.2755")}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={bighaInput}
                  onChange={(e) => {
                    setBighaInput(e.target.value);
                    setAcresOverride("");
                  }}
                  className="w-24 h-9 px-3 rounded-lg bg-white border border-[#B7DFC5] text-sm font-bold tabular-nums"
                />
                <span className="text-xs text-[#0D3727]">{tr(lang, "Bigha =", "बीघा =")}</span>
                <span className="font-display font-bold text-base text-[#123B2A] tabular-nums">
                  {computedAcres} {tr(lang, "Acres", "एकड़")}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#0D3727]">
                <span>{tr(lang, "Or enter acres directly:", "या सीधे एकड़ लिखें:")}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={acresOverride}
                  onChange={(e) => setAcresOverride(e.target.value)}
                  placeholder="e.g. 3.5"
                  className="w-24 h-7 px-2 rounded-md bg-white border border-[#B7DFC5] text-xs font-semibold tabular-nums"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#C1C8C2] text-xs font-semibold"
              >
                {tr(lang, "Cancel", "रद्द करें")}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#123B2A] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {tr(lang, "Save Farmer", "किसान सहेजें")}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
