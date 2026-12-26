"use client";

import { useDharti } from "./DhartiProvider";
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from "lucide-react";

export function ToastHost() {
  const { toasts, dismissToast } = useDharti();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 no-print">
      {toasts.map((toast) => {
        const styles =
          toast.type === "error"
            ? "bg-[#FFDAD6] border-[#BA1A1A]/30 text-[#93000A]"
            : toast.type === "warning"
            ? "bg-[#FEF3C7] border-[#F59E0B]/40 text-[#92400E]"
            : toast.type === "info"
            ? "bg-[#E0F2FE] border-[#38BDF8]/40 text-[#075985]"
            : "bg-[#123B2A] border-[#10B981]/40 text-white";
        const Icon =
          toast.type === "error"
            ? XCircle
            : toast.type === "warning"
            ? AlertTriangle
            : toast.type === "info"
            ? Info
            : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium ${styles}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
