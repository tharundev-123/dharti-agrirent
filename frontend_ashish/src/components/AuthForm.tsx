"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useDharti } from "@/components/DhartiProvider";
import { DhartiLogo } from "@/components/DhartiLogo";
import { api, ApiError, AuthRole } from "@/lib/api";
import { tr } from "@/lib/i18n";

function homeForRole(role: AuthRole): string {
  if (role === "operator") return "/operator";
  if (role === "farmer") return "/bookings";
  return "/dashboard";
}

const ROLE_OPTIONS: Array<{ value: AuthRole; en: string; hi: string }> = [
  { value: "farmer", en: "Farmer", hi: "किसान" },
  { value: "operator", en: "Operator", hi: "ऑपरेटर" },
  { value: "admin", en: "Admin", hi: "एडमिन" },
];

export function AuthForm({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const router = useRouter();
  const { state, setLanguage, setAuthUser, notify } = useDharti();
  const lang = state.language;
  const hi = lang === "hi";

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [role, setRole] = useState<AuthRole>("farmer");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pendingMessage, setPendingMessage] = useState("");

  // Login state (no pre-filled credentials or demo accounts)
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // Registration state
  const [name, setName] = useState("");
  const [village, setVillage] = useState(state.villages[0]?.name || "Rau");
  const [acres, setAcres] = useState("");
  const [crop, setCrop] = useState("Soybean");
  const [locationNote, setLocationNote] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPendingMessage("");
    setSubmitting(true);
    try {
      const res = await api.login({ phone: phone.trim(), password, role });
      setAuthUser(res.user);
      notify(tr(lang, `Welcome, ${res.user.name}!`, `स्वागत है, ${res.user.name}!`), "success");
      router.push(homeForRole(res.user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPendingMessage("");
    if (regPassword !== confirmPassword) {
      setError(tr(lang, "Passwords do not match.", "दोनों पासवर्ड मेल नहीं खाते।"));
      return;
    }

    const payload: Parameters<typeof api.registerUser>[0] = {
      role,
      name: name.trim(),
      phone: phone.trim(),
      password: regPassword,
    };

    if (role === "farmer") {
      const acresNum = Number(acres);
      if (!Number.isFinite(acresNum) || acresNum <= 0) {
        setError(tr(lang, "Enter a valid field size in acres.", "सही रकबा (एकड़) दर्ज करें।"));
        return;
      }
      payload.village = village.trim();
      payload.field = {
        acres: acresNum,
        crop: crop.trim(),
        location_note: locationNote.trim() || null,
      };
    }

    setSubmitting(true);
    try {
      const res = await api.registerUser(payload);
      if (role === "farmer" && res.user.status === "approved") {
        setAuthUser(res.user);
        notify(tr(lang, "Farmer account created!", "किसान खाता बन गया!"), "success");
        router.push("/bookings");
      } else {
        setPendingMessage(
          tr(
            lang,
            "Waiting for admin approval. You can log in once an existing admin approves your account.",
            "एडमिन की मंज़ूरी की प्रतीक्षा है। मंज़ूरी के बाद आप लॉगिन कर पाएंगे।"
          )
        );
        setName("");
        setRegPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen grid lg:grid-cols-12 dharti-app-bg ${hi ? "font-hindi" : ""}`}>
      <div className="hidden lg:flex lg:col-span-6 flex-col justify-between text-white p-10 xl:p-12 relative overflow-hidden">
        <img
          src="/images/hero-tractor.png"
          alt="Dharti tractor in morning sunlight"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(160deg, rgba(7,34,21,0.88) 0%, rgba(11,58,36,0.68) 52%, rgba(7,34,21,0.92) 100%)",
          }}
        />
        <div className="relative flex items-center justify-between">
          <Link href="/">
            <DhartiLogo variant="dark-surface" size="md" />
          </Link>
          <div className="inline-flex bg-white/15 backdrop-blur-md rounded-full p-0.5 text-xs font-semibold border border-white/20">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-3 py-1 rounded-full ${!hi ? "bg-[#B7F34A] text-[#0D3522]" : "text-white"}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("hi")}
              className={`px-3 py-1 rounded-full font-hindi ${hi ? "bg-[#B7F34A] text-[#0D3522]" : "text-white"}`}
            >
              हिन्दी
            </button>
          </div>
        </div>
        <div className="relative space-y-3 mt-auto">
          <h2 className="font-display text-4xl font-bold leading-tight">
            {hi ? (
              <>स्मार्ट मशीनरी। <span className="text-[#B7F34A] block">बेहतर खेती।</span></>
            ) : (
              <>Smart Machinery. <span className="text-[#B7F34A] block">Smarter Farming.</span></>
            )}
          </h2>
          <p className="text-sm text-[#E4F5E9] max-w-md leading-relaxed">
            {tr(
              lang,
              "Farmers get instant access. Operator and Admin accounts stay pending until an existing Admin approves them.",
              "किसान तुरंत उपयोग कर सकते हैं। ऑपरेटर और एडमिन खाते एडमिन की मंज़ूरी के बाद सक्रिय होते हैं।"
            )}
          </p>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md dharti-card p-7 sm:p-8 space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#101C2C]">
              {mode === "login"
                ? tr(lang, "Sign in to Dharti", "धरती में लॉगिन करें")
                : tr(lang, "Create Account", "नया खाता बनाएं")}
            </h1>
            <p className="text-xs text-[#4A5550] mt-1">
              {mode === "login"
                ? tr(lang, "Select your role, then enter phone and password.", "अपनी भूमिका चुनें, फिर नंबर और पासवर्ड दर्ज करें।")
                : role === "farmer"
                ? tr(lang, "Farmer accounts are active immediately.", "किसान खाता तुरंत सक्रिय हो जाता है।")
                : tr(lang, "Operator and Admin accounts require admin approval.", "ऑपरेटर और एडमिन खातों के लिए एडमिन मंज़ूरी ज़रूरी है।")}
            </p>
          </div>

          <div className="grid grid-cols-2 bg-[#EEF3EE] rounded-xl p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setPendingMessage("");
              }}
              className={`py-2 rounded-lg transition-colors ${mode === "login" ? "bg-white text-[#0F3B26] shadow-xs" : "text-[#4A5550]"}`}
            >
              {tr(lang, "Sign In", "लॉगिन")}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setPendingMessage("");
              }}
              className={`py-2 rounded-lg transition-colors ${mode === "register" ? "bg-white text-[#0F3B26] shadow-xs" : "text-[#4A5550]"}`}
            >
              {tr(lang, "Register", "रजिस्टर")}
            </button>
          </div>

          {/* Role selector for BOTH Login and Register */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#4A5550]">
              {tr(lang, "Role", "भूमिका")}
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setRole(opt.value);
                    setError("");
                    setPendingMessage("");
                  }}
                  className={`py-2 rounded-xl border transition-colors ${
                    role === opt.value
                      ? "bg-[#E4F5E9] border-[#0F3B26] text-[#0F3B26]"
                      : "bg-white border-[#C8D4CB] text-[#4A5550] hover:border-[#10B981]"
                  }`}
                >
                  {lang === "hi" ? opt.hi : opt.en}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {pendingMessage && (
            <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-xs font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{pendingMessage}</span>
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#4A5550]">
                  {tr(lang, "Phone Number", "मोबाइल नंबर")}
                </label>
                <input
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={tr(lang, "10-digit mobile number", "10 अंकों का मोबाइल नंबर")}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#4A5550]">
                  {tr(lang, "Password", "पासवर्ड")}
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tr(lang, "Enter your password", "अपना पासवर्ड दर्ज करें")}
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#717973]"
                    aria-label="Toggle password"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#0F3B26] hover:bg-[#0A2A1B] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{tr(lang, `Sign In as ${role}`, `${role} के रूप में लॉगिन करें`)}</span>
                <ArrowRight className="w-4 h-4 text-[#B7F34A]" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#4A5550]">
                    {tr(lang, "Full Name", "पूरा नाम")}
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                  />
                </div>
                <div className={role === "farmer" ? "" : "col-span-2"}>
                  <label className="text-xs font-semibold text-[#4A5550]">
                    {tr(lang, "Phone", "मोबाइल नंबर")}
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10 digits"
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                  />
                </div>

                {role === "farmer" && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-[#4A5550]">
                        {tr(lang, "Village", "गांव")}
                      </label>
                      <input
                        required
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#4A5550]">
                        {tr(lang, "Field Size (Acres)", "खेत का रकबा (एकड़)")}
                      </label>
                      <input
                        required
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={acres}
                        onChange={(e) => setAcres(e.target.value)}
                        className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#4A5550]">
                        {tr(lang, "Crop", "फसल")}
                      </label>
                      <input
                        required
                        value={crop}
                        onChange={(e) => setCrop(e.target.value)}
                        className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-[#4A5550]">
                        {tr(lang, "Field Location Note (optional)", "खेत का पता (वैकल्पिक)")}
                      </label>
                      <input
                        value={locationNote}
                        onChange={(e) => setLocationNote(e.target.value)}
                        className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="text-xs font-semibold text-[#4A5550]">
                    {tr(lang, "Password (min 6)", "पासवर्ड (कम से कम 6)")}
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4A5550]">
                    {tr(lang, "Confirm Password", "पासवर्ड दोबारा लिखें")}
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#0F3B26] hover:bg-[#0A2A1B] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>
                  {role === "farmer"
                    ? tr(lang, "Create Farmer Account", "किसान खाता बनाएं")
                    : tr(lang, `Request ${role} Account`, `${role} खाता अनुरोध भेजें`)}
                </span>
                <ArrowRight className="w-4 h-4 text-[#B7F34A]" />
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-[#E4EBE5] text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006C49] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr(lang, "Back to home", "होम पेज पर वापस जाएं")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
