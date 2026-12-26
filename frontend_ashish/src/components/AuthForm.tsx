"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";
import { useDharti } from "@/components/DhartiProvider";
import { DhartiLogo } from "@/components/DhartiLogo";
import { roleLabel, tr } from "@/lib/i18n";
import { UserRole } from "@/lib/types";

export function AuthForm({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const router = useRouter();
  const { state, setLanguage, loginUser, registerUser } = useDharti();
  const lang = state.language;
  const hi = lang === "hi";

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [loginMethod, setLoginMethod] = useState<"password" | "otp">("password");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  const [identifier, setIdentifier] = useState("9826144000");
  const [loginPassword, setLoginPassword] = useState("password123");
  const [otp, setOtp] = useState("482910");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("Farmer");
  const [village, setVillage] = useState(state.villages[0]?.name || "Rampur");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const redirectForRole = (r: UserRole) => {
    if (r === "Mechanic") router.push("/maintenance");
    else if (r === "Operator") router.push("/operator");
    else router.push("/dashboard");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (loginMethod === "otp" && otp.trim().length < 4) {
      setError(tr(lang, "Enter a valid 6-digit OTP (demo accepts any 6 digits).", "मान्य 6 अंकों का OTP दर्ज करें।"));
      return;
    }
    const res = loginUser({
      identifier,
      password: loginPassword,
      mode: loginMethod,
    });
    if (!res.ok) {
      setError(res.error || tr(lang, "Sign in failed.", "लॉगिन विफल हुआ।"));
      return;
    }
    redirectForRole(res.user?.role || "Admin");
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (regPassword !== confirmPassword) {
      setError(tr(lang, "Passwords do not match.", "दोनों पासवर्ड मेल नहीं खाते।"));
      return;
    }
    const res = registerUser({
      name,
      phone,
      email,
      password: regPassword,
      role,
      village,
    });
    if (!res.ok) {
      setError(res.error || tr(lang, "Registration failed.", "रजिस्ट्रेशन विफल हुआ।"));
      return;
    }
    redirectForRole(role);
  };

  return (
    <div className={`min-h-screen grid lg:grid-cols-12 dharti-app-bg ${hi ? "font-hindi" : ""}`}>
      {/* Left Full-Bleed Brand Showcase */}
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
              className={`px-3 py-1 rounded-full transition-colors ${
                !hi ? "bg-[#B7F34A] text-[#0D3522]" : "text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("hi")}
              className={`px-3 py-1 rounded-full font-hindi transition-colors ${
                hi ? "bg-[#B7F34A] text-[#0D3522]" : "text-white"
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        <div className="relative space-y-6 mt-auto">
          <div className="space-y-2.5">
            <h2 className="font-display text-4xl font-bold leading-tight">
              {hi ? (
                <>
                  स्मार्ट मशीनरी। <span className="text-[#B7F34A] block">बेहतर खेती।</span>
                </>
              ) : (
                <>
                  Smart Machinery. <span className="text-[#B7F34A] block">Smarter Farming.</span>
                </>
              )}
            </h2>
            <p className="text-sm text-[#E4F5E9] max-w-md leading-relaxed">
              {tr(
                lang,
                "One modern platform connecting farmers, operators, mechanics, and fleet owners across 40 villages near Indore.",
                "इंदौर के 40 गांवों में किसानों, ऑपरेटरों, मैकेनिकों और फ्लीट मालिकों को जोड़ने वाला एक आधुनिक प्लेटफॉर्म।"
              )}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white/12 border border-white/20 p-3.5 backdrop-blur-md">
              <div className="font-display font-bold text-2xl text-[#B7F34A]">1,200+</div>
              <div className="text-[11px] text-[#E4F5E9]">{tr(lang, "Indore Farmers", "इंदौर किसान")}</div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/20 p-3.5 backdrop-blur-md">
              <div className="font-display font-bold text-2xl text-[#B7F34A]">17</div>
              <div className="text-[11px] text-[#E4F5E9]">{tr(lang, "Heavy Machines", "भारी मशीनें")}</div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/20 p-3.5 backdrop-blur-md">
              <div className="font-display font-bold text-2xl text-[#B7F34A]">0% GST</div>
              <div className="text-[11px] text-[#E4F5E9]">{tr(lang, "Exempt Agri Hire", "कर-मुक्त किराया")}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md dharti-card p-7 sm:p-8 space-y-5">
          <div className="lg:hidden flex items-center justify-between pb-1">
            <Link href="/">
              <DhartiLogo size="sm" />
            </Link>
            <div className="inline-flex bg-white border border-[#C8D4CB] rounded-full p-0.5 text-xs font-semibold">
              <button type="button" onClick={() => setLanguage("en")} className={`px-2.5 py-1 rounded-full ${!hi ? "bg-[#0F3B26] text-white" : ""}`}>EN</button>
              <button type="button" onClick={() => setLanguage("hi")} className={`px-2.5 py-1 rounded-full font-hindi ${hi ? "bg-[#0F3B26] text-white" : ""}`}>हिन्दी</button>
            </div>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[#101C2C]">
              {mode === "login" ? tr(lang, "Welcome back", "फिर से स्वागत है") : tr(lang, "Create your account", "नया खाता बनाएं")}
            </h1>
            <p className="text-sm text-[#4A5550] mt-1">
              {mode === "login"
                ? tr(lang, "Sign in with mobile, email, or OTP to access your workspace.", "मोबाइल, ईमेल या OTP से लॉगिन करें।")
                : tr(lang, "Register as a Farmer, Operator, Mechanic, or Fleet Manager.", "किसान, ऑपरेटर, मैकेनिक या प्रबंधक के रूप में रजिस्टर करें।")}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E4F5E9] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`py-2.5 rounded-lg transition-all ${
                mode === "login" ? "bg-white text-[#0F3B26] shadow-sm" : "text-[#4A5550] hover:text-[#0F3B26]"
              }`}
            >
              {tr(lang, "Sign In", "लॉगिन")}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`py-2.5 rounded-lg transition-all ${
                mode === "register" ? "bg-white text-[#0F3B26] shadow-sm" : "text-[#4A5550] hover:text-[#0F3B26]"
              }`}
            >
              {tr(lang, "Register", "रजिस्टर")}
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 px-3.5 py-2.5 text-xs font-semibold text-[#93000A]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="flex gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setLoginMethod("password")}
                  className={`px-3 py-1.5 rounded-full border transition-colors ${
                    loginMethod === "password" ? "bg-[#0F3B26] text-white border-[#0F3B26]" : "bg-white text-[#4A5550] border-[#D2DDD5]"
                  }`}
                >
                  {tr(lang, "Password", "पासवर्ड")}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMethod("otp")}
                  className={`px-3 py-1.5 rounded-full border transition-colors ${
                    loginMethod === "otp" ? "bg-[#0F3B26] text-white border-[#0F3B26]" : "bg-white text-[#4A5550] border-[#D2DDD5]"
                  }`}
                >
                  {tr(lang, "Mobile OTP", "मोबाइल OTP")}
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#4A5550]">
                  {tr(lang, "Mobile Number or Email", "मोबाइल नंबर या ईमेल")}
                </label>
                <input
                  required
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="9826144000 or admin@dhartirentals.in"
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#C8D4CB] text-sm font-medium focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/15"
                />
              </div>

              {loginMethod === "password" ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Password", "पासवर्ड")}</label>
                  <div className="relative">
                    <input
                      required
                      type={showPass ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#717973] hover:text-[#101C2C]"
                      aria-label="Toggle password"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#4A5550]">
                    {tr(lang, "6-Digit OTP (Demo)", "6 अंकों का OTP (डेमो)")}
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F7F3] border border-[#C8D4CB] text-center tracking-[0.4em] font-display font-bold text-base focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#0F3B26] hover:bg-[#0A2A1B] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {tr(lang, "Sign In to Dharti", "धरती में लॉगिन करें")}
                <ArrowRight className="w-4 h-4 text-[#B7F34A]" />
              </button>

              <div className="rounded-xl bg-[#F4F7F3] border border-[#DDE6DF] p-3 text-[11px] text-[#4A5550] space-y-1">
                <div className="font-semibold text-[#0F3B26]">
                  {tr(lang, "Quick Demo Accounts (password: ", "डेमो खाते (पासवर्ड: ")}<code>password123</code>)
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(
                    [
                      ["Admin", "9826144000"],
                      ["Operator", "9826110001"],
                      ["Mechanic", "9826120005"],
                      ["Farmer", "9826144120"],
                    ] as Array<[UserRole, string]>
                  ).map(([r, id]) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setIdentifier(id);
                        setLoginPassword("password123");
                        setError("");
                      }}
                      className="px-2 py-0.5 rounded-md bg-white border border-[#D2DDD5] hover:border-[#10B981] text-[#0F3B26] font-semibold"
                    >
                      {roleLabel(lang, r)}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Full Name", "पूरा नाम")}</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tr(lang, "e.g. Rajesh Patidar", "जैसे राजेश पाटीदार")}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Mobile Number", "मोबाइल नंबर")}</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98261XXXXX"
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Role", "भूमिका")}</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  >
                    {(["Farmer", "Operator", "Mechanic", "Admin"] as UserRole[]).map((r) => (
                      <option key={r} value={r}>{roleLabel(lang, r)}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Email Address", "ईमेल पता")}</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Village (Indore Cluster)", "गांव (इंदौर क्षेत्र)")}</label>
                  <select
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  >
                    {state.villages.map((v) => (
                      <option key={v.id} value={v.name}>
                        {hi ? v.nameHi : `${v.name} (${v.nameHi})`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Password", "पासवर्ड")}</label>
                  <input
                    required
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder={tr(lang, "Min 6 chars", "कम से कम 6 अक्षर")}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4A5550]">{tr(lang, "Confirm Password", "पासवर्ड दोहराएं")}</label>
                  <input
                    required
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={tr(lang, "Re-enter", "दोबारा लिखें")}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-white border border-[#C8D4CB] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 mt-1 rounded-xl bg-[#0F3B26] hover:bg-[#0A2A1B] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {tr(lang, "Create Account & Continue", "खाता बनाएं व आगे बढ़ें")}
                <ArrowRight className="w-4 h-4 text-[#B7F34A]" />
              </button>
            </form>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[#E6ECE7] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="text-[#006C49] hover:underline"
            >
              {mode === "login"
                ? tr(lang, "New here? Register account", "नए उपयोगकर्ता? रजिस्टर करें")
                : tr(lang, "Already have an account? Sign in", "खाता है? लॉगिन करें")}
            </button>
            <Link href="/" className="text-[#4A5550] hover:text-[#0F3B26] inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr(lang, "Home", "मुख्य पृष्ठ")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
