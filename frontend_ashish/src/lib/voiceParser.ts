export type ParsedMachineType =
  | "tractor"
  | "seed_drill"
  | "harvester"
  | "straw_reaper"
  | "small_tool";

export type ParsedUnit = "acre" | "bigha" | "hour" | "day";

export interface ParsedVoiceBooking {
  rawText: string;
  machineType: ParsedMachineType | null;
  area: number | null;
  unit: ParsedUnit | null;
  date: string | null; // YYYY-MM-DD (local date)
  time?: string | null; // HH:MM (24-hour local time)
  crop?: string | null;
  needsBighaConfirmation: boolean;
  missing: Array<"machineType" | "area" | "unit" | "date">;
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const DEV_START = "(?<![\\u0900-\\u097F])";
const DEV_END = "(?![\\u0900-\\u097F])";

const ENGLISH_BASE_NUMBERS: Array<[string, number]> = [
  ["one", 1],
  ["two", 2],
  ["three", 3],
  ["four", 4],
  ["five", 5],
  ["six", 6],
  ["seven", 7],
  ["eight", 8],
  ["nine", 9],
  ["ten", 10],
  ["eleven", 11],
  ["twelve", 12],
  ["thirteen", 13],
  ["fourteen", 14],
  ["fifteen", 15],
  ["sixteen", 16],
  ["seventeen", 17],
  ["eighteen", 18],
  ["nineteen", 19],
  ["twenty", 20],
];

const ENGLISH_HALF_NUMBERS: Array<[RegExp, number]> = ENGLISH_BASE_NUMBERS.map(
  ([word, value]) => [
    new RegExp(`\\b${word}\\s+and\\s+(?:a\\s+)?half\\b`, "gi"),
    value + 0.5,
  ]
);

const ENGLISH_WHOLE_NUMBERS: Array<[RegExp, number]> = [...ENGLISH_BASE_NUMBERS]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([word, value]) => [new RegExp(`\\b${word}\\b`, "gi"), value]);

