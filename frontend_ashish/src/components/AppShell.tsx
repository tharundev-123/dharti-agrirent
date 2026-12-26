"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardCheck,
  ReceiptIndianRupee,
  Wrench,
  Sprout,
  BarChart3,
  Bell,
  Search,
  Plus,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useDharti } from "./DhartiProvider";
import { DhartiLogo } from "./DhartiLogo";
import { t, tr } from "@/lib/i18n";

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    authUser,
    authLoaded,
    serverLogout,
    setLanguage,
    markNotificationsRead,
  } = useDharti();
  const lang = state.language;
  const labels = t(lang);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState("");
  const userName = authUser?.name || "User";
  const userInitials = userName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!authLoaded) return;
    if (!authUser) {
      router.replace("/login");
      return;
    }
    if (authUser.role === "operator" && !pathname.startsWith("/operator")) {
      router.replace("/operator");
    } else if (
      authUser.role === "farmer" &&
      !pathname.startsWith("/bookings") &&
      !pathname.startsWith("/billing")
    ) {
      router.replace("/bookings");
    } else if (
      authUser.role === "admin" &&
      !pathname.startsWith("/dashboard") &&
      !pathname.startsWith("/farmers") &&
      !pathname.startsWith("/bookings") &&
      !pathname.startsWith("/operator") &&
      !pathname.startsWith("/billing") &&
      !pathname.startsWith("/small-tools") &&
      !pathname.startsWith("/maintenance") &&
      !pathname.startsWith("/analytics")
    ) {
      router.replace("/dashboard");
    }
  }, [authLoaded, authUser, pathname, router]);

  // Role-based sidebar links (backend also enforces 401/403).
  const navItems =
    authUser?.role === "operator"
      ? [
          { href: "/operator", label: tr(lang, "My Assigned Jobs", "मेरे कार्य"), icon: ClipboardCheck },
        ]
      : authUser?.role === "farmer"
      ? [
          { href: "/bookings", label: tr(lang, "My Bookings", "मेरी बुकिंग"), icon: CalendarCheck },
          { href: "/billing", label: tr(lang, "My Bills", "मेरे बिल"), icon: ReceiptIndianRupee },
        ]
      : [
          { href: "/dashboard", label: labels.nav.dashboard, icon: LayoutDashboard },
          { href: "/farmers", label: labels.nav.farmers, icon: Users },
          { href: "/bookings", label: labels.nav.bookings, icon: CalendarCheck },
          { href: "/operator", label: tr(lang, "Operator Job Log", "ऑपरेटर कार्य लॉग"), icon: ClipboardCheck },
          { href: "/small-tools", label: tr(lang, "Small Tools", "छोटे उपकरण"), icon: Sprout },
          { href: "/maintenance", label: tr(lang, "Maintenance", "रखरखाव"), icon: Wrench },
          { href: "/billing", label: labels.nav.billing, icon: ReceiptIndianRupee },
          { href: "/analytics", label: tr(lang, "Subsidies & EMIs", "सब्सिडी व EMI"), icon: BarChart3 },
        ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    if (q.includes("bk") || q.includes("book")) {
      router.push(`/bookings`);
    } else if (q.includes("inv") || q.includes("bill") || q.includes("pay")) {
      router.push(`/billing`);
    } else if (q.includes("job") || q.includes("log") || q.includes("meter")) {
      router.push(`/operator`);
    } else {
      router.push(`/farmers?q=${encodeURIComponent(q)}`);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full dharti-sidebar-bg text-white">
      {/* Brand Logo — click to return to Landing Page */}
      <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-white/10">
        <Link href="/" className="flex-1 min-w-0" onClick={() => setMobileOpen(false)}>
          <DhartiLogo variant="dark-surface" size="sm" className="w-full" />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 shrink-0"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 sidebar-scroll">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                active
                  ? "nav-item-active text-white font-semibold"
                  : "text-[#D4E7DB] hover:bg-white/10 hover:text-white hover:translate-x-0.5"
              }`}
            >
              <Icon className={`w-4.5 h-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110 ${active ? "text-[#B7F34A]" : ""}`} />
              <span className={`flex-1 truncate ${state.language === "hi" ? "font-hindi" : ""}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile + Logout */}
      <div className="p-3.5 border-t border-white/10">
        {authUser && (
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white/6">
            <div className="w-8 h-8 rounded-full bg-[#14B8A6] text-[#0D3522] font-bold text-xs flex items-center justify-center shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{userName}</div>
              <div className={`text-[10px] text-[#C0EDD4] truncate uppercase ${lang === "hi" ? "font-hindi" : ""}`}>
                {authUser.role} • {authUser.phone}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await serverLogout();
                router.push("/login");
              }}
              title={tr(lang, "Sign Out", "लॉगआउट")}
              className="p-1.5 rounded-lg text-[#C0EDD4] hover:text-white hover:bg-white/12 transition-colors"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen dharti-app-bg">
      {/* Fixed Desktop Sidebar — stays rock-solid full height while scrolling */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[256px] z-30 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-[260px] h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content offset for fixed sidebar on desktop */}
      <div className="flex flex-col min-h-screen min-w-0 lg:pl-[256px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 dharti-glass border-b border-[#D8E2DB] px-4 sm:px-6 h-16 flex items-center gap-3 no-print">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-[#E4F5E9] text-[#123B2A]"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#717973] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={labels.searchPlaceholder}
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-[#D4DDD6] text-sm text-[#101C2C] placeholder:text-[#717973] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20"
            />
          </form>

          <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
            {/* Live Backend Pill */}
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-[#E4F5E9] text-[#0D3727] border-[#B7DFC5]">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span>{tr(lang, "Live SQLite API", "लाइव SQLite API")}</span>
            </span>

            {/* EN / हिन्दी Toggle */}
            <div className="inline-flex items-center bg-white border border-[#C1C8C2] rounded-full p-0.5 text-xs font-semibold">
              <button
                onClick={() => setLanguage("en")}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  state.language === "en"
                    ? "bg-[#123B2A] text-white"
                    : "text-[#414844] hover:text-[#123B2A]"
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage("hi")}
                className={`px-2.5 py-1 rounded-full font-hindi transition-colors ${
                  state.language === "hi"
                    ? "bg-[#123B2A] text-white"
                    : "text-[#414844] hover:text-[#123B2A]"
                }`}
              >
                हिन्दी
              </button>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  if (!notifOpen) markNotificationsRead();
                }}
                className="relative w-9 h-9 rounded-full bg-white border border-[#C1C8C2] flex items-center justify-center text-[#123B2A] hover:bg-[#E4F5E9] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#BA1A1A] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#D8E2DB] rounded-2xl shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between px-2 pb-2 border-b border-[#EEF2EF]">
                    <span className={`text-sm font-semibold text-[#101C2C] ${lang === "hi" ? "font-hindi" : ""}`}>
                      {tr(lang, "Alerts & Updates", "अलर्ट और अपडेट")}
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#006C49] font-medium hover:underline"
                    >
                      {tr(lang, "Close", "बंद करें")}
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#EEF2EF]">
                    {state.notifications.map((n) => (
                      <div key={n.id} className="p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#101C2C]">{n.title}</span>
                          <span className="text-[10px] text-[#717973] shrink-0">{n.time}</span>
                        </div>
                        <p className="text-xs text-[#414844] mt-0.5 leading-snug">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* New Booking CTA (admin & farmer only) */}
            {authUser?.role !== "operator" && (
              <Link
                href="/bookings"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl btn-dharti-primary text-xs font-semibold"
              >
                <Plus className="w-4 h-4 text-[#B7F34A]" />
                <span>{labels.newBooking}</span>
              </Link>
            )}
          </div>
        </header>

        {/* Page Heading + Body — full-width fluid layout with smooth enter */}
        <main key={pathname} className={`flex-1 px-4 py-5 sm:px-6 lg:px-8 w-full page-enter ${lang === "hi" ? "font-hindi" : ""}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[#D8E2DB]/75">
            <div className="flex items-start gap-3">
              <div className="hidden sm:block w-1.5 self-stretch rounded-full bg-gradient-to-b from-[#0F3B26] via-[#10B981] to-[#B7F34A] shrink-0" />
              <div>
                <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#101C2C] tracking-tight leading-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#4A5550] mt-1">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {!authLoaded || !authUser ? (
            <div className="py-16 text-center text-sm text-[#414844]">
              {tr(lang, "Checking login session...", "लॉगिन जांच हो रही है...")}
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
