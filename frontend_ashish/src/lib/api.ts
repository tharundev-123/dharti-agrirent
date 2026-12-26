// Typed API client matching exact field names in Flask routes/

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the Flask server. Make sure 'python app.py' is running on port 5000.",
      0
    );
  }

  let body: Record<string, unknown> = {};
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      body = (await res.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }
  } else if (!res.ok) {
    const text = await res.text().catch(() => "");
    body = { error: text || `Request failed (${res.status})` };
  }

  if (!res.ok) {
    const msg =
      typeof body.error === "string" && body.error.trim()
        ? body.error
        : `Request failed with status ${res.status}.`;
    throw new ApiError(msg, res.status, body);
  }

  return body as T;
}

// ---------- Types matching routes/*.py exactly ----------

export interface ApiField {
  id: number;
  farmer_id: number;
  acres: number;
  crop: string;
  location_note: string | null;
}

export interface ApiFarmer {
  id: number;
  name: string;
  phone: string;
  village: string;
  created_at: string;
  fields: ApiField[];
}

export interface ApiMachine {
  id: number;
  name: string;
  type: string;
  rate: number;
  unit: "hour" | "acre" | "day" | string;
  status: "idle" | "busy" | "maintenance";
}

export interface ApiOperator {
  id: number;
  name: string;
  phone: string;
  license_no: string | null;
  active: number;
}

export type ApiBookingStatus =
  | "pending"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface ApiBooking {
  id: number;
  farmer_id: number;
  farmer_name: string;
  farmer_village: string;
  field_id: number;
  field_acres: number;
  field_crop: string;
  machine_id: number;
  machine_name: string;
  machine_type: string;
  machine_rate: number;
  machine_unit: string;
  operator_id: number | null;
  operator_name: string | null;
  start_time: string;
  end_time: string;
  status: ApiBookingStatus;
}

export interface ApiConflictingBooking {
  id: number;
  machine_id: number;
  operator_id: number | null;
  start_time: string;
  end_time: string;
  status: string;
}

export interface ApiCreateBookingResponse {
  booking: {
    id: number;
    farmer_id: number;
    field_id: number;
    machine_id: number;
    operator_id: number | null;
    start_time: string;
    end_time: string;
    status: ApiBookingStatus;
  };
  travel_minutes: number;
}

export interface ApiJobLogResponse {
  job_log: {
    id: number;
    booking_id: number;
    machine_id: number;
    operator_id: number;
    work_date: string;
    hours_used: number;
    acres_covered: number;
    start_hour_meter: number | null;
    end_hour_meter: number | null;
    photo_path: string | null;
    note: string | null;
  };
  bill: {
    id: number;
    booking_id: number;
    farmer_id: number;
    bill_date: string;
    machine_name: string;
    rate: number;
    unit: string;
    quantity: number;
    amount: number;
    gst: number;
    status: "unpaid" | "partial" | "paid";
  };
  booking_status: string;
}

export type ApiBillStatus = "unpaid" | "partial" | "paid";
export type ApiPaymentMode = "cash" | "upi" | "bank";

export interface ApiBillSummary {
  id: number;
  booking_id: number;
  farmer_id: number;
  farmer_name: string;
  farmer_village: string;
  machine_id: number;
  machine_name: string;
  machine_type: string;
  machine_rate: number;
  machine_unit: string;
  bill_date: string;
  amount: number;
  gst: number;
  total_paid: number;
  balance_due: number;
  status: ApiBillStatus;
}

export interface ApiPayment {
  id: number;
  bill_id: number;
  payment_date: string;
  amount: number;
  mode: ApiPaymentMode;
}

export interface ApiBillDetail {
  id: number;
  booking_id: number;
  bill_date: string;
  amount: number;
  gst: number;
  total_paid: number;
  balance_due: number;
  status: ApiBillStatus;
  farmer: {
    id: number;
    name: string;
    phone: string;
    village: string;
  };
  field: {
    acres: number;
    crop: string;
    location_note: string | null;
  };
  machine: {
    id: number;
    name: string;
    type: string;
    rate: number;
    unit: string;
  };
  booking: {
    id: number;
    start_time: string;
    end_time: string;
    status: string;
  };
  job_log: {
    id: number;
    work_date: string;
    hours_used: number;
    acres_covered: number;
    start_hour_meter: number | null;
    end_hour_meter: number | null;
    photo_path: string | null;
    note: string | null;
  } | null;
  payments: ApiPayment[];
}