const NUMBER_WORDS: Array<[RegExp, number]> = [
  [new RegExp(`${DEV_START}साढ़े\\s*(?:दो|do)${DEV_END}`, "gi"), 2.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:तीन|teen)${DEV_END}`, "gi"), 3.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:चार|char|chaar)${DEV_END}`, "gi"), 4.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:पाँच|पांच|panch|paanch)${DEV_END}`, "gi"), 5.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:छह|छः|chhe|che)${DEV_END}`, "gi"), 6.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:सात|saat)${DEV_END}`, "gi"), 7.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:आठ|aath)${DEV_END}`, "gi"), 8.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:नौ|nau)${DEV_END}`, "gi"), 9.5],
  [new RegExp(`${DEV_START}साढ़े\\s*(?:दस|das)${DEV_END}`, "gi"), 10.5],
  [/\bsa?a?dhe?\s+do\b/gi, 2.5],
  [/\bsa?a?dhe?\s+teen\b/gi, 3.5],
  [/\bsa?a?dhe?\s+cha?a?r\b/gi, 4.5],
  [/\bsa?a?dhe?\s+pa?a?nch\b/gi, 5.5],
  [/\bsa?a?dhe?\s+chh?e\b/gi, 6.5],
  [/\bsa?a?dhe?\s+saat\b/gi, 7.5],
  [/\bsa?a?dhe?\s+aath\b/gi, 8.5],
  [/\bsa?a?dhe?\s+nau\b/gi, 9.5],
  [/\bsa?a?dhe?\s+das\b/gi, 10.5],
  // English compound halves (e.g. "two and a half", "three and half")
  ...ENGLISH_HALF_NUMBERS,
  [new RegExp(`${DEV_START}डेढ़${DEV_END}|\\bdedh\\b|\\bdhed\\b`, "gi"), 1.5],
  [new RegExp(`${DEV_START}ढाई${DEV_END}|\\bdhai\\b|\\bdhaai\\b`, "gi"), 2.5],
  [new RegExp(`${DEV_START}आधा${DEV_END}|\\baadha\\b|\\badha\\b|\\b(?:a\\s+)?half(?:\\s+an?|\\s+a)?\\b`, "gi"), 0.5],
  [new RegExp(`${DEV_START}एक${DEV_END}|\\bek\\b`, "gi"), 1],
  [new RegExp(`${DEV_START}दो${DEV_END}|\\bdo\\b`, "gi"), 2],
  [new RegExp(`${DEV_START}तीन${DEV_END}|\\bteen\\b`, "gi"), 3],
  [new RegExp(`${DEV_START}चार${DEV_END}|\\bchar\\b|\\bchaar\\b`, "gi"), 4],
  [new RegExp(`${DEV_START}(?:पाँच|पांच)${DEV_END}|\\bpanch\\b|\\bpaanch\\b`, "gi"), 5],
  [new RegExp(`${DEV_START}(?:छह|छः)${DEV_END}|\\bchhe\\b|\\bche\\b`, "gi"), 6],
  [new RegExp(`${DEV_START}सात${DEV_END}|\\bsaat\\b`, "gi"), 7],
  [new RegExp(`${DEV_START}आठ${DEV_END}|\\baath\\b`, "gi"), 8],
  [new RegExp(`${DEV_START}नौ${DEV_END}|\\bnau\\b`, "gi"), 9],
  [new RegExp(`${DEV_START}दस${DEV_END}|\\bdas\\b`, "gi"), 10],
  // English whole numbers (one to twenty)
  ...ENGLISH_WHOLE_NUMBERS,
];

// Order matters: more specific machine phrases before broader ones.
// Note: "rotavator" intentionally maps to "tractor" (seeded tractors include rotavator).
const MACHINE_RULES: Array<[ParsedMachineType, RegExp[]]> = [
  [
    "straw_reaper",
    [
      /स्ट्रॉ\s*रीपर/,
      /रीपर/,
      /भूसा/,
      /\bstraw\s*reapers?\b/i,
      /\breapers?\b/i,
      /\bbhusa\b/i,
      /\bbhoosa\b/i,
    ],
  ],
  [
    "seed_drill",
    [
      /सीड\s*ड्रिल/,
      /सीडड्रिल/,
      /बुवाई/,
      /बोवाई/,
      /बिजाई/,
      /\bseed\s*drills?\b/i,
      /\bseeddrills?\b/i,
      /\bdrills?\b/i,
      /\bbuwai\b/i,
      /\bbuvai\b/i,
      /\bsowing\b/i,
    ],
  ],
  [
    "harvester",
    [
      /कंबाइन/,
      /हार्वेस्टर/,
      /हारवेस्टर/,
      /कटाई/,
      /\bcombines?\b/i,
      /\bharvesters?\b/i,
      /\bkatai\b/i,
      /\bharvesting\b/i,
    ],
  ],
  [
    "small_tool",
    [
      /स्प्रेयर/,
      /स्प्रे/,
      /दवा\s*छिड़क/,
      /पंप/,
      /पम्प/,
      /ब्रश\s*कटर/,
      /\bsprayers?\b/i,
      /\bwater\s*pumps?\b/i,
      /\bpumps?\b/i,
      /\bbrush\s*cutters?\b/i,
      /\bsmall\s*tools?\b/i,
    ],
  ],
  [
    "tractor",
    [
      /ट्रैक्टर/,
      /ट्रेक्टर/,
      /रोटावेटर/,
      /रोटर/,
      /जुताई/,
      /हकाई/,
      /\btractors?\b/i,
      /\brotavators?\b/i,
      /\brotors?\b/i,
      /\bjutaai\b/i,
      /\bjutai\b/i,
      /\bplough\b/i,
      /\bplow\b/i,
    ],
  ],
];

const UNIT_PATTERNS: Array<[ParsedUnit, string]> = [
  ["acre", "(?:एकड़|एकड|एकड़|acres?|ekar|ac\\b)"],
  ["bigha", "(?:बीघा|बीघे|बिघा|बिघे|bighas?|bighe|beega|begha)"],
  ["hour", "(?:घंटा|घंटे|घण्टा|घण्टे|hours?|hrs?|ghanta|ghante|ghanto)"],
  ["day", "(?:दिन|days?|din)"],
];

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  जनवरी: 0,
  feb: 1,
  february: 1,
  फरवरी: 1,
  फ़रवरी: 1,
  mar: 2,
  march: 2,
  मार्च: 2,
  apr: 3,
  april: 3,
  अप्रैल: 3,
  may: 4,
  मई: 4,
  jun: 5,
  june: 5,
  जून: 5,
  jul: 6,
  july: 6,
  जुलाई: 6,
  aug: 7,
  august: 7,
  अगस्त: 7,
  sep: 8,
  sept: 8,
  september: 8,
  सितंबर: 8,
  सितम्बर: 8,
  oct: 9,
  october: 9,
  अक्टूबर: 9,
  nov: 10,
  november: 10,
  नवंबर: 10,
  नवम्बर: 10,
  dec: 11,
  december: 11,
  दिसंबर: 11,
  दिसम्बर: 11,
};

const WEEKDAY_RULES: Array<[number, RegExp]> = [
  [0, /रविवार|इतवार|\bravivar\b|\braviwar\b|\bitwar\b|\bsunday\b|\bsun\b/i],
  [1, /सोमवार|\bsomvar\b|\bsomwar\b|\bmonday\b|\bmon\b/i],
  [2, /मंगलवार|\bmangalvar\b|\bmangalwar\b|\btuesday\b|\btue\b/i],
  [3, /बुधवार|\bbudhvar\b|\bbudhwar\b|\bwednesday\b|\bwed\b/i],
  [4, /गुरुवार|वीरवार|बृहस्पतिवार|\bguruvar\b|\bguruwar\b|\bveerwar\b|\bthursday\b|\bthu\b/i],
  [5, /शुक्रवार|\bshukravar\b|\bshukrawar\b|\bfriday\b|\bfri\b/i],
  [6, /शनिवार|\bshanivar\b|\bshaniwar\b|\bsaturday\b|\bsat\b/i],
];

function normalizeText(input: string): string {
  return input
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch)
    .replace(/\s+/g, " ")
    .trim();
}

function replaceNumberWords(text: string): string {
  let out = text;
  for (const [pattern, value] of NUMBER_WORDS) {
    out = out.replace(pattern, String(value));
  }
  return out;
}

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function detectMachineType(text: string): ParsedMachineType | null {
  for (const [machineType, patterns] of MACHINE_RULES) {
    if (patterns.some((p) => p.test(text))) {
      return machineType;
    }
  }
  return null;
}

function detectAreaAndUnit(text: string): { area: number | null; unit: ParsedUnit | null } {
  const withNumbers = replaceNumberWords(text);

  // First try "<number> <unit>"
  for (const [unit, unitGroup] of UNIT_PATTERNS) {
    const re = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unitGroup}`, "i");
    const match = withNumbers.match(re);
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > 0) {
        return { area: value, unit };
      }
    }
  }

  // Fallback: detect unit alone (area left null)
  for (const [unit, unitGroup] of UNIT_PATTERNS) {
    const re = new RegExp(unitGroup, "i");
    if (re.test(withNumbers)) {
      return { area: null, unit };
    }
  }

  return { area: null, unit: null };
}

