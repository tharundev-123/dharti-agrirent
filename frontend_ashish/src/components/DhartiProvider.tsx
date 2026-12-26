"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api, ApiAuthUser } from "@/lib/api";
import { INITIAL_STATE } from "@/lib/seed";
import {
  Booking,
  DhartiState,
  Equipment,
  Farmer,
  Invoice,
  Language,
  MaintenanceTicket,
  OperatorStatus,
  PaymentMethod,
  SmallTool,
  UserAccount,
  UserRole,
  WorkLog,
} from "@/lib/types";

const OLD_STORAGE_KEY = "dharti-agri-state-v1";
const STORAGE_KEY = "dharti-agri-state-v2";

interface ToastMessage {
  id: string;
  text: string;
  type: "success" | "info" | "warning" | "error";
}

interface DhartiContextValue {
  state: DhartiState;
  authUser: ApiAuthUser | null;
  authLoaded: boolean;
  setAuthUser: (user: ApiAuthUser | null) => void;
  refreshAuth: () => Promise<ApiAuthUser | null>;
  serverLogout: () => Promise<void>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, type?: ToastMessage["type"]) => void;
  setLanguage: (lang: Language) => void;
  setRole: (role: UserRole) => void;
  registerUser: (input: {
    name: string;
    phone: string;
    email: string;
    password: string;
    role: UserRole;
    village?: string;
  }) => { ok: boolean; error?: string; user?: UserAccount };
  loginUser: (input: {
    identifier: string;
    password?: string;
    role?: UserRole;
    mode: "password" | "otp";
  }) => { ok: boolean; error?: string; user?: UserAccount };
  logoutUser: () => void;
  toggleOnline: () => void;
  addFarmer: (farmer: Omit<Farmer, "id" | "joinedDate">) => void;
  addBooking: (booking: Omit<Booking, "id" | "queueToken" | "createdAt">) => Booking;
  updateBookingStatus: (bookingId: string, status: Booking["status"]) => void;
  overrideQueueOrder: (bookingId: string, reason: string) => void;
  rainRescheduleVillage: (villageName: string, shiftDays: number) => void;
  checkOverlap: (params: {
    equipmentId: string;
    operatorId: string;
    date: string;
    startTime: string;
    endTime: string;
    travelMins: number;
    excludeBookingId?: string;
  }) => { hasConflict: boolean; reason?: string };
  toggleOperatorStatus: (operatorId: string, status: OperatorStatus, leaveReason?: string) => void;
  submitWorkLog: (log: Omit<WorkLog, "id" | "recordedAt" | "synced">) => void;
  issueSmallTool: (toolId: string, farmerId: string, dueDate: string, condition: "Good" | "Minor Wear") => void;
  returnSmallTool: (toolId: string, conditionIn: "Good" | "Minor Wear" | "Cracked", damageCharge: number, lateDays: number) => void;
  recordPayment: (invoiceId: string, amount: number, method: PaymentMethod) => void;
  sendReminder: (invoiceId: string) => void;
  logMaintenance: (ticket: Omit<MaintenanceTicket, "id" | "reportedAt" | "waitingFarmersNotified">) => void;
  completeMaintenance: (ticketId: string) => void;
  reorderSparePart: (partId: string, qty: number) => void;
  syncOfflineQueue: () => void;
  updateSubsidyStage: (claimId: string, stage: DhartiState["subsidyClaims"][number]["stage"], disbursed?: number) => void;
  markNotificationsRead: () => void;
  resetDemoData: () => void;
  addEquipment: (eq: Omit<Equipment, "id">) => void;
  createStrawReaperFollowUp: (harvesterBookingId: string) => Booking | null;
}

const DhartiContext = createContext<DhartiContextValue | null>(null);