export interface ApiDieselLog {
  id: number;
  machine_id: number;
  machine_name: string;
  machine_type?: string;
  booking_id: number | null;
  log_date: string;
  litres: number;
  cost: number;
  note: string | null;
}

export interface ApiOperatorPayRow {
  id: number;
  name: string;
  phone: string;
  active: number;
  total_hours: number;
  total_jobs: number;
  zero_hour_jobs: number;
  hourly_rate: number;
  pay: number;
}

export interface ApiDashboardResponse {
  period: "today" | "week" | "season";
  start_date: string;
  end_date: string;
  operator_hourly_rate: number;
  summary: {
    total_income: number;
    total_diesel_cost: number;
    net_profit: number;
    total_dues: number;
    total_operator_pay: number;
    zero_hour_jobs_count: number;
    busy_count: number;
    idle_count: number;
    maintenance_count: number;
  };
  machines: {
    id: number;
    name: string;
    type: string;
    rate: number;
    unit: string;
    status: "idle" | "busy" | "maintenance";
    income: number;
    diesel_cost: number;
    profit: number;
  }[];
  fleet_status: {
    busy: { id: number; name: string; type: string }[];
    idle: { id: number; name: string; type: string }[];
    maintenance: { id: number; name: string; type: string }[];
  };
  dues_by_village: {
    village: string;
    total_billed: number;
    total_paid: number;
    dues: number;
  }[];
  operator_pay: ApiOperatorPayRow[];
}

// ---------- Endpoint functions ----------