function isValidYmd(year: number, monthIndex: number, day: number): boolean {
  const d = new Date(year, monthIndex, day);
  return d.getFullYear() === year && d.getMonth() === monthIndex && d.getDate() === day;
}

function detectDate(text: string, ref: Date): string | null {
  const baseYear = ref.getFullYear();

  // 1. ISO date: YYYY-MM-DD
  const isoMatch = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    if (isValidYmd(y, m, d)) {
      return formatLocalIsoDate(new Date(y, m, d));
    }
  }

  // 2. DD/MM(/YYYY) or DD-MM(-YYYY)
  const dmyMatch = text.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const monthIndex = Number(dmyMatch[2]) - 1;
    let year = dmyMatch[3] ? Number(dmyMatch[3]) : baseYear;
    if (year < 100) year += 2000;
    if (isValidYmd(year, monthIndex, day)) {
      const candidate = new Date(year, monthIndex, day);
      if (!dmyMatch[3] && candidate < addDays(ref, 0)) {
        candidate.setFullYear(year + 1);
      }
      return formatLocalIsoDate(candidate);
    }
  }

  // 3. "<day>[st|nd|rd|th] <monthName> [YYYY]" (English or Hindi)
  const monthNames = Object.keys(MONTH_MAP).join("|");
  const dayMonthRe = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s*(${monthNames})(?:\\s*(\\d{4}))?`, "i");
  const dmMatch = text.match(dayMonthRe);
  if (dmMatch) {
    const day = Number(dmMatch[1]);
    const monthIndex = MONTH_MAP[dmMatch[2].toLowerCase()];
    const year = dmMatch[3] ? Number(dmMatch[3]) : baseYear;
    if (monthIndex !== undefined && isValidYmd(year, monthIndex, day)) {
      const candidate = new Date(year, monthIndex, day);
      if (!dmMatch[3] && candidate < addDays(ref, 0)) {
        candidate.setFullYear(year + 1);
      }
      return formatLocalIsoDate(candidate);
    }
  }

  // 4. Relative Hindi / Hinglish / English words (check "parso" before "kal")
  if (/परसों|परसो|\bparso\b|\bparson\b|\bday\s+after\s+tomorrow\b/i.test(text)) {
    return formatLocalIsoDate(addDays(ref, 2));
  }
  if (/कल|\bkal\b|\btomorrow\b/i.test(text)) {
    return formatLocalIsoDate(addDays(ref, 1));
  }
  if (/आज|\baaj\b|\btoday\b/i.test(text)) {
    return formatLocalIsoDate(addDays(ref, 0));
  }

  // 5. Next occurrence of weekday
  for (const [targetDay, re] of WEEKDAY_RULES) {
    if (re.test(text)) {
      const currentDay = ref.getDay();
      let delta = (targetDay - currentDay + 7) % 7;
      if (delta === 0) delta = 7;
      return formatLocalIsoDate(addDays(ref, delta));
    }
  }

  return null;
}

function detectTime(text: string): string | null {
  // Match "12:00 p.m.", "2:30 PM", "9 am", "10 बजे"
  const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)\b/i);
  if (m) {
    let hour = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const isPm = m[3].toLowerCase().startsWith("p");
    if (hour >= 1 && hour <= 12 && min >= 0 && min <= 59) {
      if (isPm && hour < 12) hour += 12;
      if (!isPm && hour === 12) hour = 0;
      return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    }
  }
  const hi = text.match(/(\d{1,2})\s*बजे/);
  if (hi) {
    const hour = Number(hi[1]);
    if (hour >= 0 && hour <= 23) {
      return `${String(hour).padStart(2, "0")}:00`;
    }
  }
  return null;
}

function detectCrop(text: string): string | null {
  if (/सोयाबीन|\bsoybean\b|\bsoya\b/i.test(text)) return "Soybean";
  if (/गेहूं|गेहूँ|\bwheat\b|\bgehu\b/i.test(text)) return "Wheat";
  if (/चना|\bgram\b|\bchana\b/i.test(text)) return "Gram";
  if (/आलू|\bpotato\b|\baaloo?\b/i.test(text)) return "Potato";
  if (/मक्का|\bmaize\b|\bcorn\b|\bmakka\b/i.test(text)) return "Maize";
  return null;
}

export function parseVoiceBooking(
  input: string,
  referenceDate: Date = new Date()
): ParsedVoiceBooking {
  const rawText = input.trim();
  const normalized = normalizeText(rawText);

  if (!normalized) {
    return {
      rawText,
      machineType: null,
      area: null,
      unit: null,
      date: null,
      time: null,
      crop: null,
      needsBighaConfirmation: false,
      missing: ["machineType", "area", "unit", "date"],
    };
  }

  const machineType = detectMachineType(normalized);
  const { area, unit } = detectAreaAndUnit(normalized);
  const date = detectDate(normalized, referenceDate);
  const time = detectTime(normalized);
  const crop = detectCrop(normalized);

  const missing: ParsedVoiceBooking["missing"] = [];
  if (!machineType) missing.push("machineType");
  if (area === null) missing.push("area");
  if (!unit) missing.push("unit");
  if (!date) missing.push("date");

  return {
    rawText,
    machineType,
    area,
    unit,
    date,
    time,
    crop,
    // Never guess bigha-to-acre conversion; always ask staff.
    needsBighaConfirmation: unit === "bigha",
    missing,
  };
}
