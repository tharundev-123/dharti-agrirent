"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Printer,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Clock,
  Camera,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { formatINR, tr } from "@/lib/i18n";
import {
  api,
  ApiBillDetail,
  ApiBillStatus,
  ApiBillSummary,
  ApiError,
  ApiPaymentMode,
  formatBillStatusLabel,
  formatPaymentModeLabel,
  formatPhotoUrl,
} from "@/lib/api";

type PaymentOption = ApiPaymentMode | "pay_after_mandi";

function BillingContent() {
  const searchParams = useSearchParams();
  const billParam = searchParams.get("bill");
  const { state, authUser, notify } = useDharti();
  const lang = state.language;

  const [bills, setBills] = useState<ApiBillSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ApiBillDetail | null>(null);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Payment form state
  const [option, setOption] = useState<PaymentOption>("upi");
  const [payAmount, setPayAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [mandiNotice, setMandiNotice] = useState<string | null>(null);

  const fetchBills = useCallback(async () => {
    setLoadingList(true);
    setLoadError(null);
    try {
      const res = await api.getBills();
      setBills(res.bills);
      const paramId = billParam ? Number(billParam) : NaN;
      setSelectedId((prev) => {
        if (prev && res.bills.some((b) => b.id === prev)) return prev;
        if (!Number.isNaN(paramId) && res.bills.some((b) => b.id === paramId)) {
          return paramId;
        }
        return res.bills[0]?.id ?? null;
      });
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Failed to load bills.");
    } finally {
      setLoadingList(false);
    }
  }, [billParam]);

  const fetchDetail = useCallback(async (id: number) => {
    setLoadingDetail(true);
    setPayError(null);
    setMandiNotice(null);
    try {
      const d = await api.getBillDetail(id);
      setDetail(d);
      setPayAmount(d.balance_due > 0 ? String(d.balance_due) : "");
    } catch (err) {
      setPayError(err instanceof ApiError ? err.message : "Failed to load bill detail.");
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  useEffect(() => {
    if (selectedId !== null) {
      fetchDetail(selectedId);
    }
  }, [selectedId, fetchDetail]);

  const filteredBills = useMemo(() => {
    if (statusFilter === "ALL") return bills;
    return bills.filter((b) => b.status === statusFilter);
  }, [bills, statusFilter]);

  const totalPending = useMemo(
    () => bills.reduce((sum, b) => sum + Number(b.balance_due || 0), 0),
    [bills]
  );

  const handleRecordPayment = async () => {
    if (!detail) return;
    setPayError(null);
    setMandiNotice(null);

    if (option === "pay_after_mandi") {
      const msg = tr(
        lang,
        `Bill #${detail.id} kept for Pay after mandi — no payment was recorded, so the bill stays ${detail.status} (balance ${formatINR(detail.balance_due)}).`,
        `बिल #${detail.id} 'मंडी के बाद भुगतान' के लिए रखा गया — कोई भुगतान दर्ज नहीं हुआ, बिल ${formatBillStatusLabel(detail.status, lang)} रहेगा (शेष ${formatINR(detail.balance_due)})।`
      );
      setMandiNotice(msg);
      notify(msg, "info");
      return;
    }

    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setPayError(
        tr(
          lang,
          "Enter a positive payment amount.",
          "0 से अधिक भुगतान राशि दर्ज करें।"
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.recordPayment({
        bill_id: detail.id,
        amount: amt,
        mode: option,
        payment_date: paymentDate,
      });
      setDetail(res.bill);
      setPayAmount(res.bill.balance_due > 0 ? String(res.bill.balance_due) : "");
      setBills((prev) =>
        prev.map((b) =>
          b.id === res.bill.id
            ? {
                ...b,
                total_paid: res.bill.total_paid,
                balance_due: res.bill.balance_due,
                status: res.bill.status,
              }
            : b
        )
      );
      notify(
        tr(
          lang,
          `Recorded ${formatINR(res.payment.amount)} via ${formatPaymentModeLabel(res.payment.mode, lang)} for Bill #${res.bill.id}. Status: ${res.bill.status}.`,
          `बिल #${res.bill.id} के लिए ${formatPaymentModeLabel(res.payment.mode, lang)} से ${formatINR(res.payment.amount)} दर्ज किया गया। स्थिति: ${formatBillStatusLabel(res.bill.status, lang)}।`
        ),
        "success"
      );
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Could not record payment.";
      setPayError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const billTone = (s: ApiBillStatus) =>
    s === "paid" ? "emerald" : s === "partial" ? "amber" : "danger";

  return (
    <AppShell
      title={tr(lang, "Billing & Payments", "बिलिंग व भुगतान")}
      subtitle={tr(
        lang,
        "0% GST (Exempt Agricultural Hire) • UPI, Cash, Bank & Pay after mandi",
        "0% GST (कृषि किराया कर-मुक्त) • UPI, नकद, बैंक व मंडी के बाद भुगतान"
      )}
      actions={
        <div className="flex flex-wrap items-center gap-2 no-print">
          <StatusBadge tone={totalPending > 0 ? "danger" : "emerald"}>
            {tr(
              lang,
              `Pending Dues: ${formatINR(totalPending)}`,
              `कुल बकाया: ${formatINR(totalPending)}`
            )}
          </StatusBadge>
          <button
            type="button"
            onClick={fetchBills}
            className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`} />
            {tr(lang, "Refresh", "ताज़ा करें")}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
          >
            <Printer className="w-4 h-4" />
            {tr(lang, "Print / PDF", "प्रिंट / PDF")}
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

      {/* Status Filter & Bill Selector Pills */}
      <div className="space-y-3 mb-5 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "unpaid", "partial", "paid"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                statusFilter === s
                  ? "bg-[#123B2A] text-white border-[#123B2A]"
                  : "bg-white text-[#414844] border-[#C1C8C2] hover:bg-[#E4F5E9]"
              }`}
            >
              {s === "ALL"
                ? tr(lang, `All (${bills.length})`, `सभी (${bills.length})`)
                : `${formatBillStatusLabel(s, lang)} (${bills.filter((b) => b.status === s).length})`}
            </button>
          ))}
        </div>

        {loadingList ? (
          <div className="py-4 flex items-center gap-2 text-xs text-[#414844]">
            <Loader2 className="w-4 h-4 animate-spin text-[#006C49]" />
            {tr(lang, "Loading bills...", "बिल लोड हो रहे हैं...")}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {filteredBills.map((b) => {
              const active = b.id === selectedId;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                    active
                      ? "bg-[#123B2A] text-white border-[#123B2A]"
                      : "bg-white text-[#101C2C] border-[#D8E2DB] hover:bg-[#E4F5E9]"
                  }`}
                >
                  #{b.id} {b.farmer_name} •{" "}
                  {b.balance_due > 0
                    ? tr(lang, `${formatINR(b.balance_due)} due`, `${formatINR(b.balance_due)} बाकी`)
                    : tr(lang, "Paid", "चुकता")}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bill Detail & Payment Panel */}
      {loadingDetail ? (
        <div className="dharti-card p-10 flex items-center justify-center gap-2 text-sm text-[#414844]">
          <Loader2 className="w-4 h-4 animate-spin text-[#006C49]" />
          {tr(lang, "Loading bill details...", "बिल विवरण लोड हो रहा है...")}
        </div>
      ) : detail ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Invoice Card */}
          <div className="lg:col-span-8 dharti-card p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4EBE5] pb-5">
              <div>
                <h2 className="font-display font-bold text-2xl text-[#123B2A]">
                  {tr(lang, "DHARTI INVOICE", "धरती बिल रसीद")}
                </h2>
                <div className="text-xs text-[#414844] mt-1 tabular-nums">
                  Bill #{detail.id} • Booking #{detail.booking_id} • {detail.bill_date}
                </div>
                <div className="mt-2">
                  <StatusBadge tone="emerald">
                    0% GST • {tr(lang, "Exempt Agricultural Hire", "कृषि मशीन किराया कर-मुक्त")}
                  </StatusBadge>
                </div>
              </div>
              <StatusBadge tone={billTone(detail.status)}>
                {formatBillStatusLabel(detail.status, lang)} •{" "}
                {detail.balance_due > 0
                  ? `${formatINR(detail.balance_due)} due`
                  : tr(lang, "Paid in full", "पूर्ण भुगतान")}
              </StatusBadge>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs font-semibold text-[#717973]">
                  {tr(lang, "Farmer & Village", "किसान व गांव")}
                </div>
                <div className="font-bold text-[#101C2C] mt-0.5">
                  {detail.farmer.name} • {detail.farmer.village}
                </div>
                <div className="text-xs text-[#414844]">{detail.farmer.phone}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#717973]">
                  {tr(lang, "Field & Crop", "खेत व फसल")}
                </div>
                <div className="font-bold text-[#101C2C] mt-0.5">
                  {detail.field.acres} {tr(lang, "Acres", "एकड़")} • {detail.field.crop}
                </div>
                <div className="text-xs text-[#414844]">
                  {detail.field.location_note || "-"}
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] p-4 sm:p-5 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-[#101C2C]">{detail.machine.name}</div>
                  <div className="text-xs text-[#717973]">
                    {formatINR(detail.machine.rate)} / {detail.machine.unit}
                    {detail.job_log && (
                      <>
                        {" "}
                        • {detail.job_log.work_date}
                        {detail.job_log.hours_used > 0 && ` • ${detail.job_log.hours_used} hrs`}
                        {detail.job_log.acres_covered > 0 &&
                          ` • ${detail.job_log.acres_covered} acres`}
                      </>
                    )}
                  </div>
                  {detail.job_log?.start_hour_meter !== null &&
                    detail.job_log?.start_hour_meter !== undefined &&
                    detail.job_log?.end_hour_meter !== null &&
                    detail.job_log?.end_hour_meter !== undefined && (
                      <div className="text-[11px] text-[#006C49] font-medium mt-0.5 tabular-nums">
                        Hour meter: {detail.job_log.start_hour_meter} →{" "}
                        {detail.job_log.end_hour_meter}
                      </div>
                    )}
                  {detail.job_log?.note && (
                    <div className="text-[11px] text-[#414844] mt-0.5">
                      {tr(lang, "Note:", "टिप्पणी:")} {detail.job_log.note}
                    </div>
                  )}
                </div>
                <div className="font-semibold tabular-nums shrink-0 text-[#101C2C]">
                  {formatINR(detail.amount)}
                </div>
              </div>

              <div className="border-t border-[#D8E2DB] pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#414844]">
                  <span>GST</span>
                  <span>0% • ₹0</span>
                </div>
                <div className="flex justify-between text-[#006C49] font-semibold">
                  <span>{tr(lang, "Total Paid", "अब तक प्राप्त")}</span>
                  <span className="tabular-nums">-{formatINR(detail.total_paid)}</span>
                </div>
              </div>

              <div className="flex items-baseline justify-between pt-3 border-t border-[#C1C8C2]">
                <span className="font-display font-bold text-base text-[#101C2C]">
                  {tr(lang, "Balance Due", "शेष बकाया")}
                </span>
                <span className="font-display font-bold text-3xl text-[#123B2A] tabular-nums">
                  {formatINR(detail.balance_due)}
                </span>
              </div>
            </div>

            {/* Uploaded job photo if present */}
            {detail.job_log?.photo_path && (
              <div className="p-4 rounded-xl bg-white border border-[#D8E2DB] space-y-2">
                <div className="text-xs font-bold text-[#101C2C] flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#006C49]" />
                  {tr(lang, "Job Photo Proof", "कार्य फोटो प्रमाण")}
                </div>
                <a
                  href={formatPhotoUrl(detail.job_log.photo_path) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block"
                >
                  <img
                    src={formatPhotoUrl(detail.job_log.photo_path) || ""}
                    alt="Job meter or field proof"
                    className="max-h-56 rounded-xl border border-[#D8E2DB] object-cover"
                  />
                </a>
              </div>
            )}

            {/* Payment History */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#414844]">
                {tr(lang, "Payment History", "भुगतान इतिहास")} ({detail.payments.length})
              </h3>
              {detail.payments.length === 0 ? (
                <p className="text-xs text-[#717973]">
                  {tr(lang, "No payments recorded yet.", "अभी कोई भुगतान दर्ज नहीं।")}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
                        <th className="py-2 px-3">ID</th>
                        <th className="py-2 px-3">{tr(lang, "Date", "तिथि")}</th>
                        <th className="py-2 px-3">{tr(lang, "Mode", "माध्यम")}</th>
                        <th className="py-2 px-3 text-right">{tr(lang, "Amount", "राशि")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EF]">
                      {detail.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 px-3 font-semibold text-[#123B2A]">#{p.id}</td>
                          <td className="py-2 px-3 tabular-nums">{p.payment_date}</td>
                          <td className="py-2 px-3">
                            <StatusBadge tone="neutral">
                              {formatPaymentModeLabel(p.mode, lang)}
                            </StatusBadge>
                          </td>
                          <td className="py-2 px-3 text-right font-bold tabular-nums text-[#006C49]">
                            {formatINR(p.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Collect Payment Panel (admin only; backend also enforces 403) */}
          {authUser?.role === "admin" ? (
          <div className="lg:col-span-4 dharti-card p-5 sm:p-6 space-y-4 no-print">
            <h3 className="font-display font-bold text-lg text-[#101C2C]">
              {tr(lang, "Collect Payment", "भुगतान दर्ज करें")}
            </h3>

            {/* 4 Options: UPI, Cash, Bank, Pay after mandi */}
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              {(
                [
                  ["upi", tr(lang, "UPI", "UPI")],
                  ["cash", tr(lang, "Cash", "नकद")],
                  ["bank", tr(lang, "Bank", "बैंक")],
                  ["pay_after_mandi", tr(lang, "Pay after mandi", "मंडी के बाद भुगतान")],
                ] as Array<[PaymentOption, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setOption(val);
                    setPayError(null);
                    setMandiNotice(null);
                  }}
                  className={`py-2.5 px-2.5 rounded-xl border transition-colors ${
                    option === val
                      ? val === "pay_after_mandi"
                        ? "bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]"
                        : "bg-[#E4F5E9] border-[#123B2A] text-[#123B2A]"
                      : "bg-white border-[#D4DDD6] text-[#414844]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mandiNotice && (
              <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-xs font-semibold flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{mandiNotice}</span>
              </div>
            )}

            {payError && (
              <div className="p-3 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{payError}</span>
              </div>
            )}

            {detail.balance_due > 0 ? (
              <>
                {option === "pay_after_mandi" ? (
                  <div className="p-3.5 rounded-xl bg-[#FEF3C7]/60 border border-[#FCD34D] text-xs text-[#78350F] leading-relaxed">
                    {tr(
                      lang,
                      "No payment will be recorded right now. The bill will stay unpaid (or partial) until the farmer pays after selling crops in mandi.",
                      "अभी कोई भुगतान दर्ज नहीं होगा। मंडी में फसल बेचने के बाद भुगतान मिलने तक बिल बकाया रहेगा।"
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "Amount to Record (₹)", "दर्ज की जाने वाली राशि (₹)")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="w-full h-11 mt-1 px-4 rounded-xl border border-[#C1C8C2] font-display font-bold text-lg tabular-nums bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#414844]">
                        {tr(lang, "Payment Date", "भुगतान तिथि")}
                      </label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full h-10 mt-1 px-3 rounded-xl border border-[#C1C8C2] text-sm bg-white"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleRecordPayment}
                  className={`w-full h-11 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 ${
                    option === "pay_after_mandi"
                      ? "bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] border border-[#FCD34D]"
                      : "btn-dharti-primary"
                  }`}
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {option === "pay_after_mandi"
                    ? tr(lang, "Keep Bill Unpaid (Pay after mandi)", "बिल बकाया रखें (मंडी के बाद)")
                    : `${tr(lang, "Record Payment", "भुगतान दर्ज करें")} ${formatINR(Number(payAmount) || 0)}`}
                </button>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-[#E4F5E9] text-[#0D3727] text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                {tr(lang, "Bill settled in full!", "पूरा भुगतान प्राप्त हो गया!")}
              </div>
            )}
          </div>
          ) : (
            <div className="lg:col-span-4 dharti-card p-5 sm:p-6 text-xs text-[#414844] space-y-2">
              <h3 className="font-display font-bold text-base text-[#101C2C]">
                {tr(lang, "Payment Status", "भुगतान स्थिति")}
              </h3>
              <p>
                {detail.balance_due > 0
                  ? tr(
                      lang,
                      `Balance due: ${formatINR(detail.balance_due)}. Payments are recorded by the Dharti owner (Admin).`,
                      `बकाया राशि: ${formatINR(detail.balance_due)}। भुगतान धरती एडमिन द्वारा दर्ज किया जाता है।`
                    )
                  : tr(lang, "This bill is paid in full.", "यह बिल पूरी तरह चुकता है।")}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="dharti-card p-10 text-center text-sm text-[#414844]">
          {tr(
            lang,
            bills.length === 0
              ? "No bills yet. Complete a job log to generate your first bill."
              : "No bills found.",
            bills.length === 0
              ? "अभी कोई बिल नहीं है। पहला बिल बनाने के लिए कार्य लॉग जमा करें।"
              : "कोई बिल नहीं मिला।"
          )}
        </div>
      )}
    </AppShell>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[#414844]">Loading billing...</div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
