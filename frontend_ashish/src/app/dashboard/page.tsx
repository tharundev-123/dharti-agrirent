"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Tractor,
  IndianRupee,
  AlertCircle,
  Fuel,
  TrendingUp,
  Plus,
  ReceiptIndianRupee,
  ClipboardCheck,
  Sparkles,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { formatINR, tr } from "@/lib/i18n";
import {
  api,
  ApiAuthUser,
  ApiBooking,
  ApiDashboardResponse,
  ApiError,
  ApiOperator,
  formatBookingStatusLabel,
  formatDateTimeShort,
  formatMachineStatusLabel,
} from "@/lib/api";

type Period = "today" | "week" | "season";

export default function DashboardPage() {
  const { state, authUser, notify } = useDharti();
  const lang = state.language;

  const [period, setPeriod] = useState<Period>("season");
  const [data, setData] = useState<ApiDashboardResponse | null>(null);
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [farmerCount, setFarmerCount] = useState<number>(0);
  const [users, setUsers] = useState<ApiAuthUser[]>([]);
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [selectedOpMap, setSelectedOpMap] = useState<Record<number, string>>({});
  const [approvalBusyId, setApprovalBusyId] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async (selectedPeriod: Period) => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, bookingsRes, farmersRes, usersRes, opsRes] = await Promise.all([
        api.getDashboard(selectedPeriod),
        api.getBookings(),
        api.getFarmers(),
        api.listUsers(),
        api.getOperators(),
      ]);
      setData(dashRes);
      setBookings(bookingsRes.bookings);
      setFarmerCount(farmersRes.farmers.length);
      setUsers(usersRes.users);
      setOperators(opsRes.operators);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleApproveUser = async (u: ApiAuthUser) => {
    setApprovalBusyId(u.id);
    try {
      const opVal = selectedOpMap[u.id];
      const opId = opVal ? Number(opVal) : null;
      await api.approveUser(u.id, u.role === "operator" ? opId : null);
      notify(tr(lang, `Approved ${u.name} (${u.role}).`, `${u.name} को मंज़ूरी मिल गई।`), "success");
      await fetchAll(period);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to approve user.", "error");
    } finally {
      setApprovalBusyId(null);
    }
  };

  const handleRejectUser = async (u: ApiAuthUser) => {
    setApprovalBusyId(u.id);
    try {
      await api.rejectUser(u.id);
      notify(tr(lang, `Rejected ${u.name} (${u.role}).`, `${u.name} का अनुरोध अस्वीकार किया गया।`), "info");
      await fetchAll(period);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Failed to reject user.", "error");
    } finally {
      setApprovalBusyId(null);
    }
  };

  useEffect(() => {
    if (authUser?.role === "admin") {
      fetchAll(period);
    }
  }, [period, fetchAll, authUser]);

  const summary = data?.summary;
  const chartData = (data?.machines || [])
    .filter((m) => m.income > 0 || m.diesel_cost > 0)
    .slice(0, 10)
    .map((m) => ({
      name: m.name.split(" - ")[0],
      income: m.income,
      diesel: m.diesel_cost,
      profit: m.profit,
    }));

  const periodLabel = (p: Period) =>
    p === "today"
      ? tr(lang, "Today", "आज")
      : p === "week"
      ? tr(lang, "This Week", "इस सप्ताह")
      : tr(lang, "Season", "सीज़न");

  return (
    <AppShell
      title={tr(lang, "Owner Dashboard", "मालिक डैशबोर्ड")}
      subtitle={
        data
          ? tr(
              lang,
              `${data.start_date} to ${data.end_date} • Live SQLite data (0% GST)`,
              `${data.start_date} से ${data.end_date} • लाइव SQLite डेटा (0% GST)`
            )
          : tr(lang, "Live SQLite operations summary", "लाइव संचालन सारांश")
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#C1C8C2] rounded-xl p-0.5 text-xs font-semibold">
            {(["today", "week", "season"] as Period[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  period === p
                    ? "bg-[#123B2A] text-white"
                    : "text-[#414844] hover:text-[#123B2A]"
                }`}
              >
                {periodLabel(p)}
              </button>
            ))}
          </div>
          <a
            href={`/api/dashboard/export?period=${period}`}
            className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
          >
            {tr(lang, "Export CSV", "CSV डाउनलोड")}
          </a>
          <button
            type="button"
            onClick={() => fetchAll(period)}
            className="h-9 px-3 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F8F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {tr(lang, "Refresh", "ताज़ा करें")}
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Executive Quick Actions Strip */}
      <div className="rounded-2xl dharti-sidebar-bg text-white p-5 sm:p-6 mb-6 relative overflow-hidden shadow-[0_18px_38px_-18px_rgba(11,58,36,0.55)]">
        <div className="absolute -top-16 right-10 w-56 h-56 rounded-full bg-[#B7F34A]/18 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 left-20 w-56 h-56 rounded-full bg-[#F59E0B]/15 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B7F34A]">
              <Sparkles className="w-3.5 h-3.5" />
              {tr(lang, "Live Fleet Command Center", "लाइव फ्लीट कंट्रोल सेंटर")}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              {tr(lang, "Dharti Agri Rentals — Indore", "धरती एग्री रेंटल्स — इंदौर")}
            </h2>
            <p className="text-xs text-[#D4E7DB]">
              {summary
                ? tr(
                    lang,
                    `${summary.idle_count} idle • ${summary.busy_count} busy • ${summary.maintenance_count} maintenance • ${farmerCount} registered farmers`,
                    `${summary.idle_count} उपलब्ध • ${summary.busy_count} कार्यरत • ${summary.maintenance_count} मरम्मत • ${farmerCount} पंजीकृत किसान`
                  )
                : tr(lang, "Loading live fleet status...", "लाइव स्थिति लोड हो रही है...")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/farmers"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-white text-xs font-semibold transition-all"
            >
              <Users className="w-4 h-4 text-[#B7F34A]" />
              {tr(lang, "Add Farmer", "किसान जोड़ें")}
            </Link>
            <Link
              href="/bookings"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl btn-dharti-lime text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              {tr(lang, "New Booking", "नई बुकिंग")}
            </Link>
            <Link
              href="/operator"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-white text-xs font-semibold transition-all"
            >
              <ClipboardCheck className="w-4 h-4 text-[#B7F34A]" />
              {tr(lang, "Operator Job Log", "ऑपरेटर लॉग")}
            </Link>
            <Link
              href="/billing"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-white text-xs font-semibold transition-all"
            >
              <ReceiptIndianRupee className="w-4 h-4 text-[#B7F34A]" />
              {tr(lang, "Collect Payment", "भुगतान दर्ज करें")}
            </Link>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="dharti-card p-12 flex items-center justify-center gap-2 text-sm text-[#414844]">
          <Loader2 className="w-5 h-5 animate-spin text-[#006C49]" />
          {tr(lang, "Loading dashboard...", "डैशबोर्ड लोड हो रहा है...")}
        </div>
      ) : (
        data &&
        summary && (
          <>
            {/* KPI Grid */}
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
              <div className="dharti-card dharti-card-hover kpi-card-pro p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#414844] mb-1.5">
                    {tr(lang, "Total Income", "कुल आय")} ({periodLabel(period)})
                  </div>
                  <div className="font-display text-3xl font-bold text-[#101C2C] tabular-nums">
                    {formatINR(summary.total_income)}
                  </div>
                  <div className="text-xs font-medium mt-1.5 text-[#006C49]">
                    {tr(lang, "0% GST agricultural hire", "0% GST कृषि किराया")}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#E4F5E9] text-[#006C49] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-5 h-5" />
                </div>
              </div>

              <div className="dharti-card dharti-card-hover kpi-card-pro p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#414844] mb-1.5">
                    {tr(lang, "Diesel Cost", "डीजल खर्च")} ({periodLabel(period)})
                  </div>
                  <div className="font-display text-3xl font-bold text-[#92400E] tabular-nums">
                    {formatINR(summary.total_diesel_cost)}
                  </div>
                  <div className="text-xs font-medium mt-1.5 text-[#414844]">
                    {tr(lang, "From diesel_logs table", "डीजल लॉग से")}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
                  <Fuel className="w-5 h-5" />
                </div>
              </div>

              <div className="dharti-card dharti-card-hover kpi-card-pro p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#414844] mb-1.5">
                    {tr(lang, "Net Profit", "शुद्ध लाभ")} ({periodLabel(period)})
                  </div>
                  <div className="font-display text-3xl font-bold text-[#006C49] tabular-nums">
                    {formatINR(summary.net_profit)}
                  </div>
                  <div className="text-xs font-medium mt-1.5 text-[#006C49]">
                    {tr(lang, "Income minus diesel", "आय घटा डीजल")}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#E4F5E9] text-[#123B2A] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>

              <Link
                href="/billing"
                className="dharti-card dharti-card-hover kpi-card-pro p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[#414844] mb-1.5">
                    {tr(lang, "Total Dues", "कुल बकाया")}
                  </div>
                  <div className="font-display text-3xl font-bold text-[#BA1A1A] tabular-nums">
                    {formatINR(summary.total_dues)}
                  </div>
                  <div className="text-xs font-medium mt-1.5 text-[#93000A]">
                    {tr(lang, "Click to collect payment", "भुगतान दर्ज करने हेतु खोलें")}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#FFDAD6] text-[#BA1A1A] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
              </Link>

              <Link
                href="/farmers"
                className="dharti-card dharti-card-hover kpi-card-pro p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[#414844] mb-1.5">
                    {tr(lang, "Registered Farmers", "पंजीकृत किसान")}
                  </div>
                  <div className="font-display text-3xl font-bold text-[#101C2C] tabular-nums">
                    {farmerCount}
                  </div>
                  <div className="text-xs font-medium mt-1.5 text-[#006C49]">
                    {tr(
                      lang,
                      `${data.dues_by_village.length} village(s) with bills`,
                      `${data.dues_by_village.length} गांवों में बिल`
                    )}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#E4F5E9] text-[#123B2A] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
              </Link>

              <div className="dharti-card dharti-card-hover kpi-card-pro p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#414844] mb-1.5">
                    {tr(lang, "Fleet Status", "मशीनों की स्थिति")}
                  </div>
                  <div className="font-display text-2xl font-bold text-[#101C2C] tabular-nums">
                    {summary.idle_count} / {summary.busy_count} / {summary.maintenance_count}
                  </div>
                  <div className="text-xs font-medium mt-1.5 text-[#414844]">
                    {tr(lang, "Idle / Busy / Maintenance", "उपलब्ध / कार्यरत / मरम्मत")}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#E0F2FE] text-[#075985] flex items-center justify-center shrink-0">
                  <Tractor className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Chart + Dues by Village */}
            <div className="grid lg:grid-cols-12 gap-5 mb-6">
              <div className="lg:col-span-7 dharti-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display font-semibold text-base text-[#101C2C]">
                      {tr(lang, "Income vs Diesel by Machine", "मशीन अनुसार आय बनाम डीजल")}
                    </h2>
                    <p className="text-xs text-[#414844]">{periodLabel(period)}</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium text-[#414844]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />{" "}
                      {tr(lang, "Income", "आय")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />{" "}
                      {tr(lang, "Diesel", "डीजल")}
                    </span>
                  </div>
                </div>

                {chartData.length === 0 ? (
                  <div className="h-[240px] flex items-center justify-center text-sm text-[#717973]">
                    {tr(
                      lang,
                      "No income or diesel entries in this period.",
                      "इस अवधि में कोई आय या डीजल रिकॉर्ड नहीं है।"
                    )}
                  </div>
                ) : (
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE7" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: "#414844" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: "#414844" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(value: number) => [formatINR(value), ""]}
                          contentStyle={{
                            borderRadius: "12px",
                            border: "1px solid #C8D8CD",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="income"
                          name={tr(lang, "Income", "आय")}
                          fill="#10B981"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey="diesel"
                          name={tr(lang, "Diesel", "डीजल")}
                          fill="#F59E0B"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 dharti-card p-5">
                <h2 className="font-display font-semibold text-base text-[#101C2C] mb-3">
                  {tr(lang, "Dues by Village", "गांव अनुसार बकाया")}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
                        <th className="py-2 px-2.5">{tr(lang, "Village", "गांव")}</th>
                        <th className="py-2 px-2.5 text-right">{tr(lang, "Billed", "कुल बिल")}</th>
                        <th className="py-2 px-2.5 text-right">{tr(lang, "Paid", "भुगतान")}</th>
                        <th className="py-2 px-2.5 text-right">{tr(lang, "Dues", "बकाया")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EF]">
                      {data.dues_by_village.map((v) => (
                        <tr key={v.village}>
                          <td className="py-2.5 px-2.5 font-semibold text-[#101C2C]">
                            {v.village}
                          </td>
                          <td className="py-2.5 px-2.5 text-right tabular-nums">
                            {formatINR(v.total_billed)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right tabular-nums text-[#006C49]">
                            {formatINR(v.total_paid)}
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-bold tabular-nums ${
                              v.dues > 0 ? "text-[#BA1A1A]" : "text-[#006C49]"
                            }`}
                          >
                            {formatINR(v.dues)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Fleet Status Buckets */}
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {(
                [
                  ["busy", tr(lang, "Busy Machines", "कार्यरत मशीनें"), "amber"],
                  ["idle", tr(lang, "Idle / Ready", "उपलब्ध मशीनें"), "emerald"],
                  ["maintenance", tr(lang, "Maintenance", "मरम्मत में"), "danger"],
                ] as const
              ).map(([key, label, tone]) => (
                <div key={key} className="dharti-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-semibold text-sm text-[#101C2C]">
                      {label}
                    </h3>
                    <StatusBadge tone={tone}>{data.fleet_status[key].length}</StatusBadge>
                  </div>
                  {data.fleet_status[key].length === 0 ? (
                    <p className="text-xs text-[#717973]">—</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {data.fleet_status[key].map((m) => (
                        <li
                          key={m.id}
                          className="p-2 rounded-lg bg-[#F5F8F2] border border-[#E4EBE5] flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold text-[#101C2C] truncate">{m.name}</span>
                          <span className="text-[10px] text-[#717973] shrink-0">{m.type}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {/* Per-machine P&L + Recent Bookings */}
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 dharti-card p-4 sm:p-5">
                <h2 className="font-display font-semibold text-base text-[#101C2C] mb-3">
                  {tr(
                    lang,
                    `Per-Machine Profit (${periodLabel(period)})`,
                    `प्रति मशीन लाभ (${periodLabel(period)})`
                  )}
                </h2>
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full text-xs min-w-[560px]">
                    <thead>
                      <tr className="text-left text-[#414844] bg-[#F5F8F2] border-y border-[#E4EBE5]">
                        <th className="py-2 px-3">{tr(lang, "Machine", "मशीन")}</th>
                        <th className="py-2 px-3">{tr(lang, "Status", "स्थिति")}</th>
                        <th className="py-2 px-3 text-right">{tr(lang, "Income", "आय")}</th>
                        <th className="py-2 px-3 text-right">{tr(lang, "Diesel", "डीजल")}</th>
                        <th className="py-2 px-3 text-right">{tr(lang, "Profit", "लाभ")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EF]">
                      {data.machines.map((m) => (
                        <tr key={m.id} className="hover:bg-[#F9FBF9]">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#101C2C]">{m.name}</div>
                            <div className="text-[10px] text-[#717973]">
                              {formatINR(m.rate)}/{m.unit}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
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
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {formatINR(m.income)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-[#92400E]">
                            {formatINR(m.diesel_cost)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-bold tabular-nums ${
                              m.profit >= 0 ? "text-[#006C49]" : "text-[#BA1A1A]"
                            }`}
                          >
                            {formatINR(m.profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 dharti-card p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-semibold text-base text-[#101C2C]">
                    {tr(lang, "Recent Bookings", "हाल की बुकिंग")}
                  </h2>
                  <Link
                    href="/bookings"
                    className="text-xs font-semibold text-[#006C49] hover:underline"
                  >
                    {tr(lang, "View All", "सभी देखें")}
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {bookings.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] text-xs text-[#414844] text-center">
                      {tr(
                        lang,
                        "No bookings yet. Create your first booking.",
                        "अभी कोई बुकिंग नहीं है। अपनी पहली बुकिंग बनाएं।"
                      )}
                    </div>
                  ) : (
                    bookings.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-[#F5F8F2] border border-[#E4EBE5] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#101C2C] truncate">
                          #{b.id} {b.farmer_name} • {b.farmer_village}
                        </div>
                        <div className="text-[11px] text-[#414844] truncate">
                          {b.machine_name} • {formatDateTimeShort(b.start_time)}
                        </div>
                      </div>
                      <StatusBadge
                        tone={
                          b.status === "in_progress"
                            ? "emerald"
                            : b.status === "confirmed"
                            ? "sky"
                            : b.status === "completed"
                            ? "neutral"
                            : b.status === "cancelled"
                            ? "danger"
                            : "amber"
                        }
                      >
                        {formatBookingStatusLabel(b.status, lang)}
                      </StatusBadge>
                    </div>
                  ))
                  )}
                </div>
              </div>
            </div>

            {/* Operator Hours & Pay (assumed hourly rate) */}
            <div className="dharti-card p-4 sm:p-5 mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display font-semibold text-base text-[#101C2C]">
                    {tr(lang, "Operator Hours & Pay", "ऑपरेटर घंटे और भुगतान")}
                  </h2>
                  <p className="text-xs text-[#414844]">
                    {tr(
                      lang,
                      `Total job_logs.hours_used × ${formatINR(data.operator_hourly_rate)}/hr (assumed rate)`,
                      `कुल कार्य घंटे × ${formatINR(data.operator_hourly_rate)}/घंटा (अनुमानित दर)`
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold text-[#414844]">
                    {tr(lang, "Total Pay (Assumed Rate)", "कुल भुगतान (अनुमानित)")}
                  </div>
                  <div className="font-display font-bold text-lg text-[#123B2A] tabular-nums">
                    {formatINR(summary?.total_operator_pay || 0)}
                  </div>
                </div>
              </div>

              {(summary?.zero_hour_jobs_count || 0) > 0 && (
                <div className="mb-3 p-2.5 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/30 text-[#92400E] text-xs font-medium">
                  {tr(
                    lang,
                    `Note: ${summary?.zero_hour_jobs_count} job(s) in this period have 0 hours logged (acre/day jobs) and show Rs 0 pay.`,
                    `नोट: इस अवधि में ${summary?.zero_hour_jobs_count} कार्य 0 घंटों के साथ दर्ज हैं (एकड़/दिन आधारित) इसलिए उनका भुगतान ₹0 दिख रहा है।`
                  )}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E4EBE5] text-left text-[#414844]">
                      <th className="py-2 px-3">{tr(lang, "Operator", "ऑपरेटर")}</th>
                      <th className="py-2 px-3 text-right">{tr(lang, "Jobs", "कार्य")}</th>
                      <th className="py-2 px-3 text-right">{tr(lang, "Hours", "घंटे")}</th>
                      <th className="py-2 px-3 text-right">
                        {tr(lang, "Rate (assumed)", "दर (अनुमानित)")}
                      </th>
                      <th className="py-2 px-3 text-right">{tr(lang, "Pay", "भुगतान")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2EF]">
                    {(data.operator_pay || []).map((op) => (
                      <tr key={op.id} className="hover:bg-[#F9FBF9]">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#101C2C]">{op.name}</div>
                          {op.zero_hour_jobs > 0 && (
                            <div className="text-[10px] text-[#92400E]">
                              {tr(
                                lang,
                                `${op.zero_hour_jobs} zero-hour job(s) (acre/day)`,
                                `${op.zero_hour_jobs} शून्य-घंटे कार्य (एकड़/दिन)`
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{op.total_jobs}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{op.total_hours}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#414844]">
                          {formatINR(op.hourly_rate)}/hr
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[#006C49]">
                          {formatINR(op.pay)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Admin Account Approvals */}
            <div className="dharti-card p-4 sm:p-5 mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display font-semibold text-base text-[#101C2C]">
                    {tr(lang, "Account Approvals", "खाता मंज़ूरी")}
                  </h2>
                  <p className="text-xs text-[#414844]">
                    {tr(
                      lang,
                      "Approve or reject pending Operator and Admin signup requests. Link Operators to an operator record.",
                      "लंबित ऑपरेटर और एडमिन अनुरोधों को मंज़ूर या अस्वीकार करें।"
                    )}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E]">
                  {users.filter((u) => u.status === "pending").length} {tr(lang, "pending", "लंबित")}
                </span>
              </div>

              {users.length === 0 ? (
                <div className="text-xs text-[#414844] py-4">
                  {tr(lang, "No user accounts yet.", "अभी कोई उपयोगकर्ता खाता नहीं है।")}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E4EBE5] text-left text-[#414844]">
                        <th className="py-2 px-3">{tr(lang, "Name", "नाम")}</th>
                        <th className="py-2 px-3">{tr(lang, "Phone", "फ़ोन")}</th>
                        <th className="py-2 px-3">{tr(lang, "Role", "भूमिका")}</th>
                        <th className="py-2 px-3">{tr(lang, "Status", "स्थिति")}</th>
                        <th className="py-2 px-3">{tr(lang, "Operator Link", "ऑपरेटर लिंक")}</th>
                        <th className="py-2 px-3 text-right">{tr(lang, "Action", "कार्रवाई")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EF]">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-[#F9FBF9]">
                          <td className="py-2.5 px-3 font-semibold text-[#101C2C]">{u.name}</td>
                          <td className="py-2.5 px-3 tabular-nums">{u.phone}</td>
                          <td className="py-2.5 px-3 capitalize">{u.role}</td>
                          <td className="py-2.5 px-3">
                            <StatusBadge
                              tone={
                                u.status === "approved"
                                  ? "emerald"
                                  : u.status === "pending"
                                  ? "amber"
                                  : "danger"
                              }
                            >
                              {u.status}
                            </StatusBadge>
                          </td>
                          <td className="py-2.5 px-3">
                            {u.role === "operator" && u.status === "pending" ? (
                              <select
                                value={selectedOpMap[u.id] || ""}
                                onChange={(e) =>
                                  setSelectedOpMap((prev) => ({ ...prev, [u.id]: e.target.value }))
                                }
                                className="h-8 px-2 rounded-lg border border-[#C1C8C2] bg-white text-xs"
                              >
                                <option value="">
                                  {tr(lang, "Create new operator record", "नया ऑपरेटर बनाएं")}
                                </option>
                                {operators.map((op) => (
                                  <option key={op.id} value={String(op.id)}>
                                    #{op.id} {op.name}
                                  </option>
                                ))}
                              </select>
                            ) : u.operator_id ? (
                              `Operator #${u.operator_id}`
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {u.status === "pending" ? (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={approvalBusyId === u.id}
                                  onClick={() => handleApproveUser(u)}
                                  className="px-2.5 py-1 rounded-lg bg-[#123B2A] text-white font-semibold hover:bg-[#0A2A1B] disabled:opacity-50"
                                >
                                  {tr(lang, "Approve", "मंज़ूर")}
                                </button>
                                <button
                                  type="button"
                                  disabled={approvalBusyId === u.id}
                                  onClick={() => handleRejectUser(u)}
                                  className="px-2.5 py-1 rounded-lg bg-[#FFDAD6] text-[#93000A] font-semibold hover:bg-[#fcbcb6] disabled:opacity-50"
                                >
                                  {tr(lang, "Reject", "अस्वीकार")}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#717973]">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </AppShell>
  );
}
