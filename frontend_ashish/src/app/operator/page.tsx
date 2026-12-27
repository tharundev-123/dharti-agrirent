"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ReceiptIndianRupee,
  CalendarCheck,
  Fuel,
  PenTool,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { formatINR, tr } from "@/lib/i18n";
import {
  api,
  ApiBooking,
  ApiDieselLog,
  ApiError,
  ApiJobLogResponse,
  ApiOperator,
  formatBookingStatusLabel,
  formatDateTimeShort,
  formatPhotoUrl,
} from "@/lib/api";

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function OperatorJobLogContent() {
  const searchParams = useSearchParams();
  const bookingParam = searchParams.get("booking");
  const { state, authUser, notify } = useDharti();
  const lang = state.language;

  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [completedBookings, setCompletedBookings] = useState<ApiBooking[]>([]);
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [operatorId, setOperatorId] = useState<string>("");
  const [workDate, setWorkDate] = useState<string>(getTodayIso);
  const [startMeter, setStartMeter] = useState<string>("1200");
  const [endMeter, setEndMeter] = useState<string>("1203");
  const [acresCovered, setAcresCovered] = useState<string>("");
  const [daysUsed, setDaysUsed] = useState<string>("1");
  const [notes, setNotes] = useState<string>("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [farmerConfirms, setFarmerConfirms] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiJobLogResponse | null>(null);
  const [loggedMeta, setLoggedMeta] = useState<{
    farmerId: number;
    fieldId: number;
    machineType: string;
  } | null>(null);

  // Diesel log state (linked to selected booking & machine)
  const [dieselLitres, setDieselLitres] = useState<string>("");
  const [dieselCost, setDieselCost] = useState<string>("");
  const [dieselDate, setDieselDate] = useState<string>(getTodayIso);
  const [dieselNote, setDieselNote] = useState<string>("");
  const [dieselLogs, setDieselLogs] = useState<ApiDieselLog[]>([]);
  const [dieselSaving, setDieselSaving] = useState(false);
  const [dieselError, setDieselError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const isOperator = authUser?.role === "operator";
      const [bookingsRes, operatorsRes] = await Promise.all([
        api.getBookings(),
        isOperator ? Promise.resolve({ operators: [] }) : api.getOperators(true),
      ]);
      const openBookings = bookingsRes.bookings.filter(
        (b) => b.status !== "completed" && b.status !== "cancelled"
      );
      const doneBookings = bookingsRes.bookings.filter(
        (b) => b.status === "completed"
      );
      const realOps = operatorsRes.operators.filter((o) => o.phone && o.phone.trim() !== "");
      setBookings(openBookings);
      setCompletedBookings(doneBookings);
      setOperators(operatorsRes.operators);

      const paramId = bookingParam ? Number(bookingParam) : NaN;
      const chosen =
        openBookings.find((b) => b.id === paramId) || openBookings[0] || null;
      setSelectedBookingId(chosen?.id ?? null);
      if (chosen) {
        setAcresCovered(String(chosen.field_acres || ""));
        setOperatorId(
          chosen.operator_id
            ? String(chosen.operator_id)
            : isOperator && authUser?.operator_id
            ? String(authUser.operator_id)
            : realOps[0]
            ? String(realOps[0].id)
            : ""
        );
      }
    } catch (err) {
      setLoadError(
        err instanceof ApiError ? err.message : "Failed to load active bookings."
      );
    } finally {
      setLoading(false);
    }
  }, [bookingParam, authUser]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const fetchDieselLogs = useCallback(async (machineId?: number) => {
    try {
      const res = await api.getDieselLogs(machineId ? { machine_id: machineId } : undefined);
      setDieselLogs(res.diesel_logs.slice(0, 5));
    } catch {
      setDieselLogs([]);
    }
  }, []);

  useEffect(() => {
    if (selectedBooking) {
      fetchDieselLogs(selectedBooking.machine_id);
    } else {
      setDieselLogs([]);
    }
  }, [selectedBooking, fetchDieselLogs]);

  const handleDieselSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDieselError(null);
    if (!selectedBooking) {
      setDieselError(tr(lang, "Select a booking first.", "पहले एक बुकिंग चुनें।"));
      return;
    }
    const litresNum = Number(dieselLitres);
    const costNum = Number(dieselCost);
    if (!Number.isFinite(litresNum) || litresNum <= 0 || !Number.isFinite(costNum) || costNum <= 0) {
      setDieselError(
        tr(lang, "Enter valid positive litres and cost.", "सही लीटर और लागत दर्ज करें।")
      );
      return;
    }
    setDieselSaving(true);
    try {
      await api.createDieselLog({
        machine_id: selectedBooking.machine_id,
        booking_id: selectedBooking.id,
        log_date: dieselDate,
        litres: litresNum,
        cost: costNum,
        note: dieselNote.trim() || null,
      });
      setDieselLitres("");
      setDieselCost("");
      setDieselNote("");
      notify(
        tr(
          lang,
          `Diesel logged (${litresNum}L, ${formatINR(costNum)}) for ${selectedBooking.machine_name}.`,
          `${selectedBooking.machine_name} के लिए डीजल (${litresNum}L, ${formatINR(costNum)}) दर्ज हो गया।`
        ),
        "success"
      );
      await fetchDieselLogs(selectedBooking.machine_id);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to save diesel log.";
      setDieselError(msg);
      notify(msg, "error");
    } finally {
      setDieselSaving(false);
    }
  };

  const handleSelectBooking = (id: number) => {
    setSelectedBookingId(id);
    setSubmitError(null);
    setFarmerConfirms(false);
    const b = bookings.find((x) => x.id === id);
    if (b) {
      setAcresCovered(String(b.field_acres || ""));
      setOperatorId(
        b.operator_id
          ? String(b.operator_id)
          : operators.find((o) => o.phone && o.phone.trim() !== "")
          ? String(operators.find((o) => o.phone && o.phone.trim() !== "")!.id)
          : ""
      );
    }
  };

  const hoursUsed = useMemo(() => {
    const s = Number(startMeter);
    const e = Number(endMeter);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return 0;
    return Math.round((e - s) * 100) / 100;
  }, [startMeter, endMeter]);

  const previewBill = useMemo(() => {
    if (!selectedBooking) return 0;
    const rate = Number(selectedBooking.machine_rate) || 0;
    if (selectedBooking.machine_unit === "hour") return Math.round(hoursUsed * rate);
    if (selectedBooking.machine_unit === "acre") {
      return Math.round((Number(acresCovered) || 0) * rate);
    }
    return Math.round((Number(daysUsed) || 1) * rate);
  }, [selectedBooking, hoursUsed, acresCovered, daysUsed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedBooking) {
      setSubmitError(
        tr(lang, "Please select a booking to log.", "कृपया लॉग भरने के लिए बुकिंग चुनें।")
      );
      return;
    }

    if (!farmerConfirms) {
      const msg = tr(
        lang,
        "Please tick 'Farmer confirms' before submitting the job log.",
        "लॉग जमा करने से पहले 'किसान पुष्टि करता है' पर टिक करें।"
      );
      setSubmitError(msg);
      notify(msg, "warning");
      return;
    }

    if (!selectedBooking.operator_id && !operatorId) {
      setSubmitError(
        tr(
          lang,
          "Select an operator (required for job log when booking has none).",
          "ऑपरेटर चुनना अनिवार्य है।"
        )
      );
      return;
    }

    const startVal = Number(startMeter);
    const endVal = Number(endMeter);
    if (
      !startMeter.trim() ||
      !endMeter.trim() ||
      !Number.isFinite(startVal) ||
      !Number.isFinite(endVal) ||
      startVal < 0 ||
      endVal <= startVal
    ) {
      const msg = tr(
        lang,
        "Enter valid Start and End Hour Meter readings (End must be greater than Start).",
        "सही प्रारंभिक और अंतिम आवर मीटर रीडिंग दर्ज करें (अंतिम मान प्रारंभिक से बड़ा होना चाहिए)।"
      );
      setSubmitError(msg);
      notify(msg, "warning");
      return;
    }

    const fd = new FormData();
    fd.append("work_date", workDate);
    if (operatorId) fd.append("operator_id", operatorId);
    if (notes.trim()) fd.append("notes", notes.trim());
    // Required for every job with an operator (including acre and day jobs)
    fd.append("start_hour_meter", startMeter);
    fd.append("end_hour_meter", endMeter);
    fd.append("farmer_confirmed", farmerConfirms ? "1" : "0");

    if (selectedBooking.machine_unit === "hour") {
      if (acresCovered.trim()) fd.append("acres_covered", acresCovered);
    } else if (selectedBooking.machine_unit === "acre") {
      fd.append("acres_covered", acresCovered);
    } else {
      fd.append("days", daysUsed || "1");
      if (acresCovered.trim()) fd.append("acres_covered", acresCovered);
    }

    if (photoFile) {
      fd.append("photo", photoFile);
    }

    setSubmitting(true);
    try {
      const res = await api.logJob(selectedBooking.id, fd);
      setResult(res);
      setLoggedMeta({
        farmerId: selectedBooking.farmer_id,
        fieldId: selectedBooking.field_id,
        machineType: selectedBooking.machine_type,
      });
      setPhotoFile(null);
      setNotes("");
      setFarmerConfirms(false);
      notify(
        tr(
          lang,
          `Job logged & Bill #${res.bill.id} created (${formatINR(res.bill.amount)}, 0% GST)!`,
          `कार्य लॉग हो गया व बिल #${res.bill.id} बन गया (${formatINR(res.bill.amount)}, 0% GST)!`
        ),
        "success"
      );
      await fetchData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to submit job log.";
      setSubmitError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={tr(lang, "Operator Job Log & Photo", "ऑपरेटर कार्य लॉग व फोटो")}
      subtitle={tr(
        lang,
        "Record hour meter, acres & photo • Auto-generates unpaid bill (0% GST)",
        "आवर मीटर, रकबा व फोटो दर्ज करें • बिना GST का बिल स्वतः बनता है"
      )}
      actions={
        <button
          type="button"
          onClick={fetchData}
          className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          {tr(lang, "Refresh", "ताज़ा करें")}
        </button>
      }
    >
      {loadError && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Success result card */}
      {result && (
        <div className="mb-5 dharti-card p-5 bg-[#E4F5E9] border-2 border-[#10B981] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#006C49] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display font-bold text-base text-[#0D3727]">
                  {tr(
                    lang,
                    `Job Logged! Bill #${result.bill.id} Created`,
                    `कार्य लॉग हो गया! बिल #${result.bill.id} बन गया`
                  )}
                </h2>
                <p className="text-xs text-[#0D3727]/85 mt-0.5">
                  Booking #{result.job_log.booking_id} • {result.bill.machine_name} •{" "}
                  {result.bill.quantity} {result.bill.unit} × {formatINR(result.bill.rate)} ={" "}
                  <strong>{formatINR(result.bill.amount)}</strong> (0% GST, {result.bill.status})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setResult(null)}
              className="p-1 rounded-lg hover:bg-white/60 text-[#0D3727]"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {result.job_log.photo_path && (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-white border border-[#B7DFC5]">
              <img
                src={formatPhotoUrl(result.job_log.photo_path) || ""}
                alt="Uploaded job meter/field photo"
                className="w-24 h-20 object-cover rounded-lg border border-[#D8E2DB]"
              />
              <div className="text-xs text-[#414844]">
                <div className="font-semibold text-[#101C2C]">
                  {tr(lang, "Uploaded Photo Saved", "अपलोड की गई फोटो सहेजी गई")}
                </div>
                <a
                  href={formatPhotoUrl(result.job_log.photo_path) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#006C49] font-semibold hover:underline"
                >
                  {result.job_log.photo_path}
                </a>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 items-center">
            {authUser?.role === "admin" ? (
              <Link
                href={`/billing?bill=${result.bill.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B2A] text-white text-xs font-semibold"
              >
                <ReceiptIndianRupee className="w-4 h-4 text-[#B7F34A]" />
                {tr(lang, `View Bill #${result.bill.id} & Collect Payment`, `बिल #${result.bill.id} देखें`)}
              </Link>
            ) : (
              <span className="text-xs font-semibold text-[#0D3727]">
                {tr(
                  lang,
                  `Bill #${result.bill.id} (${formatINR(result.bill.amount)}) was sent to the Admin & Farmer.`,
                  `बिल #${result.bill.id} (${formatINR(result.bill.amount)}) एडमिन और किसान को भेज दिया गया है।`
                )}
              </span>
            )}
            {loggedMeta && loggedMeta.machineType.toLowerCase().includes("harvester") && (
              <Link
                href={`/bookings?farmer=${loggedMeta.farmerId}&field=${loggedMeta.fieldId}&machine_type=straw_reaper`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-dharti-lime text-xs font-bold"
              >
                <CalendarCheck className="w-4 h-4" />
                {tr(lang, "Book straw reaper", "स्ट्रॉ रीपर बुक करें")}
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 dharti-card p-5 sm:p-6 space-y-5"
        >
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#414844]">
              <Loader2 className="w-4 h-4 animate-spin text-[#006C49]" />
              {tr(lang, "Loading bookings...", "बुकिंग लोड हो रही हैं...")}
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#101C2C]">
                {tr(
                  lang,
                  "No pending or active bookings left to log.",
                  "लॉग करने के लिए कोई लंबित या सक्रिय बुकिंग नहीं है।"
                )}
              </p>
              <Link
                href="/bookings"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-dharti-primary text-xs font-semibold"
              >
                <CalendarCheck className="w-4 h-4 text-[#B7F34A]" />
                {tr(lang, "Create a Booking First", "पहले बुकिंग बनाएं")}
              </Link>
            </div>
          ) : (
            <>
              {/* Select Booking */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#414844]">
                  {tr(lang, "Select Open Booking *", "सक्रिय बुकिंग चुनें *")}
                </label>
                <select
                  value={selectedBookingId ?? ""}
                  onChange={(e) => handleSelectBooking(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl border border-[#C1C8C2] bg-white text-sm font-medium"
                >
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      #{b.id} — {b.farmer_name} ({b.farmer_village}) • {b.machine_name} (
                      {formatBookingStatusLabel(b.status, lang)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedBooking && (
                <>
                  <div className="p-4 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <StatusBadge tone="emerald">
                        #{selectedBooking.id} •{" "}
                        {formatBookingStatusLabel(selectedBooking.status, lang)}
                      </StatusBadge>
                      <h2 className="font-display font-bold text-xl text-[#101C2C] mt-2">
                        {selectedBooking.farmer_name}
                      </h2>
                      <p className="text-xs text-[#414844]">
                        {selectedBooking.farmer_village} • {selectedBooking.field_acres}{" "}
                        {tr(lang, "Ac", "एकड़")} ({selectedBooking.field_crop}) •{" "}
                        {formatDateTimeShort(selectedBooking.start_time)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-xs font-semibold text-[#123B2A]">
                        {selectedBooking.machine_name}
                      </div>
                      <div className="text-xs text-[#006C49] font-bold tabular-nums">
                        {formatINR(selectedBooking.machine_rate)} / {selectedBooking.machine_unit}
                      </div>
                    </div>
                  </div>

                  {/* Work Date & Operator */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "Work Date", "कार्य तिथि")}
                      </label>
                      <input
                        type="date"
                        value={workDate}
                        onChange={(e) => setWorkDate(e.target.value)}
                        className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {selectedBooking.operator_id || authUser?.role === "operator"
                          ? tr(lang, "Operator", "ऑपरेटर")
                          : tr(lang, "Operator * (required for log)", "ऑपरेटर * (लॉग के लिए अनिवार्य)")}
                      </label>
                      {authUser?.role === "operator" ? (
                        <div className="w-full h-10 mt-1 px-3 rounded-xl border border-[#B7DFC5] bg-[#E4F5E9] text-sm font-semibold text-[#0D3727] flex items-center">
                          {authUser.name}
                          {authUser.operator_id ? ` (Operator #${authUser.operator_id})` : ""}
                        </div>
                      ) : (
                        <select
                          value={operatorId}
                          onChange={(e) => setOperatorId(e.target.value)}
                          className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                        >
                          <option value="">
                            {tr(lang, "Select operator...", "ऑपरेटर चुनें...")}
                          </option>
                          {operators
                            .filter((op) => op.phone && op.phone.trim() !== "")
                            .map((op) => (
                            <option key={op.id} value={String(op.id)}>
                              #{op.id} {op.name} ({op.phone})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Meters / Acres / Days */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5]">
                      <label className="text-[11px] font-semibold text-[#414844]">
                        {tr(lang, "Start Hour Meter *", "प्रारंभिक आवर मीटर *")}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={startMeter}
                        onChange={(e) => setStartMeter(e.target.value)}
                        required
                        className="w-full bg-transparent font-display font-bold text-xl text-[#101C2C] tabular-nums focus:outline-none mt-0.5"
                      />
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5]">
                      <label className="text-[11px] font-semibold text-[#414844]">
                        {tr(lang, "End Hour Meter *", "अंतिम आवर मीटर *")}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={endMeter}
                        onChange={(e) => setEndMeter(e.target.value)}
                        required
                        className="w-full bg-transparent font-display font-bold text-xl text-[#123B2A] tabular-nums focus:outline-none mt-0.5"
                      />
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5]">
                      <label className="text-[11px] font-semibold text-[#414844]">
                        {tr(lang, "Acres Covered", "पूरा हुआ रकबा (एकड़)")}
                        {selectedBooking.machine_unit === "acre" ? " *" : ""}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={acresCovered}
                        onChange={(e) => setAcresCovered(e.target.value)}
                        required={selectedBooking.machine_unit === "acre"}
                        className="w-full bg-transparent font-display font-bold text-xl text-[#101C2C] tabular-nums focus:outline-none mt-0.5"
                      />
                    </div>
                    {selectedBooking.machine_unit === "day" && (
                      <div className="p-3.5 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5]">
                        <label className="text-[11px] font-semibold text-[#414844]">
                          {tr(lang, "Days Used *", "उपयोग के दिन *")}
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="1"
                          value={daysUsed}
                          onChange={(e) => setDaysUsed(e.target.value)}
                          required
                          className="w-full bg-transparent font-display font-bold text-xl text-[#101C2C] tabular-nums focus:outline-none mt-0.5"
                        />
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="text-xs font-semibold text-[#414844]">
                      {tr(lang, "Notes (optional)", "टिप्पणी (वैकल्पिक)")}
                    </label>
                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={tr(
                        lang,
                        "e.g. Completed smoothly, black soil patch",
                        "जैसे काम सुचारु रूप से पूर्ण"
                      )}
                      className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                    />
                  </div>

                  {/* Real Photo Upload */}
                  <div className="p-4 rounded-xl bg-[#F5F8F2] border border-dashed border-[#8FA797] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#101C2C] flex items-center gap-1.5">
                          <Camera className="w-4 h-4 text-[#006C49]" />
                          {tr(
                            lang,
                            "Upload Meter / Field Photo (jpg, png, webp)",
                            "मीटर / खेत की फोटो अपलोड करें (jpg, png, webp)"
                          )}
                        </div>
                        <p className="text-[11px] text-[#414844]">
                          {tr(
                            lang,
                            "Optional • Saved safely on server in uploads/.",
                            "वैकल्पिक • सर्वर पर uploads/ में सहेजी जाएगी।"
                          )}
                        </p>
                      </div>
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#123B2A] text-xs font-semibold text-[#123B2A] hover:bg-[#E4F5E9]">
                        <Camera className="w-4 h-4" />
                        {photoFile
                          ? tr(lang, "Change Photo", "फोटो बदलें")
                          : tr(lang, "Choose / Take Photo", "फोटो चुनें / खींचें")}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          capture="environment"
                          className="hidden"
                          onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>

                    {photoFile && (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-[#D8E2DB]">
                        {photoPreview && (
                          <img
                            src={photoPreview}
                            alt="Selected photo preview"
                            className="w-16 h-16 rounded-lg object-cover border border-[#E4EBE5]"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-[#101C2C] truncate">
                            {photoFile.name}
                          </div>
                          <div className="text-[11px] text-[#717973]">
                            {(photoFile.size / 1024).toFixed(1)} KB
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPhotoFile(null)}
                          className="p-1.5 rounded-lg hover:bg-[#FFDAD6] text-[#93000A]"
                          aria-label="Remove photo"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mandatory Farmer Confirms checkbox */}
                  <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border-2 border-[#C1C8C2] hover:border-[#10B981] cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={farmerConfirms}
                      onChange={(e) => {
                        setFarmerConfirms(e.target.checked);
                        setSubmitError(null);
                      }}
                      className="w-4 h-4 mt-0.5 accent-[#123B2A] shrink-0"
                    />
                    <PenTool className="w-4 h-4 mt-0.5 text-[#006C49] shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-[#101C2C]">
                      {tr(
                        lang,
                        "Farmer confirms meter readings, area covered, and finished work",
                        "किसान रीडिंग, पूरा हुआ रकबा और काम पूर्ण होने की पुष्टि करता है"
                      )}
                    </span>
                  </label>

                  {submitError && (
                    <div className="p-3.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto h-11 px-6 rounded-xl btn-dharti-primary text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#B7F34A]" />
                    )}
                    {tr(lang, "Submit Job Log & Generate Bill", "कार्य लॉग जमा करें व बिल बनाएं")}
                  </button>
                </>
              )}
            </>
          )}
        </form>

        {/* Live Bill Preview Card */}
        <div className="lg:col-span-4 space-y-4">
          <div className="dharti-card p-5 bg-[#E4F5E9] border-[#B7DFC5] space-y-2">
            <div className="text-xs font-bold text-[#0D3727]">
              {tr(lang, "Auto Bill Preview (0% GST)", "स्वचालित बिल अनुमान (0% GST)")}
            </div>
            <div className="font-display font-bold text-3xl text-[#123B2A] tabular-nums">
              {formatINR(previewBill)}
            </div>
            {selectedBooking && (
              <div className="text-xs text-[#0D3727] tabular-nums">
                {selectedBooking.machine_unit === "hour"
                  ? `${hoursUsed} hrs × ${formatINR(selectedBooking.machine_rate)}/hr`
                  : selectedBooking.machine_unit === "acre"
                  ? `${acresCovered || 0} acres × ${formatINR(selectedBooking.machine_rate)}/acre`
                  : `${daysUsed || 1} day(s) × ${formatINR(selectedBooking.machine_rate)}/day`}
              </div>
            )}
            <div className="text-[11px] text-[#0D3727]/80 pt-1">
              {tr(
                lang,
                "Exact amount is calculated by the Flask backend with no GST.",
                "अंतिम राशि बिना GST के Flask सर्वर द्वारा गणना की जाती है।"
              )}
            </div>
          </div>

          <div className="dharti-card p-5 space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-[#101C2C]">
              <Fuel className="w-4 h-4 text-[#006C49]" />
              <span>{tr(lang, "Log Diesel Fill", "डीजल भरवाई दर्ज करें")}</span>
            </div>
            {selectedBooking ? (
              <form onSubmit={handleDieselSubmit} className="space-y-2.5 text-xs">
                <div className="p-2 rounded-lg bg-[#F5F8F2] border border-[#E4EBE5] text-[#414844]">
                  {selectedBooking.machine_name} • Booking #{selectedBooking.id}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-semibold text-[#101C2C]">
                      {tr(lang, "Litres", "लीटर")}
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={dieselLitres}
                      onChange={(e) => setDieselLitres(e.target.value)}
                      placeholder="10"
                      required
                      className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#101C2C]">
                      {tr(lang, "Cost (Rs)", "लागत (₹)")}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      value={dieselCost}
                      onChange={(e) => setDieselCost(e.target.value)}
                      placeholder="950"
                      required
                      className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#101C2C]">
                    {tr(lang, "Date", "तारीख")}
                  </span>
                  <input
                    type="date"
                    value={dieselDate}
                    onChange={(e) => setDieselDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#101C2C]">
                    {tr(lang, "Note (optional)", "टिप्पणी (वैकल्पिक)")}
                  </span>
                  <input
                    type="text"
                    value={dieselNote}
                    onChange={(e) => setDieselNote(e.target.value)}
                    placeholder={tr(lang, "Morning refill", "सुबह की रिफिल")}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                  />
                </label>
                {dieselError && (
                  <div className="p-2 rounded-lg bg-[#FFDAD6] text-[#93000A] font-semibold">
                    {dieselError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={dieselSaving}
                  className="w-full h-9 rounded-lg btn-dharti-primary font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {dieselSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Fuel className="w-3.5 h-3.5 text-[#B7F34A]" />
                  )}
                  {tr(lang, "Save Diesel Log", "डीजल लॉग सहेजें")}
                </button>
                {dieselLogs.length > 0 && (
                  <div className="pt-2 border-t border-[#E4EBE5] space-y-1">
                    <div className="font-semibold text-[#414844]">
                      {tr(lang, "Recent fills for this machine", "इस मशीन की हाल की रिफिल")}
                    </div>
                    {dieselLogs.map((d) => (
                      <div key={d.id} className="flex justify-between text-[11px] text-[#414844]">
                        <span>
                          {d.log_date} • {d.litres}L{d.booking_id ? ` (#${d.booking_id})` : ""}
                        </span>
                        <span className="font-semibold tabular-nums">{formatINR(d.cost)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            ) : (
              <p className="text-xs text-[#414844]">
                {tr(lang, "Select an open booking to log diesel.", "डीजल दर्ज करने के लिए बुकिंग चुनें।")}
              </p>
            )}
          </div>

          <div className="dharti-card p-5 space-y-2 text-xs text-[#414844]">
            <div className="font-display font-bold text-sm text-[#101C2C]">
              {tr(lang, "Open Bookings Queue", "खुली बुकिंग कतार")} ({bookings.length})
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {bookings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectBooking(b.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                    b.id === selectedBookingId
                      ? "bg-[#E4F5E9] border-[#123B2A]"
                      : "bg-[#F5F8F2] border-[#E4EBE5] hover:border-[#B7DFC5]"
                  }`}
                >
                  <div className="font-semibold text-[#101C2C]">
                    #{b.id} {b.farmer_name}
                  </div>
                  <div className="text-[11px] text-[#414844]">
                    {b.machine_name} • {b.farmer_village}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Completed Jobs History (scoped to operator by backend) */}
      <div className="dharti-card p-5 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            {tr(lang, "Completed Jobs History", "पूर्ण कार्यों का इतिहास")} ({completedBookings.length})
          </h2>
        </div>
        {completedBookings.length === 0 ? (
          <p className="text-xs text-[#414844]">
            {tr(lang, "No completed jobs yet.", "अभी कोई पूर्ण कार्य नहीं है।")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4EBE5] text-left text-[#414844]">
                  <th className="py-2 px-3">{tr(lang, "Booking", "बुकिंग")}</th>
                  <th className="py-2 px-3">{tr(lang, "Farmer", "किसान")}</th>
                  <th className="py-2 px-3">{tr(lang, "Field", "खेत")}</th>
                  <th className="py-2 px-3">{tr(lang, "Machine", "मशीन")}</th>
                  <th className="py-2 px-3">{tr(lang, "Time", "समय")}</th>
                  <th className="py-2 px-3">{tr(lang, "Status", "स्थिति")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF]">
                {completedBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F9FBF9]">
                    <td className="py-2.5 px-3 font-semibold text-[#101C2C]">#{b.id}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-[#101C2C]">{b.farmer_name}</div>
                      <div className="text-[10px] text-[#717973]">{b.farmer_village}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      {b.field_acres} ac • {b.field_crop}
                    </td>
                    <td className="py-2.5 px-3">
                      <div>{b.machine_name}</div>
                      <div className="text-[10px] text-[#717973]">
                        {formatINR(b.machine_rate)}/{b.machine_unit}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {formatDateTimeShort(b.start_time)}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge tone="emerald">
                        {formatBookingStatusLabel(b.status, lang)}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function OperatorFieldLogPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[#414844]">
          Loading operator job log...
        </div>
      }
    >
      <OperatorJobLogContent />
    </Suspense>
  );
}
