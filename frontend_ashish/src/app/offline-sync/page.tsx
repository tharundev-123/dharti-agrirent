"use client";

import { RefreshCw, Wifi, WifiOff, AlertTriangle, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useDharti } from "@/components/DhartiProvider";
import { StatusBadge } from "@/components/Badge";
import { st, tr } from "@/lib/i18n";

export default function OfflineSyncPage() {
  const { state, syncOfflineQueue, toggleOnline } = useDharti();
  const lang = state.language;
  const queuedCount = state.syncQueue.filter((q) => q.status === "Queued").length;
  const syncingCount = state.syncQueue.filter((q) => q.status === "Syncing").length;
  const conflictCount = state.syncQueue.filter((q) => q.status === "Conflict").length;

  return (
    <AppShell
      title={tr(lang, "Offline-First Sync Engine", "ऑफ़लाइन-फर्स्ट सिंक इंजन")}
      subtitle={tr(
        lang,
        `Last Sync: ${state.lastSyncedAt} • IndexedDB local resilience for zero-network villages`,
        `अंतिम सिंक: ${state.lastSyncedAt} • बिना नेटवर्क वाले गांवों के लिए स्थानीय स्टोरेज`
      )}
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={toggleOnline}
            className="h-9 px-3.5 rounded-xl bg-white border border-[#C1C8C2] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {state.isOnline ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
            {state.isOnline
              ? tr(lang, "Simulate Offline", "ऑफ़लाइन मोड आज़माएं")
              : tr(lang, "Simulate Online", "ऑनलाइन मोड चालू करें")}
          </button>
          <button
            onClick={syncOfflineQueue}
            className="h-9 px-4 rounded-xl btn-dharti-primary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${syncingCount > 0 ? "animate-spin" : ""}`} />
            {tr(lang, "Sync Now", "अभी सिंक करें")}
          </button>
        </div>
      }
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="dharti-card p-4 border-l-4 border-l-[#10B981]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0D3727]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
            {tr(lang, "Online", "ऑनलाइन")}
          </div>
          <div className="text-xs text-[#414844] mt-1">
            {state.isOnline ? tr(lang, "Cloud connected", "क्लाउड जुड़ा है") : tr(lang, "Disconnected (demo)", "डिस्कनेक्ट (डेमो)")}
          </div>
        </div>
        <div className="dharti-card p-4 border-l-4 border-l-[#F59E0B]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            {tr(lang, "Offline Mode", "ऑफ़लाइन मोड")}
          </div>
          <div className="text-xs text-[#414844] mt-1 tabular-nums">
            {tr(lang, `${queuedCount} saved in IndexedDB`, `${queuedCount} स्थानीय रूप से सहेजे गए`)}
          </div>
        </div>
        <div className="dharti-card p-4 border-l-4 border-l-[#38BDF8]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#075985]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
            {tr(lang, "Syncing", "सिंक हो रहा है")}
          </div>
          <div className="text-xs text-[#414844] mt-1 tabular-nums">
            {tr(lang, `Uploading ${syncingCount} items`, `${syncingCount} आइटम अपलोड हो रहे हैं`)}
          </div>
        </div>
        <div className="dharti-card p-4 border-l-4 border-l-[#BA1A1A]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#93000A]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#BA1A1A]" />
            {tr(lang, "Conflict / Error", "विवाद / त्रुटि")}
          </div>
          <div className="text-xs text-[#414844] mt-1 tabular-nums">
            {tr(lang, `${conflictCount} conflicts`, `${conflictCount} विवाद`)}
          </div>
        </div>
      </div>

      <div className="dharti-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[#101C2C]">
            {tr(lang, "Pending Local Records (IndexedDB)", "लंबित स्थानीय रिकॉर्ड (IndexedDB)")}
          </h2>
          <StatusBadge tone={queuedCount > 0 ? "amber" : "emerald"}>
            {queuedCount > 0 ? tr(lang, "Ready to Sync", "सिंक के लिए तैयार") : tr(lang, "All Synced", "सभी सिंक पूर्ण")}
          </StatusBadge>
        </div>

        <div className="divide-y divide-[#EEF2EF]">
          {state.syncQueue.map((item) => (
            <div key={item.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#101C2C] flex items-center gap-2">
                  {item.status === "Synced" && <CheckCircle2 className="w-4 h-4 text-[#10B981]" />}
                  {item.status === "Conflict" && <AlertTriangle className="w-4 h-4 text-[#BA1A1A]" />}
                  {item.title}
                </div>
                <div className="text-xs text-[#414844] mt-0.5">{item.detail}</div>
                <div className="text-[11px] text-[#717973] mt-0.5">
                  {tr(lang, "Operator:", "ऑपरेटर:")} {item.operator} • {item.timestamp}
                </div>
              </div>
              <StatusBadge
                tone={
                  item.status === "Synced"
                    ? "emerald"
                    : item.status === "Syncing"
                    ? "sky"
                    : item.status === "Conflict"
                    ? "danger"
                    : "amber"
                }
              >
                {st(lang, item.status)}
              </StatusBadge>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
