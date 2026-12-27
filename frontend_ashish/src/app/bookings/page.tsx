"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Send,
  AlertTriangle,
  AlertCircle,
  Copy,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ClipboardCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { VoiceBookingPanel, VoicePrefillPayload } from "@/components/VoiceBookingPanel";
import { buildHindiConfirmationMessage, formatINR, tr } from "@/lib/i18n";
import {
  api,
  ApiBooking,
  ApiBookingStatus,
  ApiConflictingBooking,
  ApiError,
  ApiFarmer,
  ApiMachine,
  ApiOperator,
  formatBookingStatusLabel,
  formatDateTimeShort,
  formatMachineStatusLabel,
  formatMachineTypeLabel,
} from "@/lib/api";

const STEP_LABELS: Array<[string, string]> = [
  ["Farmer", "किसान"],
  ["Field", "खेत"],
  ["Machine", "मशीन"],
  ["Operator", "ऑपरेटर"],
  ["Schedule", "समय"],
  ["Confirm", "पुष्टि"],
];

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function BookingsContent() {
  const searchParams = useSearchParams();
  const farmerParam = searchParams.get("farmer");
  const fieldParam = searchParams.get("field");
  const machineTypeParam = searchParams.get("machine_type");
  const { state, authUser, notify } = useDharti();
  const isFarmer = authUser?.role === "farmer";
  const lang = state.language;

  const [farmers, setFarmers] = useState<ApiFarmer[]>([]);
  const [machines, setMachines] = useState<ApiMachine[]>([]);
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Booking wizard state
  const [step, setStep] = useState(0);
  const visibleSteps = useMemo(() => (isFarmer ? [1, 2, 4, 5] : [0, 1, 2, 3, 4, 5]), [isFarmer]);
  const [showAddField, setShowAddField] = useState(false);
  const [newFieldAcres, setNewFieldAcres] = useState("");
  const [newFieldCrop, setNewFieldCrop] = useState("Wheat");
  const [newFieldNote, setNewFieldNote] = useState("");
  const [addingField, setAddingField] = useState(false);

  useEffect(() => {
    if (isFarmer && (step === 0 || step === 3)) {
      setStep(1);
    }
  }, [isFarmer, step]);
  const [farmerId, setFarmerId] = useState<number | null>(null);
  const [fieldId, setFieldId] = useState<number | null>(null);
  const [machineId, setMachineId] = useState<number | null>(null);
  const [operatorId, setOperatorId] = useState<string>(""); // "" means None (allowed only for day-rate)
  const [date, setDate] = useState(getTomorrowIso);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");
  const [travelMinutes, setTravelMinutes] = useState("30");
  const [bookingStatus, setBookingStatus] = useState<"confirmed" | "pending">("confirmed");

  // Submission / feedback state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{
    message: string;
    status: number;
    conflictType?: string;
    conflictingBooking?: ApiConflictingBooking;
  } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    bookingId: number;
    hindiMessage: string;
    summary: string;
  } | null>(null);

  // Booking list filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [dateFilter, setDateFilter] = useState<string>("");

  // Voice/typed pre-fill banner (never auto-saves)
  const [voiceNote, setVoiceNote] = useState<{
    applied: string[];
    warnings: string[];
    rawText: string;
  } | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [farmersRes, machinesRes, operatorsRes, bookingsRes] = await Promise.all([
        api.getFarmers(),
        api.getMachines(),
        isFarmer ? Promise.resolve({ operators: [] }) : api.getOperators(),
        api.getBookings(),
      ]);
      setFarmers(farmersRes.farmers);
      setMachines(machinesRes.machines);
      setOperators(operatorsRes.operators);
      setBookings(bookingsRes.bookings);

      const paramId = farmerParam ? Number(farmerParam) : NaN;
      const defaultFarmer =
        farmersRes.farmers.find((f) => f.id === paramId) || farmersRes.farmers[0] || null;
      setFarmerId((prev) => {
        if (prev && farmersRes.farmers.some((f) => f.id === prev)) return prev;
        return defaultFarmer?.id ?? null;
      });
      const paramFieldId = fieldParam ? Number(fieldParam) : NaN;
      setFieldId((prev) => {
        const chosen =
          farmersRes.farmers.find((f) => f.id === farmerId) || defaultFarmer;
        if (
          Number.isFinite(paramFieldId) &&
          chosen?.fields.some((fl) => fl.id === paramFieldId)
        ) {
          return paramFieldId;
        }
        if (prev && chosen?.fields.some((fl) => fl.id === prev)) return prev;
        return chosen?.fields[0]?.id ?? null;
      });
      setMachineId((prev) => {
        if (machineTypeParam) {
          const wanted = machineTypeParam.toLowerCase();
          const matchingIdle = machinesRes.machines.find(
            (m) => m.type.toLowerCase() === wanted && m.status === "idle"
          );
          const matchingAny = machinesRes.machines.find(
            (m) => m.type.toLowerCase() === wanted
          );
          if (matchingIdle) return matchingIdle.id;
          if (matchingAny) return matchingAny.id;
        }
        if (prev && machinesRes.machines.some((m) => m.id === prev)) return prev;
        const firstIdle =
          machinesRes.machines.find((m) => m.status === "idle") ||
          machinesRes.machines[0];
        return firstIdle?.id ?? null;
      });
      setOperatorId((prev) => {
        if (prev && operatorsRes.operators.some((o) => String(o.id) === prev && o.phone && o.phone.trim() !== "")) return prev;
        const firstActive = operatorsRes.operators.find((o) => o.active === 1 && o.phone && o.phone.trim() !== "");
        return firstActive ? String(firstActive.id) : "";
      });
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Failed to load booking data.");
    } finally {
      setLoading(false);
    }
  }, [farmerParam, farmerId]);

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedFarmer = useMemo(
    () => farmers.find((f) => f.id === farmerId) || null,
    [farmers, farmerId]
  );

  const selectedField = useMemo(
    () => selectedFarmer?.fields.find((fl) => fl.id === fieldId) || selectedFarmer?.fields[0] || null,
    [selectedFarmer, fieldId]
  );

  const selectedMachine = useMemo(
    () => machines.find((m) => m.id === machineId) || null,
    [machines, machineId]
  );

  const selectedOperator = useMemo(
    () => operators.find((o) => String(o.id) === operatorId) || null,
    [operators, operatorId]
  );

  const isDayRate = selectedMachine?.unit === "day";

  const estHours = useMemo(() => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const diff = ((eh || 0) * 60 + (em || 0) - ((sh || 0) * 60 + (sm || 0))) / 60;
    return diff > 0 ? Math.round(diff * 100) / 100 : 0;
  }, [startTime, endTime]);

  const estimatedAmount = useMemo(() => {
    if (!selectedMachine) return 0;
    if (selectedMachine.unit === "hour") return Math.round(estHours * selectedMachine.rate);
    if (selectedMachine.unit === "acre") {
      return Math.round((selectedField?.acres || 0) * selectedMachine.rate);
    }
    return Math.round(selectedMachine.rate);
  }, [selectedMachine, estHours, selectedField]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (dateFilter && !b.start_time.startsWith(dateFilter)) return false;
      return true;
    });
  }, [bookings, statusFilter, dateFilter]);

  const handleVoiceApply = useCallback(
    ({ parsed, confirmedAcres }: VoicePrefillPayload) => {
      const applied: string[] = [];
      const warnings: string[] = [];

      if (parsed.machineType) {
        const candidates = machines.filter(
          (m) => m.type.toLowerCase() === parsed.machineType
        );
        // For small_tool bookings, prefer a machine whose name matches sprayer / water pump / brush cutter.
        const rawLower = parsed.rawText.toLowerCase();
        const namedCandidates =
          parsed.machineType === "small_tool"
            ? candidates.filter((m) => {
                const nameLower = m.name.toLowerCase();
                if (/sprayer|स्प्रेयर|स्प्रे/.test(rawLower)) return nameLower.includes("sprayer");
                if (/water\s*pump|pump|पंप|पम्प/.test(rawLower)) return nameLower.includes("pump");
                if (/brush\s*cutter|ब्रश\s*कटर/.test(rawLower)) return nameLower.includes("brush cutter");
                return false;
              })
            : [];
        const pool = namedCandidates.length > 0 ? namedCandidates : candidates;
        const match =
          pool.find((m) => m.status === "idle") || pool[0] || null;

        if (match) {
          setMachineId(match.id);
          if (match.unit === "day") {
            setOperatorId("");
          } else if (!operatorId) {
            const firstActive = operators.find((o) => o.active === 1);
            if (firstActive) setOperatorId(String(firstActive.id));
          }
          applied.push(
            `${tr(lang, "Machine", "मशीन")}: ${match.name}`
          );
          if (match.status !== "idle") {
            warnings.push(
              tr(
                lang,
                `No idle ${formatMachineTypeLabel(parsed.machineType, lang)} available — selected ${match.name} (${match.status}).`,
                `कोई खाली ${formatMachineTypeLabel(parsed.machineType, lang)} नहीं मिला — ${match.name} (${match.status}) चुना गया।`
              )
            );
          }
        } else {
          warnings.push(
            tr(
              lang,
              `No machine of type "${parsed.machineType}" found in fleet.`,
              `"${parsed.machineType}" प्रकार की कोई मशीन नहीं मिली।`
            )
          );
        }
      }

      if (parsed.date) {
        setDate(parsed.date);
        applied.push(`${tr(lang, "Date", "तिथि")}: ${parsed.date}`);
      }

      if (parsed.area !== null && parsed.unit) {
        applied.push(`${tr(lang, "Requested", "मात्रा")}: ${parsed.area} ${parsed.unit}`);
      } else if (parsed.unit) {
        applied.push(`${tr(lang, "Unit", "इकाई")}: ${parsed.unit}`);
      }

      const targetAcres =
        parsed.unit === "acre"
          ? parsed.area
          : parsed.unit === "bigha"
          ? confirmedAcres
          : null;

      if (parsed.needsBighaConfirmation && confirmedAcres === null) {
        warnings.push(
          tr(
            lang,
            `Bigha (${parsed.area ?? "?"}) was not converted to acres. Please ask staff and verify the saved field before confirming.`,
            `बीघा (${parsed.area ?? "?"}) को एकड़ में नहीं बदला गया। कृपया पुष्टि से पहले स्टाफ़ से पूछकर सही खेत जांचें।`
          )
        );
      }

      if (targetAcres !== null && selectedFarmer) {
        const matchedField = selectedFarmer.fields.find(
          (fl) => Math.abs(Number(fl.acres) - targetAcres) < 0.01
        );
        if (matchedField) {
          setFieldId(matchedField.id);
          applied.push(
            `${tr(lang, "Field", "खेत")}: ${matchedField.acres} ac (${matchedField.crop})`
          );
        } else {
          // Smart pre-fill: jump to Field step and open "+ Add New Field" pre-filled (never auto-saves)
          setNewFieldAcres(String(targetAcres));
          if (parsed.crop) setNewFieldCrop(parsed.crop);
          setShowAddField(true);
          setStep(1);
          warnings.push(
            tr(
              lang,
              `No saved ${targetAcres} ac field found — opened "+ Add New Field" pre-filled with ${targetAcres} ac. Click Save Field to save it.`,
              `${targetAcres} एकड़ का कोई खेत नहीं मिला — "${targetAcres} एकड़" भरकर नया खेत फ़ॉर्म खोल दिया गया है। सहेजने के लिए "खेत सहेजें" दबाएं।`
            )
          );
        }
      }

      if (parsed.time) {
        setStartTime(parsed.time);
        const [hh, mm] = parsed.time.split(":").map(Number);
        const durationHrs = parsed.unit === "hour" && parsed.area ? Math.max(1, Math.round(parsed.area)) : 3;
        const endHour = Math.min(23, (hh || 0) + durationHrs);
        setEndTime(`${String(endHour).padStart(2, "0")}:${String(mm || 0).padStart(2, "0")}`);
        applied.push(`${tr(lang, "Time", "समय")}: ${parsed.time}`);
      }

      if (parsed.unit === "hour" && parsed.area !== null) {
        warnings.push(
          tr(
            lang,
            `Input mentions ${parsed.area} hour(s) — please check start/end times in Step 5.`,
            `इनपुट में ${parsed.area} घंटा है — कृपया चरण 5 में समय जांचें।`
          )
        );
      }

      setSubmitError(null);
      setConfirmation(null);
      setVoiceNote({ applied, warnings, rawText: parsed.rawText });
      notify(
        tr(
          lang,
          "Form pre-filled. Please review all fields and confirm manually.",
          "फ़ॉर्म भर गया है। कृपया सभी जानकारी जांचकर पुष्टि करें।"
        ),
        "info"
      );
    },
    [machines, operators, operatorId, lang, selectedFarmer, selectedField, notify]
  );

  const handleConfirmBooking = async () => {
    setSubmitError(null);
    setConfirmation(null);

    if (!selectedFarmer || !selectedField || !selectedMachine) {
      setSubmitError({
        message: tr(
          lang,
          "Please select a farmer, field, and machine first.",
          "कृपया पहले किसान, खेत और मशीन चुनें।"
        ),
        status: 400,
      });
      return;
    }

    if (!isFarmer && !isDayRate && !operatorId) {
      setSubmitError({
        message: tr(
          lang,
          "Operator is required unless the machine is billed per day.",
          "प्रतिदिन दर वाले छोटे उपकरण के अलावा ऑपरेटर चुनना अनिवार्य है।"
        ),
        status: 400,
      });
      return;
    }

    const startIso = `${date} ${startTime}:00`;
    const endIso = `${date} ${endTime}:00`;
    const travelNum = travelMinutes.trim() === "" ? 30 : Number(travelMinutes);

    setSubmitting(true);
    try {
      const res = await api.createBooking({
        farmer_id: selectedFarmer.id,
        field_id: selectedField.id,
        machine_id: selectedMachine.id,
        operator_id: isFarmer ? null : operatorId ? Number(operatorId) : null,
        start_time: startIso,
        end_time: endIso,
        travel_minutes: travelNum,
        status: bookingStatus,
      });

      const hindiMsg = buildHindiConfirmationMessage({
        bookingId: `BK-${res.booking.id}`,
        queueToken: res.booking.id,
        farmerName: selectedFarmer.name,
        village: selectedFarmer.village,
        machine: selectedMachine.name,
        areaAcres: selectedField.acres,
        date,
        time: `${startTime}–${endTime}`,
        amount: estimatedAmount,
      });

      setConfirmation({
        bookingId: res.booking.id,
        hindiMessage: hindiMsg,
        summary: `${selectedFarmer.name} • ${selectedMachine.name} • ${date} ${startTime}–${endTime}`,
      });

      notify(
        tr(
          lang,
          `Booking #${res.booking.id} confirmed! (${res.travel_minutes} min travel buffer applied)`,
          `बुकिंग #${res.booking.id} पक्की हो गई! (${res.travel_minutes} मिनट यात्रा बफ़र)`
        ),
        "success"
      );

      // Refresh live booking list
      const updatedBookings = await api.getBookings();
      setBookings(updatedBookings.bookings);
    } catch (err) {
      if (err instanceof ApiError) {
        const conflictType =
          typeof err.data.conflict_type === "string" ? err.data.conflict_type : undefined;
        const conflictingBooking =
          err.data.conflicting_booking && typeof err.data.conflicting_booking === "object"
            ? (err.data.conflicting_booking as ApiConflictingBooking)
            : undefined;

        setSubmitError({
          message: err.message,
          status: err.status,
          conflictType,
          conflictingBooking,
        });
        notify(
          err.status === 409 ? `Conflict (409): ${err.message}` : err.message,
          "error"
        );
      } else {
        setSubmitError({ message: "Failed to create booking.", status: 0 });
        notify("Failed to create booking.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const statusTone = (s: ApiBookingStatus) => {
    if (s === "in_progress") return "emerald";
    if (s === "confirmed") return "sky";
    if (s === "completed") return "neutral";
    if (s === "cancelled") return "danger";
    return "amber";
  };

  return (
    <AppShell
      title={tr(lang, "Book Machine & Booking List", "मशीन बुकिंग व सूची")}
      subtitle={tr(
        lang,
        "Live conflict check (409) with travel buffer • Hindi confirmation on screen",
        "यात्रा बफ़र के साथ लाइव टकराव जांच (409) • स्क्रीन पर हिंदी पुष्टि संदेश"
      )}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAll}
            className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {tr(lang, "Refresh", "ताज़ा करें")}
          </button>
          <StatusBadge tone="emerald">
            {tr(lang, `${bookings.length} Bookings`, `${bookings.length} बुकिंग`)}
          </StatusBadge>
        </div>
      }
    >
      {loadError && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Prominent Hindi confirmation panel after booking */}
      {confirmation && (
        <div className="mb-5 dharti-card p-5 bg-[#E4F5E9] border-2 border-[#10B981] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#006C49] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display font-bold text-base text-[#0D3727]">
                  {tr(
                    lang,
                    `Booking #${confirmation.bookingId} Confirmed!`,
                    `बुकिंग #${confirmation.bookingId} पक्की हो गई!`
                  )}
                </h2>
                <p className="text-xs text-[#0D3727]/80 mt-0.5">{confirmation.summary}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="p-1 rounded-lg hover:bg-white/60 text-[#0D3727]"
              aria-label="Dismiss confirmation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 rounded-xl bg-white border border-[#B7DFC5] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0D3727]">
                हिंदी पुष्टि संदेश (Hindi Confirmation Message)
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(confirmation.hindiMessage);
                  notify(tr(lang, "Hindi confirmation copied!", "हिंदी संदेश कॉपी हो गया!"));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E4F5E9] text-xs font-semibold text-[#123B2A] hover:bg-[#C0EDD4]"
              >
                <Copy className="w-3.5 h-3.5" /> {tr(lang, "Copy", "कॉपी")}
              </button>
            </div>
            <p className="font-hindi text-sm sm:text-base text-[#101C2C] leading-relaxed">
              {confirmation.hindiMessage}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/operator?booking=${confirmation.bookingId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B2A] text-white text-xs font-semibold"
            >
              <ClipboardCheck className="w-4 h-4 text-[#B7F34A]" />
              {tr(lang, "Open in Operator Job Log", "ऑपरेटर कार्य लॉग में खोलें")}
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setSubmitError(null);
                setStep(0);
              }}
              className="px-4 py-2 rounded-xl bg-white border border-[#B7DFC5] text-[#0D3727] text-xs font-semibold"
            >
              {tr(lang, "Create Another Booking", "नई बुकिंग करें")}
            </button>
          </div>
        </div>
      )}

      {/* Hindi Voice / Typed Input (pre-fills only, never auto-saves) */}
      <VoiceBookingPanel lang={lang} onApply={handleVoiceApply} />

      {voiceNote && (
        <div className="mb-5 p-3.5 rounded-xl bg-[#F5FBF7] border border-[#10B981]/50 text-xs space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="font-semibold text-[#0D3727]">
              {tr(
                lang,
                "Pre-filled from voice/text — review before confirming (not saved yet):",
                "वॉइस/टेक्स्ट से भरा गया — सहेजने से पहले जांचें (अभी सहेजा नहीं गया):"
              )}
            </div>
            <button
              type="button"
              onClick={() => setVoiceNote(null)}
              className="text-[#0D3727] hover:bg-white/70 rounded p-0.5"
              aria-label="Dismiss pre-fill notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {voiceNote.applied.length > 0 && (
            <div className="text-[#101C2C]">{voiceNote.applied.join(" • ")}</div>
          )}
          {voiceNote.warnings.map((w, i) => (
            <div
              key={i}
              className="text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B]/30 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Step Indicator */}
      <div className="dharti-card p-3 sm:p-4 mb-5 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[480px] gap-2">
          {visibleSteps.map((stepIdx, pos) => {
            const [en, hi] = STEP_LABELS[stepIdx];
            const active = stepIdx === step;
            const currentPos = visibleSteps.indexOf(step);
            const done = currentPos > pos;
            return (
              <button
                key={en}
                type="button"
                onClick={() => {
                  setStep(stepIdx);
                  setSubmitError(null);
                }}
                className={`flex-1 flex flex-col items-center gap-1.5 py-2 px-2 rounded-xl transition-colors ${
                  active ? "bg-[#E4F5E9]" : "hover:bg-[#F5F8F2]"
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                    active
                      ? "bg-[#123B2A] text-white"
                      : done
                      ? "bg-[#10B981] text-white"
                      : "bg-[#E4EBE5] text-[#414844]"
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : pos + 1}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    active ? "text-[#123B2A]" : "text-[#414844]"
                  }`}
                >
                  {lang === "hi" ? hi : en}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wizard + Summary */}
      <div className="grid lg:grid-cols-12 gap-5 items-start mb-6">
        <div className="lg:col-span-8 dharti-card p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#414844]">
              <Loader2 className="w-4 h-4 animate-spin text-[#006C49]" />
              {tr(lang, "Loading farmers, machines & operators...", "डेटा लोड हो रहा है...")}
            </div>
          ) : (
            <>
              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[#101C2C]">
                      {tr(lang, "Step 1: Select Farmer", "चरण 1: किसान चुनें")}
                    </h2>
                    <p className="text-xs text-[#414844]">
                      {tr(
                        lang,
                        "Select a registered farmer. Missing someone? ",
                        "पंजीकृत किसान चुनें। नया किसान जोड़ना है? "
                      )}
                      <Link href="/farmers" className="text-[#006C49] font-semibold hover:underline">
                        {tr(lang, "Add Farmer", "किसान जोड़ें")}
                      </Link>
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
                    {farmers.map((f) => {
                      const selected = f.id === farmerId;
                      const acres = f.fields.reduce((s, x) => s + Number(x.acres || 0), 0);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setFarmerId(f.id);
                            setFieldId(f.fields[0]?.id ?? null);
                            setSubmitError(null);
                          }}
                          className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                            selected
                              ? "border-[#123B2A] bg-[#F5FBF7]"
                              : "border-[#E4EBE5] hover:border-[#B7DFC5] bg-white"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-sm text-[#101C2C]">
                              {f.name}
                            </div>
                            {selected && <Check className="w-4 h-4 text-[#123B2A] shrink-0" />}
                          </div>
                          <div className="text-xs text-[#414844] mt-0.5">
                            {f.village} • {f.phone}
                          </div>
                          <div className="mt-2">
                            <StatusBadge tone="neutral">
                              {acres.toFixed(2)} {tr(lang, "Ac", "एकड़")} • {f.fields.length}{" "}
                              {tr(lang, "field(s)", "खेत")}
                            </StatusBadge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display font-bold text-lg text-[#101C2C]">
                      {isFarmer
                        ? tr(lang, "Select Field / Land", "खेत / ज़मीन चुनें")
                        : tr(lang, "Step 2: Select Saved Field", "चरण 2: सहेजा खेत चुनें")}
                    </h2>
                    {selectedFarmer && (
                      <button
                        type="button"
                        onClick={() => setShowAddField((v) => !v)}
                        className="px-3 py-1.5 rounded-lg bg-[#E4F5E9] border border-[#B7DFC5] text-[#0D3727] text-xs font-semibold hover:bg-[#d3eedb]"
                      >
                        {showAddField
                          ? tr(lang, "Cancel", "रद्द")
                          : tr(lang, "+ Add New Field", "+ नया खेत जोड़ें")}
                      </button>
                    )}
                  </div>

                  {showAddField && selectedFarmer && (
                    <div className="p-4 rounded-xl bg-[#F5F8F2] border border-[#B7DFC5] grid sm:grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="font-semibold text-[#101C2C]">
                          {tr(lang, "Acres *", "रकबा (एकड़) *")}
                        </span>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={newFieldAcres}
                          onChange={(e) => setNewFieldAcres(e.target.value)}
                          placeholder="3.5"
                          className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-[#101C2C]">
                          {tr(lang, "Crop *", "फसल *")}
                        </span>
                        <input
                          type="text"
                          value={newFieldCrop}
                          onChange={(e) => setNewFieldCrop(e.target.value)}
                          placeholder="Wheat / Soybean"
                          className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-[#101C2C]">
                          {tr(lang, "Location Note", "पता / पहचान")}
                        </span>
                        <input
                          type="text"
                          value={newFieldNote}
                          onChange={(e) => setNewFieldNote(e.target.value)}
                          placeholder={tr(lang, "Near canal", "नहर के पास")}
                          className="w-full h-9 px-2.5 rounded-lg border border-[#C1C8C2] bg-white"
                        />
                      </label>
                      <div className="sm:col-span-3 flex justify-end">
                        <button
                          type="button"
                          disabled={addingField}
                          onClick={async () => {
                            const acresNum = Number(newFieldAcres);
                            if (!Number.isFinite(acresNum) || acresNum <= 0 || !newFieldCrop.trim()) {
                              notify(
                                tr(lang, "Enter valid acres and crop.", "सही एकड़ और फसल दर्ज करें।"),
                                "warning"
                              );
                              return;
                            }
                            setAddingField(true);
                            try {
                              const res = await api.createField({
                                farmer_id: isFarmer ? undefined : selectedFarmer.id,
                                acres: acresNum,
                                crop: newFieldCrop.trim(),
                                location_note: newFieldNote.trim() || null,
                              });
                              setNewFieldAcres("");
                              setNewFieldNote("");
                              setShowAddField(false);
                              notify(tr(lang, "New field added!", "नया खेत जुड़ गया!"), "success");
                              await fetchAll();
                              setFieldId(res.field.id);
                            } catch (err) {
                              notify(
                                err instanceof ApiError ? err.message : "Failed to add field.",
                                "error"
                              );
                            } finally {
                              setAddingField(false);
                            }
                          }}
                          className="px-4 py-1.5 rounded-lg btn-dharti-primary font-semibold disabled:opacity-50"
                        >
                          {addingField
                            ? tr(lang, "Saving...", "सहेजा जा रहा है...")
                            : tr(lang, "Save Field", "खेत सहेजें")}
                        </button>
                      </div>
                    </div>
                  )}
                  {selectedFarmer && selectedFarmer.fields.length > 0 ? (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {selectedFarmer.fields.map((fl) => {
                        const selected = fl.id === selectedField?.id;
                        return (
                          <button
                            key={fl.id}
                            type="button"
                            onClick={() => {
                              setFieldId(fl.id);
                              setSubmitError(null);
                            }}
                            className={`text-left p-4 rounded-xl border-2 transition-all ${
                              selected
                                ? "border-[#123B2A] bg-[#E4F5E9]/60"
                                : "border-[#E4EBE5] bg-white hover:border-[#B7DFC5]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display font-bold text-base text-[#101C2C]">
                                {fl.crop}
                              </span>
                              <span className="text-xs font-bold text-[#123B2A] tabular-nums">
                                {fl.acres} {tr(lang, "Acres", "एकड़")}
                              </span>
                            </div>
                            <div className="text-xs text-[#414844] mt-1">
                              {fl.location_note || `Field #${fl.id}`} • {selectedFarmer.village}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-[#FEF3C7] text-[#92400E] text-xs font-semibold">
                      {tr(
                        lang,
                        "This farmer has no saved field yet.",
                        "इस किसान का कोई खेत सहेजा नहीं गया है।"
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#101C2C]">
                    {tr(lang, "Step 3: Select Machine", "चरण 3: मशीन चुनें")}
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                    {machines.map((m) => {
                      const selected = m.id === machineId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setMachineId(m.id);
                            if (m.unit === "day") {
                              setOperatorId("");
                            } else if (!operatorId) {
                              const firstActive = operators.find((o) => o.active === 1);
                              if (firstActive) setOperatorId(String(firstActive.id));
                            }
                            setSubmitError(null);
                          }}
                          className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                            selected
                              ? "border-[#123B2A] bg-[#E4F5E9]/60"
                              : "border-[#E4EBE5] bg-white hover:border-[#B7DFC5]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-semibold text-sm text-[#101C2C]">
                                {m.name}
                              </div>
                              <div className="text-[11px] text-[#414844]">
                                {formatMachineTypeLabel(m.type, lang)} • {formatINR(m.rate)}/{m.unit}
                              </div>
                            </div>
                            <StatusBadge
                              tone={
                                m.status === "idle"
                                  ? "emerald"
                                  : m.status === "busy"
                                  ? "amber"
                                  : "danger"
                              }
                            >
                              {formatMachineStatusLabel(m.status, lang)}
                            </StatusBadge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedMachine?.status === "maintenance" && (
                    <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-xs font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      {tr(
                        lang,
                        "This machine is under maintenance — the server will reject booking it with 409 Conflict.",
                        "यह मशीन मरम्मत में है — सर्वर 409 Conflict दिखाएगा।"
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#101C2C]">
                    {isFarmer
                      ? tr(lang, "Step 4: Operator Assignment", "चरण 4: ऑपरेटर आवंटन")
                      : tr(lang, "Step 4: Select Operator", "चरण 4: ऑपरेटर चुनें")}
                  </h2>
                  {isFarmer ? (
                    <div className="p-4 rounded-xl bg-[#E4F5E9] border border-[#B7DFC5] text-xs sm:text-sm text-[#0D3727] space-y-1">
                      <div className="font-semibold">
                        {tr(
                          lang,
                          "Operator will be assigned automatically.",
                          "ऑपरेटर अपने-आप असाइन किया जाएगा।"
                        )}
                      </div>
                      <p className="text-[#0D3727]/85">
                        {tr(
                          lang,
                          "When you confirm this booking, Dharti will assign the first free active operator for your selected time slot. Just click Continue to Step 5.",
                          "बुकिंग कन्फ़र्म करते ही सर्वर आपके समय के लिए पहला खाली ऑपरेटर अपने-आप चुन लेगा। कृपया चरण 5 पर आगे बढ़ें।"
                        )}
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-[#414844]">
                        {isDayRate
                          ? tr(
                              lang,
                              "This is a day-rate tool (unit = day), so operator is optional.",
                              "यह प्रतिदिन दर का उपकरण है, इसलिए ऑपरेटर वैकल्पिक है।"
                            )
                          : tr(
                              lang,
                              "Operator is required for hour- and acre-billed machines.",
                              "प्रति घंटा या प्रति एकड़ मशीन के लिए ऑपरेटर चुनना अनिवार्य है।"
                            )}
                      </p>
                      <select
                        value={operatorId}
                        onChange={(e) => {
                          setOperatorId(e.target.value);
                          setSubmitError(null);
                        }}
                        className="w-full h-11 px-4 rounded-xl border border-[#C1C8C2] bg-white text-sm font-medium"
                      >
                        {isDayRate && (
                          <option value="">
                            {tr(lang, "No operator (self pickup tool)", "कोई ऑपरेटर नहीं (स्वयं ले जाएं)")}
                          </option>
                        )}
                        {operators
                          .filter((op) => op.phone && op.phone.trim() !== "")
                          .map((op) => (
                          <option key={op.id} value={String(op.id)} disabled={!op.active}>
                            #{op.id} {op.name} ({op.phone}) —{" "}
                            {op.active
                              ? tr(lang, "Active", "सक्रिय")
                              : tr(lang, "Inactive", "निष्क्रिय")}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#101C2C]">
                    {tr(
                      lang,
                      "Step 5: Date, Time & Travel Buffer",
                      "चरण 5: तिथि, समय व यात्रा बफ़र"
                    )}
                  </h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "Date", "तिथि")}
                      </label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => {
                          setDate(e.target.value);
                          setSubmitError(null);
                        }}
                        className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "Start Time", "शुरुआती समय")}
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => {
                          setStartTime(e.target.value);
                          setSubmitError(null);
                        }}
                        className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "End Time", "समाप्ति समय")}
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => {
                          setEndTime(e.target.value);
                          setSubmitError(null);
                        }}
                        className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "Travel Buffer (min)", "यात्रा बफ़र (मि.)")}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={travelMinutes}
                        onChange={(e) => {
                          setTravelMinutes(e.target.value);
                          setSubmitError(null);
                        }}
                        className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#414844]">
                      {tr(lang, "Initial Status", "प्रारंभिक स्थिति")}
                    </label>
                    <select
                      value={bookingStatus}
                      onChange={(e) =>
                        setBookingStatus(e.target.value as "confirmed" | "pending")
                      }
                      className="w-full sm:w-56 h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] bg-white text-sm"
                    >
                      <option value="confirmed">{tr(lang, "Confirmed", "पक्की (Confirmed)")}</option>
                      <option value="pending">{tr(lang, "Pending", "लंबित (Pending)")}</option>
                    </select>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] text-xs text-[#414844]">
                    {tr(
                      lang,
                      `The backend enforces a ${travelMinutes || 30}-minute travel gap between bookings on the same machine or operator and returns HTTP 409 on conflict.`,
                      `सर्वर एक ही मशीन या ऑपरेटर की दो बुकिंग के बीच ${travelMinutes || 30} मिनट का यात्रा समय जांचता है और टकराव होने पर HTTP 409 दिखाता है।`
                    )}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#101C2C]">
                    {tr(
                      lang,
                      "Step 6: Review & Confirm Booking",
                      "चरण 6: समीक्षा व बुकिंग पक्की करें"
                    )}
                  </h2>

                  {selectedFarmer && selectedField && selectedMachine && (
                    <div className="p-4 rounded-xl bg-[#E4F5E9]/70 border border-[#B7DFC5] space-y-2">
                      <div className="text-xs font-bold text-[#0D3727]">
                        {tr(
                          lang,
                          "Hindi Confirmation Preview (shown after booking saves)",
                          "हिंदी पुष्टि संदेश पूर्वावलोकन (बुकिंग सहेजने के बाद दिखेगा)"
                        )}
                      </div>
                      <p className="font-hindi text-sm text-[#101C2C] leading-relaxed">
                        {buildHindiConfirmationMessage({
                          bookingId: "NEW",
                          queueToken: bookings.length + 1,
                          farmerName: selectedFarmer.name,
                          village: selectedFarmer.village,
                          machine: selectedMachine.name,
                          areaAcres: selectedField.acres,
                          date,
                          time: `${startTime}–${endTime}`,
                          amount: estimatedAmount,
                        })}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Server error / 409 conflict banner */}
              {submitError && (
                <div className="p-4 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/40 text-[#93000A] text-xs space-y-1.5">
                  <div className="font-bold flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {submitError.status === 409
                        ? tr(
                            lang,
                            "Booking Conflict (409)",
                            "बुकिंग टकराव (409)"
                          )
                        : tr(
                            lang,
                            `Error (${submitError.status || "Network"})`,
                            `त्रुटि (${submitError.status || "Network"})`
                          )}
                    </span>
                  </div>
                  <p className="font-semibold">{submitError.message}</p>
                  {submitError.conflictingBooking && (
                    <div className="mt-1 p-2.5 rounded-lg bg-white/70 border border-[#BA1A1A]/20 text-[#7A0008] tabular-nums">
                      <strong>
                        {tr(lang, "Conflicting booking:", "टकराव वाली बुकिंग:")}
                      </strong>{" "}
                      #{submitError.conflictingBooking.id} •{" "}
                      {formatDateTimeShort(submitError.conflictingBooking.start_time)} →{" "}
                      {formatDateTimeShort(submitError.conflictingBooking.end_time)} (
                      {submitError.conflictingBooking.status})
                      {submitError.conflictType && ` • ${submitError.conflictType}`}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#EEF2EF]">
                {(() => {
                  const pos = Math.max(0, visibleSteps.indexOf(step));
                  const prevStep = pos > 0 ? visibleSteps[pos - 1] : null;
                  const nextStep = pos < visibleSteps.length - 1 ? visibleSteps[pos + 1] : null;
                  return (
                    <>
                      <button
                        type="button"
                        disabled={prevStep === null}
                        onClick={() => prevStep !== null && setStep(prevStep)}
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#C1C8C2] text-xs font-semibold disabled:opacity-40"
                      >
                        <ArrowLeft className="w-4 h-4" /> {tr(lang, "Previous", "पिछला")}
                      </button>
                      {nextStep !== null ? (
                        <button
                          type="button"
                          onClick={() => setStep(nextStep)}
                          className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl btn-dharti-primary text-xs font-semibold"
                        >
                          {tr(lang, "Continue", "आगे बढ़ें")}{" "}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleConfirmBooking}
                          disabled={submitting}
                          className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl btn-dharti-primary text-xs font-semibold disabled:opacity-50"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                          {tr(lang, "Confirm Booking", "बुकिंग पक्की करें")}
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </>
          )}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 dharti-card p-5 space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#101C2C]">
              {tr(lang, "Booking Summary", "बुकिंग सारांश")}
            </h3>
            <StatusBadge tone={bookingStatus === "confirmed" ? "emerald" : "amber"}>
              {formatBookingStatusLabel(bookingStatus, lang)}
            </StatusBadge>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Farmer", "किसान")}</dt>
              <dd className="font-semibold text-[#101C2C] text-right truncate">
                {selectedFarmer?.name || "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Village", "गांव")}</dt>
              <dd className="font-semibold text-[#101C2C] text-right">
                {selectedFarmer?.village || "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Field", "खेत")}</dt>
              <dd className="font-semibold text-[#101C2C] text-right">
                {selectedField ? `${selectedField.acres} ac • ${selectedField.crop}` : "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Machine", "मशीन")}</dt>
              <dd className="font-semibold text-[#101C2C] text-right">
                {selectedMachine
                  ? `${selectedMachine.name} (${formatINR(selectedMachine.rate)}/${selectedMachine.unit})`
                  : "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Operator", "ऑपरेटर")}</dt>
              <dd className="font-semibold text-[#006C49] text-right">
                {selectedOperator
                  ? selectedOperator.name
                  : isDayRate
                  ? tr(lang, "Optional (None)", "वैकल्पिक (कोई नहीं)")
                  : "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Slot", "समय")}</dt>
              <dd className="font-semibold text-[#101C2C] text-right tabular-nums">
                {date} • {startTime}–{endTime}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#414844] shrink-0">{tr(lang, "Travel Buffer", "यात्रा बफ़र")}</dt>
              <dd className="font-semibold text-[#101C2C] text-right tabular-nums">
                {travelMinutes || 30} {tr(lang, "min", "मि.")}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] p-4 space-y-2 text-xs">
            <div className="flex justify-between text-[#717973]">
              <span>{tr(lang, "GST (Agri Hire Exempt)", "GST (कर-मुक्त)")}</span>
              <span>₹0 (0%)</span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[#D8E2DB]">
              <span className="font-bold text-[#101C2C] text-sm">
                {tr(lang, "Est. Amount", "अनुमानित राशि")}
              </span>
              <span className="font-display font-bold text-2xl text-[#123B2A] tabular-nums">
                {formatINR(estimatedAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Real Booking List */}
      <div className="dharti-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-[#101C2C]">
              {tr(lang, "Booking List", "बुकिंग सूची")} ({filteredBookings.length})
            </h2>
            <p className="text-xs text-[#414844]">
              {tr(
                lang,
                "All bookings fetched live from SQLite.",
                "SQLite से लाइव लोड की गई सभी बुकिंग।"
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#C1C8C2] bg-white text-xs font-semibold"
            >
              <option value="ALL">{tr(lang, "All Statuses", "सभी स्थितियां")}</option>
              {(["pending", "confirmed", "in_progress", "completed", "cancelled"] as ApiBookingStatus[]).map(
                (s) => (
                  <option key={s} value={s}>
                    {formatBookingStatusLabel(s, lang)}
                  </option>
                )
              )}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#C1C8C2] bg-white text-xs font-semibold"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="text-xs text-[#006C49] font-semibold hover:underline"
              >
                {tr(lang, "Clear date", "तिथि हटाएं")}
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#414844]">
            <Loader2 className="w-4 h-4 animate-spin text-[#006C49]" />
            {tr(lang, "Loading bookings...", "बुकिंग लोड हो रही हैं...")}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#414844]">
            {tr(
              lang,
              bookings.length === 0
                ? "No bookings yet. Create your first booking."
                : "No bookings match the selected filters.",
              bookings.length === 0
                ? "अभी कोई बुकिंग नहीं है। अपनी पहली बुकिंग बनाएं।"
                : "कोई बुकिंग नहीं मिली।"
            )}
          </div>
        ) : (
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-xs font-semibold text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-3">{tr(lang, "Farmer", "किसान")}</th>
                  <th className="py-2.5 px-3">{tr(lang, "Village / Field", "गांव / खेत")}</th>
                  <th className="py-2.5 px-3">{tr(lang, "Machine", "मशीन")}</th>
                  <th className="py-2.5 px-3">{tr(lang, "Operator", "ऑपरेटर")}</th>
                  <th className="py-2.5 px-3">{tr(lang, "Schedule", "समय")}</th>
                  <th className="py-2.5 px-3">{tr(lang, "Status", "स्थिति")}</th>
                  <th className="py-2.5 px-3 text-right">{tr(lang, "Action", "कार्य")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF]">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F9FBF9]">
                    <td className="py-3 px-3 font-display font-bold text-[#123B2A] tabular-nums">
                      #{b.id}
                    </td>
                    <td className="py-3 px-3 font-semibold text-xs text-[#101C2C]">
                      {b.farmer_name}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#414844]">
                      {b.farmer_village} • {b.field_acres} {tr(lang, "ac", "एकड़")} ({b.field_crop})
                    </td>
                    <td className="py-3 px-3 text-xs text-[#101C2C]">
                      <div>{b.machine_name}</div>
                      <div className="text-[10px] text-[#717973]">
                        {formatINR(b.machine_rate)}/{b.machine_unit}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#414844]">
                      {b.operator_name || tr(lang, "Unassigned", "कोई नहीं")}
                    </td>
                    <td className="py-3 px-3 text-xs tabular-nums text-[#414844]">
                      <div>{formatDateTimeShort(b.start_time)}</div>
                      <div className="text-[10px] text-[#717973]">
                        → {formatDateTimeShort(b.end_time)}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge tone={statusTone(b.status)}>
                        {formatBookingStatusLabel(b.status, lang)}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {b.status !== "completed" && b.status !== "cancelled" ? (
                        <Link
                          href={`/operator?booking=${b.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E4F5E9] text-[#0D3727] text-xs font-semibold hover:bg-[#C0EDD4]"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          {tr(lang, "Log Job", "लॉग भरें")}
                        </Link>
                      ) : (
                        <span className="text-[11px] text-[#717973]">—</span>
                      )}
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

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[#414844]">Loading bookings...</div>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
