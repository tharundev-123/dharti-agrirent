export type Language = "en" | "hi";

export type EquipmentCategory =
  | "Tractor + Rotavator"
  | "Seed Drill"
  | "Combine Harvester"
  | "Straw Reaper";

export type BillingUnit = "hour" | "acre" | "day";

export type EquipmentStatus = "Available" | "On Field" | "Maintenance" | "Breakdown";

export type OperatorStatus = "Available" | "On Job" | "Leave";

export type BookingSource = "Phone" | "Missed Call" | "WhatsApp Voice" | "Bulk Sarpanch" | "Web";

export type BookingStatus = "Queued" | "Scheduled" | "Active" | "Completed" | "Cancelled";

export type PaymentMethod = "UPI" | "Cash" | "Mandi Credit";

export type CropType = "Soybean" | "Wheat";

export interface Village {
  id: string;
  name: string;
  nameHi: string;
  cluster: string;
  distanceKm: number;
  travelMins: number;
  bighaToAcre: number; // MP Indore default 0.2755
}

export interface FarmerField {
  id: string;
  name: string;
  bigha: number;
  acres: number; // Canonical saved-once size in acres
  soilType: "Black Soil" | "Loamy" | "Clay";
  crop: CropType;
}

export interface Farmer {
  id: string;
  name: string;
  phone: string;
  villageId: string;
  villageName: string;
  isGroupMember: boolean;
  groupName?: string;
  verified: boolean;
  fields: FarmerField[];
  joinedDate: string;
}

export interface Operator {
  id: string;
  name: string;
  phone: string;
  initials: string;
  village: string;
  hourlyRate: number;
  status: OperatorStatus;
  leaveReason?: string;
  hoursThisMonth: number;
  rating: number;
}

export interface Equipment {
  id: string;
  code: string;
  name: string;
  category: EquipmentCategory;
  rate: number;
  unit: BillingUnit;
  status: EquipmentStatus;
  assignedOperatorId: string;
  engineHours: number;
  serviceIntervalHours: number;
  lastServiceHours: number;
  fuelEfficiencyLph: number;
  totalRevenue: number;
  fuelCost: number;
  maintenanceCost: number;
  monthlyEmi: number;
  utilisationPct: number;
  image: string;
  subsidyEligible?: boolean;
  subsidyNote?: string;
}

export interface Booking {
  id: string;
  queueToken: number;
  farmerId: string;
  farmerName: string;
  villageId: string;
  villageName: string;
  fieldId?: string;
  fieldName: string;
  areaAcres: number;
  crop: CropType;
  category: EquipmentCategory;
  equipmentId: string;
  operatorId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  travelMins: number;
  source: BookingSource;
  isGroupBooking: boolean;
  groupDiscountPct: number;
  groupFamilies?: number;
  estimatedAmount: number;
  status: BookingStatus;
  priorityOverrideReason?: string;
  voiceTranscript?: string;
  hindiConfirmationSent: boolean;
  linkedStrawReaperBookingId?: string;
  createdAt: string;
}

export interface WorkLog {
  id: string;
  bookingId: string;
  equipmentId: string;
  operatorId: string;
  farmerName: string;
  startHourMeter: number;
  endHourMeter: number;
  downtimeHours: number; // e.g., stuck in wet black soil
  downtimeReason?: string;
  areaCoveredAcres: number;
  dieselLiters: number;
  dieselCost: number;
  photoAttached: boolean;
  farmerConfirmed: boolean;
  farmerSignature?: string;
  recordedAt: string;
  synced: boolean;
}

export interface SmallTool {
  id: string;
  code: string;
  name: string;
  type: "Battery Sprayer" | "Water Pump";
  dailyRate: number;
  depositAmount: number;
  lateRatePerDay: number;
  status: "Available" | "Issued" | "Damaged" | "Lost";
  currentBorrowerId?: string;
  currentBorrowerName?: string;
  borrowerPhone?: string;
  issueDate?: string;
  dueDate?: string;
  conditionOut?: "Good" | "Minor Wear" | "Cracked";
  conditionIn?: "Good" | "Minor Wear" | "Cracked";
  damageCharge?: number;
  checkoutPhoto?: boolean;
  checkinPhoto?: boolean;
  notes?: string;
}

export interface ToolWaitlistEntry {
  id: string;
  farmerName: string;
  phone: string;
  village: string;
  toolType: "Battery Sprayer" | "Water Pump";
  requestedOn: string;
  reason: string;
}

export interface Invoice {
  id: string;
  farmerId: string;
  farmerName: string;
  villageName: string;
  bookingIds: string[];
  lineItems: {
    description: string;
    qtyLabel: string;
    amount: number;
  }[];
  baseAmount: number;
  discountAmount: number;
  lateOrDamageFee: number;
  depositRefund: number;
  gstPct: 0; // Agricultural machinery hire is GST Exempt (Notification 12/2017-CT Rate)
  totalAmount: number;
  paidAmount: number;
  status: "Paid" | "Partial" | "Due" | "Overdue";
  lastPaymentMethod?: PaymentMethod;
  dueDate: string;
  mandiCreditDueDate?: string;
  reminderSentCount: number;
  issuedDate: string;
}

export interface MaintenanceTicket {
  id: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  type: "Preventive Service" | "Breakdown";
  issue: string;
  mechanicName: string;
  estimatedCost: number;
  status: "Open" | "In Progress" | "Completed";
  reportedAt: string;
  waitingFarmersNotified: number;
  partsUsed?: string;
}

export interface SparePart {
  id: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  unit: string;
  unitCost: number;
}

export interface SyncRecord {
  id: string;
  type: "Work Log" | "Offline Booking" | "Cash Receipt" | "Diesel Fill";
  title: string;
  detail: string;
  operator: string;
  timestamp: string;
  status: "Queued" | "Syncing" | "Synced" | "Conflict";
}

export interface SubsidyClaim {
  id: string;
  assetName: string;
  scheme: string;
  totalAssetCost: number;
  subsidyPct: number;
  eligibleAmount: number;
  disbursedAmount: number;
  bankLoanRef: string;
  stage: "Applied" | "Verified" | "Sanctioned" | "Disbursed";
  updatedAt: string;
}

export type UserRole = "Admin" | "Operator" | "Mechanic" | "Farmer";

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  role: UserRole;
  village?: string;
  createdAt: string;
}

export interface DhartiState {
  language: Language;
  currentRole: UserRole;
  currentUser: UserAccount | null;
  users: UserAccount[];
  isOnline: boolean;
  lastSyncedAt: string;
  villages: Village[];
  farmers: Farmer[];
  operators: Operator[];
  equipment: Equipment[];
  bookings: Booking[];
  workLogs: WorkLog[];
  smallTools: SmallTool[];
  toolWaitlist: ToolWaitlistEntry[];
  invoices: Invoice[];
  maintenanceTickets: MaintenanceTicket[];
  spareParts: SparePart[];
  syncQueue: SyncRecord[];
  subsidyClaims: SubsidyClaim[];
  rainAdvisoryMm: number;
  monthlyFinancials: {
    month: string;
    revenue: number;
    expenses: number;
  }[];
  notifications: {
    id: string;
    title: string;
    message: string;
    severity: "warning" | "danger" | "info" | "success";
    time: string;
    read: boolean;
  }[];
}