export const api = {
  getDashboard(period: "today" | "week" | "season" = "season") {
    return request<ApiDashboardResponse>(`/api/dashboard?period=${period}`);
  },

  getFarmers(village?: string) {
    const qs = village ? `?village=${encodeURIComponent(village)}` : "";
    return request<{ farmers: ApiFarmer[] }>(`/api/farmers${qs}`);
  },

  createFarmer(payload: {
    name: string;
    phone: string;
    village: string;
    field: {
      acres: number;
      crop: string;
      location_note?: string | null;
    };
  }) {
    return request<{ farmer: Omit<ApiFarmer, "fields">; field: ApiField }>("/api/farmers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  getMachines(params?: { type?: string; status?: string }) {
    const sp = new URLSearchParams();
    if (params?.type) sp.set("type", params.type);
    if (params?.status) sp.set("status", params.status);
    const qs = sp.toString();
    return request<{ machines: ApiMachine[] }>(`/api/machines${qs ? `?${qs}` : ""}`);
  },

  getOperators(active?: boolean) {
    const qs = active === undefined ? "" : `?active=${active ? "1" : "0"}`;
    return request<{ operators: ApiOperator[] }>(`/api/operators${qs}`);
  },

  getBookings(params?: {
    status?: string;
    machine_id?: number;
    operator_id?: number;
    farmer_id?: number;
    date?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.status) sp.set("status", params.status);
    if (params?.machine_id) sp.set("machine_id", String(params.machine_id));
    if (params?.operator_id) sp.set("operator_id", String(params.operator_id));
    if (params?.farmer_id) sp.set("farmer_id", String(params.farmer_id));
    if (params?.date) sp.set("date", params.date);
    const qs = sp.toString();
    return request<{ bookings: ApiBooking[] }>(`/api/bookings${qs ? `?${qs}` : ""}`);
  },

  createBooking(payload: {
    farmer_id: number;
    field_id: number;
    machine_id: number;
    operator_id?: number | null;
    start_time: string;
    end_time: string;
    travel_minutes?: number;
    status?: "pending" | "confirmed";
  }) {
    return request<ApiCreateBookingResponse>("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  logJob(bookingId: number, formData: FormData) {
    return request<ApiJobLogResponse>(`/api/jobs/${bookingId}/log`, {
      method: "POST",
      body: formData,
    });
  },

  getBills(params?: { status?: string; farmer_id?: number; village?: string }) {
    const sp = new URLSearchParams();
    if (params?.status) sp.set("status", params.status);
    if (params?.farmer_id) sp.set("farmer_id", String(params.farmer_id));
    if (params?.village) sp.set("village", params.village);
    const qs = sp.toString();
    return request<{ bills: ApiBillSummary[] }>(`/api/bills${qs ? `?${qs}` : ""}`);
  },

  getBillDetail(billId: number) {
    return request<ApiBillDetail>(`/api/bills/${billId}`);
  },

  recordPayment(payload: {
    bill_id: number;
    amount: number;
    mode: ApiPaymentMode;
    payment_date?: string;
  }) {
    return request<{ payment: ApiPayment; bill: ApiBillDetail }>("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  getDieselLogs(params?: { machine_id?: number; booking_id?: number }) {
    const sp = new URLSearchParams();
    if (params?.machine_id) sp.set("machine_id", String(params.machine_id));
    if (params?.booking_id) sp.set("booking_id", String(params.booking_id));
    const qs = sp.toString();
    return request<{ diesel_logs: ApiDieselLog[] }>(`/api/diesel${qs ? `?${qs}` : ""}`);
  },

  createDieselLog(payload: {
    machine_id: number;
    booking_id?: number | null;
    log_date?: string;
    litres: number;
    cost: number;
    note?: string | null;
  }) {
    return request<{ diesel_log: ApiDieselLog }>("/api/diesel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
};

export function formatPhotoUrl(photoPath: string | null | undefined): string | null {
  if (!photoPath) return null;
  if (photoPath.startsWith("http://") || photoPath.startsWith("https://")) return photoPath;
  const normalized = photoPath.startsWith("/") ? photoPath : `/${photoPath}`;
  return normalized;
}

export function formatDateTimeShort(dt: string | null | undefined): string {
  if (!dt) return "-";
  // Convert '2026-12-27 09:00:00' -> '2026-12-27 09:00'
  return dt.replace("T", " ").slice(0, 16);
}

export function formatMachineTypeLabel(type: string, lang: "en" | "hi"): string {
  const key = type.toLowerCase();
  if (lang === "hi") {
    if (key.includes("tractor")) return "ट्रैक्टर + रोटावेटर";
    if (key.includes("seed")) return "सीड ड्रिल";
    if (key.includes("harvester")) return "कंबाइन हार्वेस्टर";
    if (key.includes("reaper") || key.includes("straw")) return "स्ट्रॉ रीपर";
    if (key.includes("tool") || key.includes("sprayer") || key.includes("pump")) return "छोटे उपकरण";
  }
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatBookingStatusLabel(status: string, lang: "en" | "hi"): string {
  if (lang === "hi") {
    switch (status) {
      case "pending":
        return "लंबित";
      case "confirmed":
        return "पक्की";
      case "in_progress":
        return "चालू";
      case "completed":
        return "पूर्ण";
      case "cancelled":
        return "रद्द";
    }
  }
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatBillStatusLabel(status: string, lang: "en" | "hi"): string {
  if (lang === "hi") {
    switch (status) {
      case "unpaid":
        return "बकाया";
      case "partial":
        return "आंशिक";
      case "paid":
        return "चुकता";
    }
  }
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function formatMachineStatusLabel(status: string, lang: "en" | "hi"): string {
  if (lang === "hi") {
    switch (status) {
      case "idle":
        return "खाली / उपलब्ध";
      case "busy":
        return "कार्य पर";
      case "maintenance":
        return "मरम्मत";
    }
  }
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function formatPaymentModeLabel(mode: string, lang: "en" | "hi"): string {
  const m = mode.toLowerCase();
  if (lang === "hi") {
    if (m === "cash") return "नकद";
    if (m === "upi") return "UPI";
    if (m === "bank") return "बैंक ट्रांसफर";
  }
  if (m === "upi") return "UPI";
  if (m === "bank") return "Bank";
  return "Cash";
}
