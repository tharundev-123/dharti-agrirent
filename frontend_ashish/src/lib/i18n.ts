import { Language } from "./types";

const dict = {
  en: {
    brand: "DHARTI",
    subtitle: "Fleet Control",
    searchPlaceholder: "Search farmers, tractors, bookings...",
    online: "Online",
    offline: "Offline Mode",
    newBooking: "New Booking",
    nav: {
      dashboard: "Dashboard",
      farmers: "Farmers",
      equipment: "Equipment",
      bookings: "Bookings",
      scheduling: "Scheduling",
      operators: "Operators",
      smallTools: "Small Tools",
      billing: "Billing & Payments",
      maintenance: "Maintenance",
      analytics: "Analytics",
      offlineSync: "Offline Sync",
      operatorApp: "Operator Mobile",
      home: "Landing Page",
    },
    kpi: {
      totalFarmers: "Total Farmers",
      totalEquipment: "Total Equipment",
      activeBookings: "Active Bookings",
      availableMachines: "Available Machines",
      todayRevenue: "Today's Revenue",
      pendingPayments: "Pending Payments",
    },
    common: {
      viewAll: "View All",
      save: "Save",
      cancel: "Cancel",
      confirm: "Confirm",
      exportCsv: "Export CSV",
      print: "Print / PDF",
      gstExempt: "0% GST • Exempt Agricultural Hire",
      bighaNote: "Indore/MP standard: 1 Bigha ≈ 0.2755 Acres",
    },
  },
  hi: {
    brand: "धरती",
    subtitle: "फ्लीट कंट्रोल",
    searchPlaceholder: "किसान, ट्रैक्टर या बुकिंग खोजें...",
    online: "ऑनलाइन",
    offline: "ऑफ़लाइन मोड",
    newBooking: "नई बुकिंग",
    nav: {
      dashboard: "डैशबोर्ड",
      farmers: "किसान निर्देशिका",
      equipment: "मशीनरी सूची",
      bookings: "बुकिंग व कतार",
      scheduling: "शेड्यूल टाइमलाइन",
      operators: "ऑपरेटर टीम",
      smallTools: "छोटे उपकरण",
      billing: "बिलिंग व भुगतान",
      maintenance: "रखरखाव व स्पेयर्स",
      analytics: "वित्तीय विश्लेषण",
      offlineSync: "ऑफ़लाइन सिंक",
      operatorApp: "ऑपरेटर मोबाइल",
      home: "मुख्य पृष्ठ",
    },
    kpi: {
      totalFarmers: "कुल किसान",
      totalEquipment: "कुल मशीनें",
      activeBookings: "सक्रिय बुकिंग",
      availableMachines: "उपलब्ध मशीनें",
      todayRevenue: "आज की आय",
      pendingPayments: "बकाया भुगतान",
    },
    common: {
      viewAll: "सभी देखें",
      save: "सहेजें",
      cancel: "रद्द करें",
      confirm: "पुष्टि करें",
      exportCsv: "CSV निर्यात",
      print: "प्रिंट / PDF",
      gstExempt: "0% GST • कृषि मशीन किराया कर-मुक्त",
      bighaNote: "इंदौर/म.प्र. मानक: 1 बीघा ≈ 0.2755 एकड़",
    },
  },
};

export function t(lang: Language) {
  return dict[lang];
}

export function tr(lang: Language, en: string, hi: string): string {
  return lang === "hi" ? hi : en;
}

const STATUS_HI: Record<string, string> = {
  Available: "उपलब्ध",
  "On Field": "खेत में कार्यरत",
  Maintenance: "रखरखाव",
  Breakdown: "खराबी",
  "On Job": "कार्य पर",
  Leave: "अवकाश",
  Queued: "कतार में",
  Scheduled: "निर्धारित",
  Active: "सक्रिय",
  Completed: "पूर्ण",
  Cancelled: "रद्द",
  Issued: "जारी",
  Damaged: "क्षतिग्रस्त",
  Lost: "खोया हुआ",
  Overdue: "बकाया समय पार",
  Paid: "भुगतान पूर्ण",
  Partial: "आंशिक",
  Due: "बकाया",
  Open: "खुला",
  "In Progress": "जारी",
  Synced: "सिंक पूर्ण",
  Syncing: "सिंक हो रहा है",
  Conflict: "विवाद",
  Applied: "आवेदन किया",
  Verified: "सत्यापित",
  Sanctioned: "स्वीकृत",
  Disbursed: "वितरित",
  Soybean: "सोयाबीन",
  Wheat: "गेहूं",
  Standard: "सामान्य",
};