function timeToMins(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function DhartiProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DhartiState>(INITIAL_STATE);
  const [authUser, setAuthUser] = useState<ApiAuthUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const refreshAuth = async (): Promise<ApiAuthUser | null> => {
    try {
      const res = await api.getMe();
      setAuthUser(res.user);
      return res.user;
    } catch {
      setAuthUser(null);
      return null;
    } finally {
      setAuthLoaded(true);
    }
  };

  useEffect(() => {
    refreshAuth();
  }, []);

  const serverLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore network error
    }
    setAuthUser(null);
  };

  useEffect(() => {
    try {
      // Clear any stale demo data from older app versions
      localStorage.removeItem(OLD_STORAGE_KEY);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DhartiState>;
        if (parsed && typeof parsed === "object") {
          setState({
            ...INITIAL_STATE,
            language: parsed.language === "hi" ? "hi" : "en",
            currentRole: parsed.currentRole || "Admin",
            currentUser: parsed.currentUser ?? null,
            users: Array.isArray(parsed.users) ? parsed.users : [],
          });
        }
      }
    } catch {
      // Ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full
    }
  }, [state, hydrated]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const notify = (text: string, type: ToastMessage["type"] = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => dismissToast(id), 4000);
  };

  const setLanguage = (language: Language) => {
    setState((s) => ({ ...s, language }));
  };

  const setRole = (currentRole: UserRole) => {
    setState((s) => ({ ...s, currentRole }));
  };

  const registerUser: DhartiContextValue["registerUser"] = ({
    name,
    phone,
    email,
    password,
    role,
    village,
  }) => {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim()) return { ok: false, error: "Please enter your full name." };
    if (cleanPhone.length < 10) return { ok: false, error: "Enter a valid 10-digit mobile number." };
    if (!cleanEmail.includes("@")) return { ok: false, error: "Enter a valid email address." };
    if (password.length < 6) return { ok: false, error: "Password must be at least 6 characters." };

    const exists = state.users.some(
      (u) => u.phone.replace(/\D/g, "").slice(-10) === cleanPhone || u.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      return { ok: false, error: "An account with this mobile number or email already exists." };
    }

    const newUser: UserAccount = {
      id: `u-${Date.now()}`,
      name: name.trim(),
      phone: cleanPhone,
      email: cleanEmail,
      password,
      role,
      village: village || "Indore",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({
      ...s,
      users: [newUser, ...s.users],
      currentUser: newUser,
      currentRole: newUser.role,
    }));
    notify(`Welcome, ${newUser.name}! Account created as ${newUser.role}.`);
    return { ok: true, user: newUser };
  };

  const loginUser: DhartiContextValue["loginUser"] = ({
    identifier,
    password,
    role,
    mode,
  }) => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanDigits = identifier.replace(/\D/g, "").slice(-10);
    const found = state.users.find(
      (u) =>
        u.email.toLowerCase() === cleanId ||
        (cleanDigits.length >= 10 && u.phone.replace(/\D/g, "").slice(-10) === cleanDigits)
    );
    if (!found) {
      return { ok: false, error: "No account found with this mobile/email. Please register first." };
    }
    if (mode === "password" && found.password !== password) {
      return { ok: false, error: "Incorrect password." };
    }
    const effectiveUser: UserAccount = role ? { ...found, role } : found;
    setState((s) => ({
      ...s,
      currentUser: effectiveUser,
      currentRole: effectiveUser.role,
    }));
    notify(`Signed in as ${effectiveUser.name} (${effectiveUser.role}).`);
    return { ok: true, user: effectiveUser };
  };

  const logoutUser = () => {
    setState((s) => ({ ...s, currentUser: null }));
    notify("Signed out successfully.", "info");
  };

  const toggleOnline = () => {
    setState((s) => ({ ...s, isOnline: !s.isOnline }));
    notify("Connectivity state toggled for offline-first demo", "info");
  };

  const checkOverlap: DhartiContextValue["checkOverlap"] = ({
    equipmentId,
    operatorId,
    date,
    startTime,
    endTime,
    travelMins,
    excludeBookingId,
  }) => {
    const newStart = timeToMins(startTime);
    const newEnd = timeToMins(endTime);
    if (newEnd <= newStart) {
      return { hasConflict: true, reason: "End time must be after start time." };
    }
    const existing = state.bookings.filter(
      (b) =>
        b.date === date &&
        b.status !== "Cancelled" &&
        b.status !== "Completed" &&
        b.id !== excludeBookingId
    );
    for (const b of existing) {
      const bStart = timeToMins(b.startTime) - Math.max(travelMins, b.travelMins);
      const bEnd = timeToMins(b.endTime) + Math.max(travelMins, b.travelMins);
      const overlaps = newStart < bEnd && newEnd > bStart;
      if (overlaps && b.equipmentId === equipmentId) {
        return {
          hasConflict: true,
          reason: `Machine conflict with ${b.id} (${b.startTime}–${b.endTime} + ${Math.max(travelMins, b.travelMins)}m transit buffer).`,
        };
      }
      if (overlaps && b.operatorId === operatorId) {
        return {
          hasConflict: true,
          reason: `Operator conflict with ${b.id} (${b.startTime}–${b.endTime} in ${b.villageName}).`,
        };
      }
    }
    return { hasConflict: false };
  };

  const addFarmer = (farmer: Omit<Farmer, "id" | "joinedDate">) => {
    const newFarmer: Farmer = {
      ...farmer,
      id: `f-${Date.now()}`,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, farmers: [newFarmer, ...s.farmers] }));
    notify(`Farmer ${farmer.name} saved with ${farmer.fields.length} field(s) in acres.`);
  };

  const addBooking = (booking: Omit<Booking, "id" | "queueToken" | "createdAt">) => {
    const nextNum = 2056 + state.bookings.length;
    const nextToken = Math.max(0, ...state.bookings.map((b) => b.queueToken)) + 1;
    const created: Booking = {
      ...booking,
      id: `BK-${nextNum}`,
      queueToken: nextToken,
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({
      ...s,
      bookings: [created, ...s.bookings],
      syncQueue: s.isOnline
        ? s.syncQueue
        : [
            {
              id: `SQ-${Date.now()}`,
              type: "Offline Booking",
              title: `Offline Booking #${created.id} • ${created.farmerName}`,
              detail: `${created.villageName} • ${created.category} (${created.areaAcres} Acres)`,
              operator: "Field Manager",
              timestamp: "Just now",
              status: "Queued",
            },
            ...s.syncQueue,
          ],
    }));
    notify(
      state.isOnline
        ? `Booking ${created.id} confirmed (FIFO Token #${nextToken})`
        : `Saved offline in IndexedDB queue (${created.id})`,
      state.isOnline ? "success" : "warning"
    );
    return created;
  };

  const updateBookingStatus = (bookingId: string, status: Booking["status"]) => {
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
    }));
    notify(`Booking ${bookingId} marked as ${status}.`);
  };

  const overrideQueueOrder = (bookingId: string, reason: string) => {
    setState((s) => {
      const target = s.bookings.find((b) => b.id === bookingId);
      if (!target) return s;
      const minToken = Math.min(...s.bookings.map((b) => b.queueToken));
      return {
        ...s,
        bookings: s.bookings.map((b) =>
          b.id === bookingId
            ? { ...b, queueToken: Math.max(1, minToken), priorityOverrideReason: reason }
            : b.queueToken >= minToken && b.queueToken < target.queueToken
            ? { ...b, queueToken: b.queueToken + 1 }
            : b
        ),
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: `Queue Override Logged (${bookingId})`,
            message: `Audit reason: ${reason}`,
            severity: "warning",
            time: "Just now",
            read: false,
          },
          ...s.notifications,
        ],
      };
    });
    notify(`Fair queue override audit-logged for ${bookingId}.`, "warning");
  };

  const rainRescheduleVillage = (villageName: string, shiftDays: number) => {
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) => {
        if (
          (villageName === "ALL" || b.villageName === villageName) &&
          (b.status === "Queued" || b.status === "Scheduled")
        ) {
          const dt = new Date(b.date);
          dt.setDate(dt.getDate() + shiftDays);
          return { ...b, date: dt.toISOString().slice(0, 10) };
        }
        return b;
      }),
    }));
    notify(
      `Rain reschedule applied: shifted ${villageName === "ALL" ? "all pending" : villageName} bookings by +${shiftDays} day(s). Hindi alerts queued.`,
      "info"
    );
  };

  const toggleOperatorStatus = (operatorId: string, status: OperatorStatus, leaveReason?: string) => {
    setState((s) => ({
      ...s,
      operators: s.operators.map((op) =>
        op.id === operatorId ? { ...op, status, leaveReason: status === "Leave" ? leaveReason || "Own field work" : undefined } : op
      ),
    }));
    notify("Operator availability updated.");
  };

  const submitWorkLog = (log: Omit<WorkLog, "id" | "recordedAt" | "synced">) => {
    const newLog: WorkLog = {
      ...log,
      id: `WL-${905 + state.workLogs.length}`,
      recordedAt: new Date().toLocaleString("en-IN"),
      synced: state.isOnline,
    };
    const billableHours = Math.max(0.5, log.endHourMeter - log.startHourMeter - log.downtimeHours);
    setState((s) => {
      const booking = s.bookings.find((b) => b.id === log.bookingId);
      const eq = s.equipment.find((e) => e.id === log.equipmentId);
      const computedBase =
        eq?.unit === "hour"
          ? Math.round(billableHours * (eq?.rate || 1000))
          : Math.round(log.areaCoveredAcres * (eq?.rate || 900));
      const discount = booking?.isGroupBooking ? Math.round((computedBase * booking.groupDiscountPct) / 100) : 0;
      const newInvoice: Invoice = {
        id: `INV-2026-${890 + s.invoices.length}`,
        farmerId: booking?.farmerId || "f-1",
        farmerName: log.farmerName,
        villageName: booking?.villageName || "Rampur",
        bookingIds: [log.bookingId],
        lineItems: [
          {
            description: `${eq?.name || "Machine"} • ${log.downtimeHours > 0 ? `(${log.downtimeHours}h non-billable waived)` : "Verified log"}`,
            qtyLabel: eq?.unit === "hour" ? `${billableHours.toFixed(1)} billable hrs` : `${log.areaCoveredAcres} acres`,
            amount: computedBase,
          },
          ...(discount > 0
            ? [{ description: `Group Discount (${booking?.groupDiscountPct}%)`, qtyLabel: "Agreed Rate", amount: -discount }]
            : []),
        ],
        baseAmount: computedBase,
        discountAmount: discount,
        lateOrDamageFee: 0,
        depositRefund: 0,
        gstPct: 0,
        totalAmount: computedBase - discount,
        paidAmount: 0,
        status: "Due",
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        reminderSentCount: 0,
        issuedDate: new Date().toISOString().slice(0, 10),
      };
      return {
        ...s,
        workLogs: [newLog, ...s.workLogs],
        bookings: s.bookings.map((b) => (b.id === log.bookingId ? { ...b, status: "Completed" } : b)),
        equipment: s.equipment.map((e) =>
          e.id === log.equipmentId
            ? {
                ...e,
                engineHours: Math.max(e.engineHours, log.endHourMeter),
                fuelCost: e.fuelCost + log.dieselCost,
                totalRevenue: e.totalRevenue + (computedBase - discount),
                status: "Available",
              }
            : e
        ),
        invoices: [newInvoice, ...s.invoices],
        syncQueue: s.isOnline
          ? s.syncQueue
          : [
              {
                id: `SQ-${Date.now()}`,
                type: "Work Log",
                title: `Work Log #${newLog.id} • ${log.farmerName}`,
                detail: `Meter ${log.startHourMeter} → ${log.endHourMeter} • ${log.dieselLiters} L Diesel`,
                operator: s.operators.find((o) => o.id === log.operatorId)?.name || "Operator",
                timestamp: "Just now",
                status: "Queued",
              },
              ...s.syncQueue,
            ],
      };
    });
    notify(
      state.isOnline
        ? "Work log saved & 0% GST invoice auto-generated!"
        : "Saved offline! Will sync automatically when back in network.",
      state.isOnline ? "success" : "warning"
    );
  };

  const createStrawReaperFollowUp = (harvesterBookingId: string): Booking | null => {
    const src = state.bookings.find((b) => b.id === harvesterBookingId);
    if (!src) return null;
    const nextDate = new Date(src.date);
    nextDate.setDate(nextDate.getDate() + 1);
    const created = addBooking({
      farmerId: src.farmerId,
      farmerName: src.farmerName,
      villageId: src.villageId,
      villageName: src.villageName,
      fieldId: src.fieldId,
      fieldName: src.fieldName,
      areaAcres: src.areaAcres,
      crop: src.crop,
      category: "Straw Reaper",
      equipmentId: "eq-16",
      operatorId: "op-4",
      date: nextDate.toISOString().slice(0, 10),
      startTime: "09:00",
      endTime: "12:00",
      travelMins: src.travelMins,
      source: "Phone",
      isGroupBooking: src.isGroupBooking,
      groupDiscountPct: src.groupDiscountPct,
      estimatedAmount: Math.round(src.areaAcres * 1100),
      status: "Scheduled",
      hindiConfirmationSent: true,
    });
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) =>
        b.id === harvesterBookingId ? { ...b, linkedStrawReaperBookingId: created.id } : b
      ),
    }));
    notify(`Straw Reaper follow-up ${created.id} created (avoids MP stubble-burning penalty!).`);
    return created;
  };

  const issueSmallTool = (toolId: string, farmerId: string, dueDate: string, condition: "Good" | "Minor Wear") => {
    const farmer = state.farmers.find((f) => f.id === farmerId);
    if (!farmer) return;
    setState((s) => ({
      ...s,
      smallTools: s.smallTools.map((t) =>
        t.id === toolId
          ? {
              ...t,
              status: "Issued",
              currentBorrowerId: farmer.id,
              currentBorrowerName: farmer.name,
              borrowerPhone: farmer.phone,
              issueDate: new Date().toISOString().slice(0, 10),
              dueDate,
              conditionOut: condition,
              checkoutPhoto: true,
              damageCharge: 0,
            }
          : t
      ),
    }));
    notify(`Tool checked out to ${farmer.name} with ₹1,000 security deposit held.`);
  };

  const returnSmallTool = (
    toolId: string,
    conditionIn: "Good" | "Minor Wear" | "Cracked",
    damageCharge: number,
    lateDays: number
  ) => {
    const tool = state.smallTools.find((t) => t.id === toolId);
    if (!tool) return;
    const lateFee = Math.max(0, lateDays) * tool.lateRatePerDay;
    const totalDeduction = lateFee + damageCharge;
    const refund = Math.max(0, tool.depositAmount - totalDeduction);
    setState((s) => ({
      ...s,
      smallTools: s.smallTools.map((t) =>
        t.id === toolId
          ? {
              ...t,
              status: conditionIn === "Cracked" ? "Damaged" : "Available",
              currentBorrowerId: undefined,
              currentBorrowerName: undefined,
              borrowerPhone: undefined,
              issueDate: undefined,
              dueDate: undefined,
              conditionIn,
              damageCharge,
              checkinPhoto: true,
              notes:
                totalDeduction > 0
                  ? `Settled: Late ₹${lateFee} + Damage ₹${damageCharge} • Refund ₹${refund}`
                  : "Returned clean • Full deposit refunded",
            }
          : t
      ),
    }));
    notify(`Check-in complete! Deducted ₹${totalDeduction} • Refunded ₹${refund} from ₹${tool.depositAmount} deposit.`);
  };

  const recordPayment = (invoiceId: string, amount: number, method: PaymentMethod) => {
    setState((s) => ({
      ...s,
      invoices: s.invoices.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const paidAmount = Math.min(inv.totalAmount, inv.paidAmount + amount);
        return {
          ...inv,
          paidAmount,
          lastPaymentMethod: method,
          status: paidAmount >= inv.totalAmount ? "Paid" : "Partial",
        };
      }),
    }));
    notify(`Recorded ₹${amount.toLocaleString("en-IN")} via ${method} for ${invoiceId}.`);
  };

  const sendReminder = (invoiceId: string) => {
    setState((s) => ({
      ...s,
      invoices: s.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, reminderSentCount: inv.reminderSentCount + 1 } : inv
      ),
    }));
    notify(`Hindi payment reminder sent for ${invoiceId}!`, "info");
  };

  const logMaintenance = (ticket: Omit<MaintenanceTicket, "id" | "reportedAt" | "waitingFarmersNotified">) => {
    const waitingCount = state.bookings.filter(
      (b) => b.equipmentId === ticket.equipmentId && (b.status === "Queued" || b.status === "Scheduled")
    ).length;
    const created: MaintenanceTicket = {
      ...ticket,
      id: `MT-${304 + state.maintenanceTickets.length}`,
      reportedAt: new Date().toLocaleString("en-IN"),
      waitingFarmersNotified: ticket.type === "Breakdown" ? waitingCount : 0,
    };
    setState((s) => ({
      ...s,
      maintenanceTickets: [created, ...s.maintenanceTickets],
      equipment: s.equipment.map((e) =>
        e.id === ticket.equipmentId
          ? { ...e, status: ticket.type === "Breakdown" ? "Breakdown" : "Maintenance" }
          : e
      ),
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: `${ticket.type}: ${ticket.equipmentCode}`,
          message: `Mechanic ${ticket.mechanicName} alerted. ${waitingCount} waiting farmer(s) notified in Hindi.`,
          severity: ticket.type === "Breakdown" ? "danger" : "warning",
          time: "Just now",
          read: false,
        },
        ...s.notifications,
      ],
    }));
    notify(
      `${ticket.type} logged! Mechanic alerted & ${waitingCount} waiting farmer(s) notified in Hindi.`,
      ticket.type === "Breakdown" ? "warning" : "success"
    );
  };

  const completeMaintenance = (ticketId: string) => {
    const ticket = state.maintenanceTickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    setState((s) => ({
      ...s,
      maintenanceTickets: s.maintenanceTickets.map((t) =>
        t.id === ticketId ? { ...t, status: "Completed" } : t
      ),
      equipment: s.equipment.map((e) =>
        e.id === ticket.equipmentId
          ? {
              ...e,
              status: "Available",
              lastServiceHours: e.engineHours,
              maintenanceCost: e.maintenanceCost + ticket.estimatedCost,
            }
          : e
      ),
    }));
    notify(`${ticket.equipmentCode} back to Available!`);
  };

  const reorderSparePart = (partId: string, qty: number) => {
    setState((s) => ({
      ...s,
      spareParts: s.spareParts.map((p) => (p.id === partId ? { ...p, stock: p.stock + qty } : p)),
    }));
    notify(`Spare stock replenished (+${qty} units).`);
  };

  const syncOfflineQueue = () => {
    const count = state.syncQueue.filter((q) => q.status !== "Synced").length;
    if (count === 0) {
      notify("All local records are already synced!", "info");
      return;
    }
    setState((s) => ({
      ...s,
      isOnline: true,
      syncQueue: s.syncQueue.map((q) => ({ ...q, status: "Syncing" })),
    }));
    setTimeout(() => {
      setState((s) => ({
        ...s,
        lastSyncedAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        syncQueue: s.syncQueue.map((q) => ({ ...q, status: "Synced" })),
        workLogs: s.workLogs.map((w) => ({ ...w, synced: true })),
      }));
      notify(`Synced ${count} offline record(s) to cloud!`);
    }, 900);
  };

  const updateSubsidyStage = (
    claimId: string,
    stage: DhartiState["subsidyClaims"][number]["stage"],
    disbursed?: number
  ) => {
    setState((s) => ({
      ...s,
      subsidyClaims: s.subsidyClaims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              stage,
              disbursedAmount: disbursed ?? c.disbursedAmount,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : c
      ),
    }));
    notify(`Subsidy claim ${claimId} updated to ${stage}.`);
  };

  const markNotificationsRead = () => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const addEquipment = (eq: Omit<Equipment, "id">) => {
    setState((s) => ({
      ...s,
      equipment: [...s.equipment, { ...eq, id: `eq-${Date.now()}` }],
    }));
    notify(`${eq.name} added to fleet.`);
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    notify("Demo data reset to fresh Indore season seed.", "info");
  };

  return (
    <DhartiContext.Provider
      value={{
        state,
        authUser,
        authLoaded,
        setAuthUser,
        refreshAuth,
        serverLogout,
        toasts,
        dismissToast,
        notify,
        setLanguage,
        setRole,
        registerUser,
        loginUser,
        logoutUser,
        toggleOnline,
        addFarmer,
        addBooking,
        updateBookingStatus,
        overrideQueueOrder,
        rainRescheduleVillage,
        checkOverlap,
        toggleOperatorStatus,
        submitWorkLog,
        issueSmallTool,
        returnSmallTool,
        recordPayment,
        sendReminder,
        logMaintenance,
        completeMaintenance,
        reorderSparePart,
        syncOfflineQueue,
        updateSubsidyStage,
        markNotificationsRead,
        resetDemoData,
        addEquipment,
        createStrawReaperFollowUp,
      }}
    >
      {children}
    </DhartiContext.Provider>
  );
}

export function useDharti() {
  const ctx = useContext(DhartiContext);
  if (!ctx) throw new Error("useDharti must be used inside DhartiProvider");
  return ctx;
}
