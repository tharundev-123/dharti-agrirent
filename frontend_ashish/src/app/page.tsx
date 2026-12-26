"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Rocket,
  ArrowRight,
  WifiOff,
  UserPlus,
  Search,
  CalendarCheck,
  CalendarClock,
  UserCog,
  ClipboardCheck,
  ReceiptIndianRupee,
  Wrench,
  TrendingUp,
  CloudRain,
  Mic,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Sparkles,
  Sprout,
  Clock,
  MapPin,
} from "lucide-react";
import { useDharti } from "@/components/DhartiProvider";
import { DhartiLogo } from "@/components/DhartiLogo";
import { StudioAsset } from "@/components/StudioAsset";
import { StatusBadge } from "@/components/Badge";
import { formatINR, tr } from "@/lib/i18n";

export default function LandingPage() {
  const { state, setLanguage } = useDharti();
  const lang = state.language;
  const hi = lang === "hi";
  const [activeSceneId, setActiveSceneId] = useState("monsoon");

  const readyCount = state.equipment.filter((e) => e.status === "Available").length;
  const todayRevenue = state.invoices
    .filter((i) => i.issuedDate === "2026-12-26")
    .reduce((sum, i) => sum + i.paidAmount, 0);

  const yearScenes = [
    {
      id: "monsoon",
      label: tr(lang, "1. Pre-Monsoon", "1. मानसून पूर्व"),
      icon: Mic,
      badge: tr(lang, "June • Intake", "जून • बुकिंग इनबॉक्स"),
      title: tr(lang, "Never lose a call or voice note", "कोई भी कॉल या वॉइस नोट न छूटे"),
      desc: tr(
        lang,
        "Missed calls, WhatsApp voice notes, and 20-family Sarpanch bulk bookings convert cleanly into queued requests. Fields save once in canonical acres (1 Bigha ≈ 0.2755 Ac).",
        "मिस्ड कॉल, व्हाट्सऐप वॉइस नोट और सरपंच के 20 परिवारों की सामूहिक बुकिंग सीधे कतार में जुड़ती हैं। खेत का रकबा एक बार एकड़ में सहेजा जाता है (1 बीघा ≈ 0.2755 एकड़)।"
      ),
      stat: tr(lang, "0 Lost Leads", "0 छूटी बुकिंग"),
      statLabel: tr(lang, "Auto confirmation sent", "तुरंत हिंदी पुष्टि संदेश"),
      href: "/bookings",
      cta: tr(lang, "Try 7-Step Booking", "7-चरण बुकिंग देखें"),
      highlight: tr(
        lang,
        "Booking #BK-2056 (Token #9) confirmed • Instant SMS preview ready",
        "नमस्ते रमेश जी! बुकिंग #BK-2056 (टोकन #9) पक्की हो गई है।"
      ),
    },
    {
      id: "rain",
      label: tr(lang, "2. 100mm Rain", "2. 100 मिमी बारिश"),
      icon: CloudRain,
      badge: tr(lang, "Peak Sowing", "बुवाई पीक समय"),
      title: tr(lang, "Fair FIFO queue when 20 farmers book at once", "एक साथ 20 बुकिंग पर निष्पक्ष कतार"),
      desc: tr(
        lang,
        "Inter-village transit buffers block double-booking automatically. Operator leave flags reassign jobs cleanly, and bulk Rain Reschedule shifts pending slots without breaking queue order.",
        "गांवों के बीच यात्रा समय जोड़कर डबल-बुकिंग पूरी तरह रोकी जाती है। ऑपरेटर की छुट्टी दिखती है और बारिश होने पर सभी बुकिंग एक क्लिक में आगे खिसकती हैं।"
      ),
      stat: tr(lang, "0 Overlaps", "0 डबल-बुकिंग"),
      statLabel: tr(lang, "Transit buffer enforced", "यात्रा समय बफ़र लागू"),
      href: "/scheduling",
      cta: tr(lang, "Open Timeline", "टाइमलाइन खोलें"),
      highlight: tr(
        lang,
        "20 bookings → 8 tractors • Audit-logged overrides only",
        "20 बुकिंग → 8 ट्रैक्टर • प्राथमिकता बदलने का पूरा रिकॉर्ड"
      ),
    },
    {
      id: "field",
      label: tr(lang, "3. Black Soil", "3. काली मिट्टी"),
      icon: ClipboardCheck,
      badge: tr(lang, "Field Logs", "खेत कार्य लॉग"),
      title: tr(lang, "End area disputes & diesel leakage", "रकबा विवाद और डीजल गड़बड़ी खत्म"),
      desc: tr(
        lang,
        "Operators log start/end hour meters, non-billable stuck-soil downtime, finished field photos, and diesel fills tied to machine + job. Farmer confirms on screen before billing.",
        "ऑपरेटर शुरुआती/अंतिम आवर मीटर, मिट्टी में फंसने का गैर-बिल समय, खेत की फोटो और हर डीजल भराई को मशीन व कार्य से जोड़कर दर्ज करता है।"
      ),
      stat: tr(lang, "1.0 hr", "1.0 घंटा"),
      statLabel: tr(lang, "Non-billable downtime waived", "फंसने का समय माफ"),
      href: "/operator",
      cta: tr(lang, "Open Field Log", "फ़ील्ड लॉग खोलें"),
      highlight: tr(
        lang,
        "Hour meter 1240.0 → 1244.5 • 14.5 L Diesel tracked",
        "मीटर 1240.0 → 1244.5 • 14.5 ली. डीजल दर्ज"
      ),
    },
    {
      id: "whitefly",
      label: tr(lang, "4. Whitefly Surge", "4. सफेद मक्खी"),
      icon: ShieldCheck,
      badge: tr(lang, "Aug • Small Tools", "अगस्त • छोटे उपकरण"),
      title: tr(lang, "Sprayer waitlists & ₹1,000 deposit math", "स्प्रेयर प्रतीक्षा सूची व ₹1,000 जमा हिसाब"),
      desc: tr(
        lang,
        "Track every sprayer and water pump by serial ID, capture check-out/in condition photos, auto-deduct ₹150/day late fees & crack damage from deposit, and refund the exact balance.",
        "हर स्प्रेयर व पंप का हिसाब, देते व लेते समय फोटो, ₹150/दिन विलंब शुल्क व टूट-फूट की राशि ₹1,000 जमा से कटकर बाकी तुरंत वापस।"
      ),
      stat: "₹1,000",
      statLabel: tr(lang, "Auto deposit settlement", "स्वचालित जमा निपटान"),
      href: "/small-tools",
      cta: tr(lang, "Manage Small Tools", "छोटे उपकरण देखें"),
      highlight: tr(
        lang,
        "40 requests waitlisted • Overdue return alerts live",
        "40 मांगें प्रतीक्षा सूची में • विलंब वापसी अलर्ट सक्रिय"
      ),
    },
    {
      id: "harvest",
      label: tr(lang, "5. Wheat Harvest", "5. गेहूं कटाई"),
      icon: Sprout,
      badge: tr(lang, "Mar • Maintenance", "मार्च • रखरखाव"),
      title: tr(lang, "Engine-hour servicing & stubble-free loop", "इंजन घंटे सर्विसिंग व पराली सुरक्षा"),
      desc: tr(
        lang,
        "Service triggers by engine hours prevent mid-field breakdowns, low belt stock flags early, waiting farmers get delay alerts, and every harvester job prompts a Straw Reaper booking.",
        "इंजन घंटे पूरे होने पर पहले से सर्विस अलर्ट, बेल्ट स्टॉक चेतावनी, खराबी पर मैकेनिक व प्रतीक्षारत किसानों को तुरंत सूचना, और कटाई के बाद स्ट्रॉ रीपर बुकिंग।"
      ),
      stat: "₹15,000",
      statLabel: tr(lang, "Stubble fine avoided", "पराली जुर्माने से बचाव"),
      href: "/maintenance",
      cta: tr(lang, "View Maintenance", "रखरखाव देखें"),
      highlight: tr(
        lang,
        "Breakdown → Mechanic alerted + 3 waiting farmers notified",
        "खराबी → मैकेनिक को अलर्ट + 3 किसानों को सूचना"
      ),
    },
    {
      id: "profit",
      label: tr(lang, "6. After Mandi", "6. मंडी बिक्री बाद"),
      icon: TrendingUp,
      badge: tr(lang, "Finance & BI", "वित्तीय विश्लेषण"),
      title: tr(lang, "One clear bill, P&L & 40% subsidy tracker", "एक साफ़ बिल, लाभ-हानि व 40% सब्सिडी"),
      desc: tr(
        lang,
        "Accept cash, UPI, or mandi-deferred credit on consolidated 0% GST invoices. Track operator hourly payroll, tractor EMIs, the 40% SMAM/CHC subsidy claim, and village-wise dues.",
        "नकद, UPI या मंडी उधार पर 0% GST वाला एक स्पष्ट बिल। ऑपरेटर वेतन, ट्रैक्टर EMI, 40% SMAM सब्सिडी और गांववार बकाया एक जगह।"
      ),
      stat: "40%",
      statLabel: tr(lang, "SMAM subsidy tracked", "SMAM सब्सिडी ट्रैकिंग"),
      href: "/analytics",
      cta: tr(lang, "Explore Analytics", "विश्लेषण देखें"),
      highlight: tr(
        lang,
        "GST Notif. 12/2017-CT • Exempt Agricultural Hire (0%)",
        "GST अधिसूचना 12/2017 • कृषि मशीन किराया कर-मुक्त (0%)"
      ),
    },
  ];

  const activeScene = yearScenes.find((s) => s.id === activeSceneId) || yearScenes[0];

  const tickerItems = hi
    ? ["रामपुर क्लस्टर", "सोनपुर क्लस्टर", "खेड़ी क्लस्टर", "सांवेर 20-परिवार समूह", "देपालपुर सोयाबीन", "हातोद गेहूं", "महू केंद्र", "राऊ", "0% GST कृषि किराया", "40% SMAM सब्सिडी", "ऑफ़लाइन-फर्स्ट सिंक", "द्विभाषी हिंदी / English"]
    : ["Rampur Cluster", "Sonpur Cluster", "Kheri Cluster", "Sanwer 20-Family FPO", "Depalpur Soybean", "Hatod Wheat", "Mhow Hub", "Rau", "0% GST Exempt Hire", "40% SMAM Subsidy", "Offline-First IndexedDB", "Bilingual EN / Hindi"];

  const showcase = [
    {
      title: tr(lang, "Tractor + Rotavator", "ट्रैक्टर + रोटावेटर"),
      meta: tr(lang, "8 units • Operator & diesel included • Hour-meter logged", "8 मशीनें • ऑपरेटर व डीजल सहित • मीटर लॉगिंग"),
      rate: "₹1,000",
      unit: tr(lang, "/hour", "/घंटा"),
      badge: tr(lang, "Available", "उपलब्ध"),
      tone: "emerald" as const,
      image: "/images/tractor-rotavator.jpg",
      cta: tr(lang, "Book Now", "बुक करें"),
    },
    {
      title: tr(lang, "Precision Seed Drill", "प्रिसीजन सीड ड्रिल"),
      meta: tr(lang, "5 units • Straight-row Soybean & Wheat sowing", "5 मशीनें • सीधी कतार में सोयाबीन व गेहूं बुवाई"),
      rate: "₹900",
      unit: tr(lang, "/acre", "/एकड़"),
      badge: tr(lang, "Available", "उपलब्ध"),
      tone: "emerald" as const,
      image: "/images/seed-drill.jpg",
      cta: tr(lang, "Book Now", "बुक करें"),
    },
    {
      title: tr(lang, "Combine Harvester", "कंबाइन हार्वेस्टर"),
      meta: tr(lang, "2 units • 40% SMAM/CHC Subsidy Tracked", "2 मशीनें • 40% SMAM सब्सिडी ट्रैकिंग"),
      rate: "₹2,000",
      unit: tr(lang, "/acre", "/एकड़"),
      badge: tr(lang, "On Field", "खेत में"),
      tone: "amber" as const,
      image: "/images/combine-harvester.png",
      cta: tr(lang, "View Schedule", "शेड्यूल देखें"),
    },
    {
      title: tr(lang, "Straw Reaper", "स्ट्रॉ रीपर (भूसा)"),
      meta: tr(lang, "2 units • Auto-linked to avoid stubble fines", "2 मशीनें • पराली जुर्माने से बचाव"),
      rate: "₹1,100",
      unit: tr(lang, "/acre", "/एकड़"),
      badge: tr(lang, "Available", "उपलब्ध"),
      tone: "lime" as const,
      image: "svg:straw-reaper",
      cta: tr(lang, "Book Now", "बुक करें"),
    },
  ];

  const ecosystem = [
    { num: "01", title: tr(lang, "Farmer KYC", "किसान पंजीयन"), sub: tr(lang, "Saved acres once", "एकड़ एक बार सहेजें"), icon: UserPlus, href: "/farmers" },
    { num: "02", title: tr(lang, "Fleet Master", "मशीनरी सूची"), sub: tr(lang, "17 heavy units", "17 भारी मशीनें"), icon: Search, href: "/equipment" },
    { num: "03", title: tr(lang, "Smart Booking", "स्मार्ट बुकिंग"), sub: tr(lang, "AI voice intake", "AI वॉइस इनबॉक्स"), icon: CalendarCheck, href: "/bookings" },
    { num: "04", title: tr(lang, "Fair Schedule", "निष्पक्ष शेड्यूल"), sub: tr(lang, "Zero overlap lock", "0 डबल-बुकिंग"), icon: CalendarClock, href: "/scheduling" },
    { num: "05", title: tr(lang, "Operators", "ऑपरेटर टीम"), sub: tr(lang, "Leave & payroll", "छुट्टी व वेतन"), icon: UserCog, href: "/operators" },
    { num: "06", title: tr(lang, "Field Logs", "खेत कार्य लॉग"), sub: tr(lang, "Meters & diesel", "मीटर व डीजल"), icon: ClipboardCheck, href: "/operator" },
    { num: "07", title: tr(lang, "Small Tools", "छोटे उपकरण"), sub: tr(lang, "₹1,000 deposit", "₹1,000 जमा हिसाब"), icon: ShieldCheck, href: "/small-tools" },
    { num: "08", title: tr(lang, "0% GST Billing", "0% GST बिलिंग"), sub: tr(lang, "UPI / Cash / Credit", "UPI / नकद / उधार"), icon: ReceiptIndianRupee, href: "/billing" },
    { num: "09", title: tr(lang, "Maintenance", "रखरखाव"), sub: tr(lang, "Belts & alerts", "बेल्ट व अलर्ट"), icon: Wrench, href: "/maintenance" },
    { num: "10", title: tr(lang, "Owner BI", "लाभ-हानि BI"), sub: tr(lang, "P&L & 40% subsidy", "P&L व 40% सब्सिडी"), icon: TrendingUp, href: "/analytics" },
  ];

  const oldWay = hi
    ? [
      "तेज बारिश के समय मिस्ड कॉल और व्हाट्सऐप वॉइस नोट खो जाते हैं",
      "केवल एक मैनेजर डायरी पढ़ पाता है — डबल-बुकिंग आम बात",
      "बीघा बनाम एकड़ के झगड़े और डीजल खर्च का कोई हिसाब नहीं",
      "कटाई के बीच बेल्ट टूटे तो स्टोर में स्पेयर पार्ट्स नहीं मिलते",
      "फसल के बाद खाता देखकर उधारी वसूली और मशीन लाभ अस्पष्ट",
    ]
    : [
      "Missed calls and WhatsApp voice notes get forgotten during peak rain",
      "Only one manager can read the paper diary — frequent double-bookings",
      "Endless bigha vs acre arguments & untracked tractor diesel fills",
      "Mid-harvest belt breakdown with no spare parts in store",
      "Credit chased in a khata after harvest with zero machine P&L clarity",
    ];

  const newWay = hi
    ? [
      "हर कॉल, वॉइस नोट और 20-परिवार सरपंच बुकिंग निष्पक्ष FIFO कतार में",
      "यात्रा समय बफ़र के साथ बिना टकराव वाला स्पष्ट शेड्यूल टाइमलाइन",
      "एकड़ एक बार सहेजें + मीटर, गैर-बिल समय व डीजल फोटो लॉग",
      "इंजन घंटे सर्विस अलर्ट, स्पेयर स्टॉक चेतावनी व मैकेनिक सूचना",
      "एक स्पष्ट 0% GST बिल, मंडी रिमाइंडर, 40% सब्सिडी व मशीन P&L",
    ]
    : [
      "Every call, voice note & 20-family Sarpanch booking enters a fair FIFO queue",
      "Conflict-free visual timeline with automatic inter-village travel buffers",
      "Fields saved once in acres + hour-meter, downtime & diesel photo logs",
      "Engine-hour service alerts, spare stock reorder & instant mechanic notifications",
      "Consolidated 0% GST bills, mandi credit reminders, 40% subsidy & P&L dashboard",
    ];

  return (
    <div className={`min-h-screen dharti-app-bg text-[#101C2C] ${hi ? "font-hindi" : ""}`}>
      {/* Sticky Glass Navbar — full screen width */}
      <header className="sticky top-0 z-40 dharti-glass border-b border-[#D2DDD5]/80">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center shrink-0">
            <DhartiLogo size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/70 border border-[#D8E2DB] text-xs font-semibold text-[#4A5550]">
            <a href="#story" className="px-3.5 py-1.5 rounded-full hover:bg-[#E4F5E9] hover:text-[#0F3B26] transition-colors">
              {tr(lang, "How It Works", "कैसे काम करता है")}
            </a>
            <a href="#fleet" className="px-3.5 py-1.5 rounded-full hover:bg-[#E4F5E9] hover:text-[#0F3B26] transition-colors">
              {tr(lang, "Fleet", "मशीनरी")}
            </a>
            <a href="#ecosystem" className="px-3.5 py-1.5 rounded-full hover:bg-[#E4F5E9] hover:text-[#0F3B26] transition-colors">
              {tr(lang, "Modules", "मॉड्यूल")}
            </a>
            <Link href="/dashboard" className="px-3.5 py-1.5 rounded-full hover:bg-[#E4F5E9] hover:text-[#0F3B26] transition-colors">
              {tr(lang, "Dashboard", "डैशबोर्ड")}
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="inline-flex items-center bg-white border border-[#C8D4CB] rounded-full p-0.5 text-xs font-semibold shadow-xs">
              <button
                onClick={() => setLanguage("en")}
                className={`px-2.5 py-1 rounded-full transition-all ${!hi ? "bg-[#0F3B26] text-white shadow-xs" : "text-[#4A5550]"
                  }`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage("hi")}
                className={`px-2.5 py-1 rounded-full font-hindi transition-all ${hi ? "bg-[#0F3B26] text-white shadow-xs" : "text-[#4A5550]"
                  }`}
              >
                हिन्दी
              </button>
            </div>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center h-9 px-4 rounded-full btn-dharti-glass text-xs font-semibold"
            >
              {tr(lang, "Sign In", "लॉगिन")}
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full btn-dharti-primary text-xs font-semibold"
            >
              {tr(lang, "Register", "रजिस्टर")}
              <ArrowRight className="w-3.5 h-3.5 text-[#B7F34A]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Screen Edge-to-Edge Hero */}
      <section className="relative overflow-hidden min-h-[calc(100vh-72px)] flex items-center">
        {/* Full-bleed sunrise tractor background */}
        <img
          src="/images/hero-tractor.png"
          alt="Dharti smart tractor in sunrise farmland"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Rich directional forest gradient for crisp readability */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(100deg, rgba(7,34,21,0.92) 0%, rgba(11,58,36,0.78) 44%, rgba(11,58,36,0.28) 76%, rgba(7,34,21,0.35) 100%)",
          }}
        />
        <div className="absolute -bottom-24 left-1/4 w-[520px] h-[300px] rounded-full bg-[#B7F34A]/12 blur-[100px] pointer-events-none" />

        <div className="relative w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-12 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fade-up text-white">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/25 text-xs font-semibold text-[#E4F5E9]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B7F34A] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#B7F34A]" />
              </span>
              {tr(lang, "Indore, MP • 40 Villages Live • Offline-First OS", "इंदौर, म.प्र. • 40 गांव जुड़े • ऑफ़लाइन-फर्स्ट")}
            </div>

            <h1 className="font-display text-4xl sm:text-[56px] xl:text-[64px] font-bold leading-[1.06] tracking-tight text-white drop-shadow-sm">
              {hi ? (
                <>
                  स्मार्ट मशीनरी।{" "}
                  <span className="text-[#B7F34A] block">बेहतर और आसान खेती।</span>
                </>
              ) : (
                <>
                  Smart Machinery.{" "}
                  <span className="text-[#B7F34A] block">Smarter Farming.</span>
                </>
              )}
            </h1>

            <p className="text-[15px] sm:text-lg text-[#E4F5E9]/95 max-w-2xl leading-relaxed">
              {tr(
                lang,
                "The complete digital backbone for Dharti Agri Rentals — from the first phone call to the final post-harvest payment. Manage 1,200+ soybean & wheat farmers, 17 heavy machines, 10 operators, diesel logs, small-tool deposits, and 0% GST mandi billing.",
                "पहली कॉल से फसल बिकने के बाद अंतिम भुगतान तक — धरती एग्री रेंटल्स का संपूर्ण डिजिटल प्लेटफॉर्म। 1,200+ सोयाबीन व गेहूं किसान, 17 भारी मशीनें, 10 ऑपरेटर, डीजल लॉग, छोटे उपकरण और 0% GST बिलिंग एक जगह।"
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 h-12 px-7 rounded-2xl btn-dharti-lime text-sm font-bold"
              >
                <Rocket className="w-4 h-4" />
                {tr(lang, "Launch Fleet Control", "डैशबोर्ड खोलें")}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bookings"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-2xl bg-white/12 hover:bg-white/22 border border-white/30 text-white backdrop-blur-md text-sm font-semibold transition-all"
              >
                <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                {tr(lang, "Try Smart Booking", "स्मार्ट बुकिंग आज़माएं")}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#E4F5E9] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#B7F34A]" /> {tr(lang, "0% GST Exempt Hire", "0% GST कर-मुक्त किराया")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#B7F34A]" /> {tr(lang, "Bilingual EN / Hindi", "द्विभाषी हिंदी / English")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#B7F34A]" /> {tr(lang, "Works Offline", "ऑफ़लाइन भी काम करे")}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 max-w-2xl">
              {[
                { val: "1,200+", label: tr(lang, "Farmers", "किसान") },
                { val: "40", label: tr(lang, "Villages", "गांव (इंदौर)") },
                { val: "17", label: tr(lang, "Heavy Fleet", "भारी मशीनें") },
                { val: "10", label: tr(lang, "Operators", "ऑपरेटर") },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-4 py-3"
                >
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#B7F34A] tabular-nums">
                    {s.val}
                  </div>
                  <div className="text-xs font-medium text-[#E4F5E9] mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Floating Live Telemetry Stack */}
          <div className="lg:col-span-5 flex flex-col gap-4 lg:items-end justify-center">
            <div className="w-full max-w-[320px] dharti-glass rounded-2xl p-4 shadow-2xl animate-float">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-semibold text-[#4A5550] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#10B981]" /> {tr(lang, "Live Job", "चालू कार्य")}
                </span>
                <StatusBadge tone="emerald" dot>{tr(lang, "Active", "सक्रिय")}</StatusBadge>
              </div>
              <div className="text-base font-bold text-[#101C2C]">
                {tr(lang, "Rotavator • 3.31 Acres", "रोटावेटर • 3.31 एकड़")}
              </div>
              <div className="text-xs text-[#006C49] font-medium mt-0.5 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {tr(lang, "Rampur (12 Bigha saved)", "रामपुर (12 बीघा दर्ज)")}
              </div>
            </div>

            <div className="w-full max-w-[320px] dharti-glass rounded-2xl px-4 py-3.5 shadow-2xl flex items-center gap-3.5 animate-float-delayed">
              <div className="w-11 h-11 rounded-xl bg-[#0F3B26] text-[#B7F34A] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#101C2C] tabular-nums">
                  {tr(lang, `${readyCount} / 17 Machines Ready`, `${readyCount} / 17 मशीनें तैयार`)}
                </div>
                <div className="text-[11px] text-[#4A5550]">
                  {tr(lang, "8 Tractors • 5 Drills • 2 Harv. • 2 Reap.", "8 ट्रैक्टर • 5 ड्रिल • 2 हार्व. • 2 रीपर")}
                </div>
              </div>
            </div>

            <div className="w-full max-w-[320px] dharti-glass rounded-2xl px-5 py-4 shadow-2xl">
              <div className="text-[11px] font-semibold text-[#4A5550]">
                {tr(lang, "Today's Collections", "आज की वसूली")}
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-0.5">
                <span className="font-display text-2xl font-bold text-[#0F3B26] tabular-nums">
                  {formatINR(todayRevenue + 36450)}
                </span>
                <span className="text-xs font-bold text-[#006C49] bg-[#E4F5E9] px-2 py-0.5 rounded-full">
                  +14.2%
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Smooth Village & Trust Marquee */}
      <div className="dharti-sidebar-bg py-3.5 text-white border-y border-white/10">
        <div className="dharti-marquee-mask">
          <div className="dharti-marquee-track gap-8 pr-8 text-xs font-semibold tracking-wide text-[#D4E7DB]">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={`${item}-${i}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B7F34A]" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive "A Year at Dharti" 6-Scene Story Explorer */}
      <section id="story" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#006C49] mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" /> {tr(lang, "A Year at Dharti", "धरती में एक साल")}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#101C2C]">
            {tr(lang, "Built Around Every Real Farm Season Problem", "खेती के हर असली मौसम की समस्या का समाधान")}
          </h2>
          <p className="text-sm text-[#4A5550] mt-2">
            {tr(
              lang,
              "Click any season moment below to see how Dharti replaces phone calls, diaries, and arguments with calm digital workflows.",
              "नीचे किसी भी चरण पर क्लिक करें और देखें कि धरती कैसे डायरी व झगड़ों को सरल डिजिटल प्रक्रिया में बदलता है।"
            )}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {yearScenes.map((scene) => {
            const Icon = scene.icon;
            const active = scene.id === activeSceneId;
            return (
              <button
                key={scene.id}
                onClick={() => setActiveSceneId(scene.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${active
                  ? "bg-[#0F3B26] text-white shadow-lg shadow-[#0F3B26]/20 -translate-y-0.5"
                  : "bg-white/90 text-[#4A5550] border border-[#D2DDD5] hover:border-[#10B981] hover:text-[#0F3B26]"
                  }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? "text-[#B7F34A]" : "text-[#006C49]"}`} />
                {scene.label}
              </button>
            );
          })}
        </div>

        <div className="dharti-card p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center border-[#C8DEC9]">
          <div className="lg:col-span-8 space-y-4">
            <StatusBadge tone="lime">{activeScene.badge}</StatusBadge>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#101C2C]">
              {activeScene.title}
            </h3>
            <p className="text-sm sm:text-[15px] text-[#4A5550] leading-relaxed">
              {activeScene.desc}
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E4F5E9] border border-[#B7DFC5] text-xs font-semibold text-[#0B2E1E]">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              {activeScene.highlight}
            </div>
            <div className="pt-2">
              <Link
                href={activeScene.href}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl btn-dharti-primary text-xs font-semibold"
              >
                {activeScene.cta}
                <ArrowRight className="w-4 h-4 text-[#B7F34A]" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl dharti-sidebar-bg text-white p-7 flex flex-col justify-center items-center text-center shadow-inner relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#B7F34A]/15 blur-2xl" />
            <div className="font-display text-4xl sm:text-5xl font-bold text-[#B7F34A] tabular-nums relative">
              {activeScene.stat}
            </div>
            <div className="text-xs font-medium text-[#D4E7DB] mt-2 relative">
              {activeScene.statLabel}
            </div>
          </div>
        </div>
      </section>

      {/* 3D Fleet Showcase */}
      <section id="fleet" className="bg-white/80 backdrop-blur-xs border-y border-[#D2DDD5] py-16">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#006C49] mb-2">
                {tr(lang, "3D Fleet Inventory", "3D मशीनरी सूची")}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#101C2C]">
                {tr(lang, "Smart Machinery Ready for Dispatch", "भेजने के लिए तैयार स्मार्ट मशीनें")}
              </h2>
            </div>
            <Link
              href="/equipment"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3B26] hover:text-[#10B981] transition-colors"
            >
              {tr(lang, "Inspect all 17 units", "सभी 17 मशीनें देखें")} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {showcase.map((item) => (
              <div key={item.title} className="group dharti-card dharti-card-hover p-4 flex flex-col">
                <div className="rounded-xl overflow-hidden mb-4">
                  <StudioAsset
                    src={item.image}
                    alt={item.title}
                    className="h-44 transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-display font-semibold text-base text-[#101C2C]">
                    {item.title}
                  </h3>
                  <StatusBadge tone={item.tone}>{item.badge}</StatusBadge>
                </div>
                <p className="text-xs text-[#4A5550] flex-1 mb-4">{item.meta}</p>
                <div className="flex items-center justify-between pt-3 border-t border-[#E6ECE7]">
                  <div>
                    <span className="font-display font-bold text-lg text-[#0F3B26] tabular-nums">
                      {item.rate}
                    </span>
                    <span className="text-[11px] font-medium text-[#717973]">{item.unit}</span>
                  </div>
                  <Link
                    href="/bookings"
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl btn-dharti-primary text-xs font-semibold"
                  >
                    {item.cta}
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Old Way vs Dharti */}
      <section className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-16">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="dharti-card p-7 border-[#F3D2CE] bg-[#FFF9F8]">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BA1A1A] mb-4">
              <XCircle className="w-4 h-4" /> {tr(lang, "Old Way (Diary & Khata)", "पुराना तरीका (डायरी और खाता)")}
            </div>
            <ul className="space-y-3 text-sm text-[#5C4442]">
              {oldWay.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-[#BA1A1A] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="dharti-card p-7 border-[#B7DFC5] bg-gradient-to-br from-[#F0FAF3] to-white">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#006C49] mb-4">
              <CheckCircle2 className="w-4 h-4" /> {tr(lang, "With Dharti Rentale Ai", "धरती रेंटल AI के साथ")}
            </div>
            <ul className="space-y-3 text-sm text-[#173325]">
              {newWay.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Complete Ecosystem Bento Grid */}
      <section id="ecosystem" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#006C49] mb-2">
              {tr(lang, "Complete Ecosystem", "संपूर्ण व्यवस्था")}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#101C2C]">
              {tr(lang, "10 Connected Modules. One Unified Workspace.", "10 जुड़े मॉड्यूल। एक सरल कार्यक्षेत्र।")}
            </h2>
          </div>
          <Link
            href="/offline-sync"
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#E4F5E9] border border-[#B7DFC5] text-xs font-semibold text-[#0B2E1E] hover:bg-[#D4E7DB] transition-colors"
          >
            <WifiOff className="w-4 h-4 text-[#006C49]" />
            {tr(lang, "Offline-First IndexedDB Sync Enabled", "ऑफ़लाइन-फर्स्ट सिंक सक्रिय")}
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {ecosystem.map((e) => {
            const Icon = e.icon;
            return (
              <Link key={e.num} href={e.href} className="group dharti-card dharti-card-hover p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#E4F5E9] group-hover:bg-[#0F3B26] text-[#0F3B26] group-hover:text-[#B7F34A] flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-display text-xs font-bold text-[#A0B3A7] group-hover:text-[#10B981]">
                    {e.num}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#101C2C]">{e.title}</div>
                  <div className="text-[11px] text-[#5A6560] mt-0.5">{e.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CTA Banner — full-bleed edge-to-edge */}
      <section className="w-full dharti-sidebar-bg text-white relative overflow-hidden">
        <div className="absolute -top-20 right-10 w-80 h-80 rounded-full bg-[#B7F34A]/18 blur-[90px] pointer-events-none" />
        <div className="absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-[#F59E0B]/15 blur-[90px] pointer-events-none" />
        <div className="relative w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <StatusBadge tone="lime">{tr(lang, "Ready to Launch", "शुरू करने के लिए तैयार")}</StatusBadge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              {tr(
                lang,
                "Run Every Tractor, Tool & Rupee From One Clear Screen.",
                "हर ट्रैक्टर, उपकरण और रुपये का हिसाब एक साफ़ स्क्रीन पर।"
              )}
            </h2>
            <p className="text-sm text-[#D4E7DB]">
              {tr(
                lang,
                "Create your account or jump straight into the live Indore demo dashboard — no setup required.",
                "अपना खाता बनाएं या सीधे लाइव इंदौर डेमो डैशबोर्ड खोलें — कोई सेटअप नहीं चाहिए।"
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/register" className="inline-flex items-center gap-2 h-12 px-7 rounded-2xl btn-dharti-lime text-sm font-bold">
              {tr(lang, "Create Free Account", "मुफ़्त खाता बनाएं")}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 h-12 px-6 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold backdrop-blur-xs transition-all"
            >
              {tr(lang, "Explore Demo", "डेमो देखें")}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#092719] text-white border-t border-white/10 py-8">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <DhartiLogo variant="dark-surface" size="sm" />
          <div className="flex flex-wrap justify-center gap-5 text-xs font-medium text-[#D4E7DB]">
            <Link href="/dashboard" className="hover:text-[#B7F34A] transition-colors">{tr(lang, "Dashboard", "डैशबोर्ड")}</Link>
            <Link href="/bookings" className="hover:text-[#B7F34A] transition-colors">{tr(lang, "Bookings", "बुकिंग")}</Link>
            <Link href="/equipment" className="hover:text-[#B7F34A] transition-colors">{tr(lang, "Fleet", "मशीनरी")}</Link>
            <Link href="/billing" className="hover:text-[#B7F34A] transition-colors">{tr(lang, "Billing", "बिलिंग")}</Link>
            <Link href="/login" className="hover:text-[#B7F34A] transition-colors">{tr(lang, "Sign In", "लॉगिन")}</Link>
            <Link href="/register" className="hover:text-[#B7F34A] transition-colors">{tr(lang, "Register", "रजिस्टर")}</Link>
          </div>
          <div className="text-[11px] text-[#C0EDD4]">
            {tr(lang, "Indore, MP • GST Notif. 12/2017-CT Exempt", "इंदौर, म.प्र. • GST अधिसूचना 12/2017 कर-मुक्त")}
          </div>
        </div>
      </footer>
    </div>
  );
}