export function st(lang: Language, value: string): string {
  return lang === "hi" ? STATUS_HI[value] || value : value;
}

const CAT_HI: Record<string, string> = {
  "Tractor + Rotavator": "ट्रैक्टर + रोटावेटर",
  "Seed Drill": "सीड ड्रिल",
  "Combine Harvester": "कंबाइन हार्वेस्टर",
  "Straw Reaper": "स्ट्रॉ रीपर",
  "Battery Sprayer": "बैटरी स्प्रेयर",
  "Water Pump": "पानी का पंप",
};

export function catLabel(lang: Language, value: string): string {
  return lang === "hi" ? CAT_HI[value] || value : value;
}

const UNIT_HI: Record<string, string> = {
  hour: "घंटा",
  acre: "एकड़",
  day: "दिन",
};

export function unitLabel(lang: Language, value: string): string {
  return lang === "hi" ? UNIT_HI[value] || value : value;
}

const SOURCE_HI: Record<string, string> = {
  Phone: "फ़ोन कॉल",
  "Missed Call": "मिस्ड कॉल",
  "WhatsApp Voice": "व्हाट्सऐप वॉइस",
  "Bulk Sarpanch": "सरपंच सामूहिक",
  Web: "वेब पोर्टल",
};

export function sourceLabel(lang: Language, value: string): string {
  return lang === "hi" ? SOURCE_HI[value] || value : value;
}

const ROLE_HI: Record<string, string> = {
  Admin: "प्रबंधक",
  Operator: "ऑपरेटर",
  Mechanic: "मैकेनिक",
  Farmer: "किसान",
};

export function roleLabel(lang: Language, value: string): string {
  return lang === "hi" ? ROLE_HI[value] || value : value;
}

const SOIL_HI: Record<string, string> = {
  "Black Soil": "काली मिट्टी",
  Loamy: "दोमट मिट्टी",
  Clay: "चिकनी मिट्टी",
};

export function soilLabel(lang: Language, value: string): string {
  return lang === "hi" ? SOIL_HI[value] || value : value;
}

const PAY_HI: Record<string, string> = {
  UPI: "UPI",
  Cash: "नकद",
  "Mandi Credit": "मंडी उधार",
};

export function payLabel(lang: Language, value: string): string {
  return lang === "hi" ? PAY_HI[value] || value : value;
}

export function villageDisplay(
  lang: Language,
  villageName: string,
  villages: { name: string; nameHi: string }[]
): string {
  if (lang !== "hi") return villageName;
  return villages.find((v) => v.name === villageName)?.nameHi || villageName;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export function bighaToAcres(bigha: number, factor = 0.2755): number {
  return Math.round(bigha * factor * 100) / 100;
}

export function buildHindiConfirmationMessage(params: {
  bookingId: string;
  queueToken: number;
  farmerName: string;
  village: string;
  machine: string;
  areaAcres: number;
  date: string;
  time: string;
  amount: number;
}): string {
  return `नमस्ते ${params.farmerName} जी! धरती एग्री रेंटल्स में आपकी बुकिंग #${params.bookingId} (कतार टोकन #${params.queueToken}) पक्की हो गई है। गांव: ${params.village} | मशीन: ${params.machine} | रकबा: ${params.areaAcres} एकड़ | तारीख: ${params.date}, समय: ${params.time} | अनुमानित राशि: ₹${Math.round(params.amount).toLocaleString("en-IN")} (0% GST)। सहायता: +91 98261 44000`;
}
