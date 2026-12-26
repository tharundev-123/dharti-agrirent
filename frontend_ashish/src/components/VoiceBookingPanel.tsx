"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Mic, MicOff, X } from "lucide-react";
import { formatMachineTypeLabel } from "@/lib/api";
import { tr } from "@/lib/i18n";
import { Language } from "@/lib/types";
import { parseVoiceBooking, ParsedVoiceBooking } from "@/lib/voiceParser";

export interface VoicePrefillPayload {
  parsed: ParsedVoiceBooking;
  confirmedAcres: number | null;
}

interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: SpeechRecognitionResultLike;
  }>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function unitDisplay(unit: string, lang: Language): string {
  if (lang === "hi") {
    switch (unit) {
      case "acre":
        return "एकड़";
      case "bigha":
        return "बीघा";
      case "hour":
        return "घंटा";
      case "day":
        return "दिन";
    }
  }
  return unit;
}

interface VoiceBookingPanelProps {
  lang: Language;
  onApply: (payload: VoicePrefillPayload) => void;
}

type VoiceLocale = "hi-IN" | "en-IN";

export function VoiceBookingPanel({ lang, onApply }: VoiceBookingPanelProps) {
  const [text, setText] = useState("");
  const [voiceLang, setVoiceLang] = useState<VoiceLocale>("hi-IN");
  const [confirmedAcresInput, setConfirmedAcresInput] = useState("");
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const parsed = useMemo(() => parseVoiceBooking(text), [text]);

  useEffect(() => {
    if (!parsed.needsBighaConfirmation) {
      setConfirmedAcresInput("");
    }
  }, [parsed.needsBighaConfirmation]);

  const parsedConfirmedAcres = useMemo(() => {
    if (!confirmedAcresInput.trim()) return null;
    const n = Number(confirmedAcresInput);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [confirmedAcresInput]);

  const hasAnyParsed =
    parsed.machineType !== null ||
    parsed.area !== null ||
    parsed.unit !== null ||
    parsed.date !== null ||
    Boolean(parsed.time);

  const startListening = () => {
    setMicError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechSupported(false);
      setMicError(
        tr(
          lang,
          "Speech recognition is not supported in this browser. Use the text box instead.",
          "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया नीचे टाइप करें।"
        )
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript;
        }
        setText(transcript.trim());
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setMicError(
            tr(
              lang,
              "Microphone permission denied. Allow mic access or type below.",
              "माइक की अनुमति नहीं मिली। अनुमति दें या नीचे टाइप करें।"
            )
          );
        } else if (event.error === "no-speech") {
          setMicError(
            tr(lang, "No speech detected. Try again or type below.", "आवाज़ नहीं मिली। फिर बोलें या नीचे टाइप करें।")
          );
        } else {
          setMicError(
            tr(
              lang,
              `Mic error (${event.error}). Use the typed box instead.`,
              `माइक त्रुटि (${event.error})। कृपया नीचे टाइप करें।`
            )
          );
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setMicError(
        tr(
          lang,
          "Could not start microphone. Use the typed box instead.",
          "माइक शुरू नहीं हो सका। कृपया नीचे टाइप करें।"
        )
      );
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const handleVoiceLangChange = (nextLang: VoiceLocale) => {
    if (nextLang === voiceLang) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    setMicError(null);
    setVoiceLang(nextLang);
  };

  const handleApply = () => {
    if (!hasAnyParsed) return;
    onApply({
      parsed,
      confirmedAcres: parsed.needsBighaConfirmation ? parsedConfirmedAcres : null,
    });
  };

  return (
    <div className="mb-5 dharti-card p-4 sm:p-5 space-y-3 border border-[#C8DED0]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm sm:text-base text-[#101C2C]">
            {tr(lang, "Quick Voice / Text Input", "वॉइस / टाइप इनपुट (हिंदी / English)")}
          </h2>
          <p className="text-xs text-[#414844]">
            {tr(
              lang,
              "Accepts Hindi, Hinglish, and English. Pre-fills only — staff must review and confirm.",
              "हिंदी, Hinglish और English स्वीकार्य। केवल फ़ॉर्म भरता है — पुष्टि स्टाफ़ करें।"
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-[#C1C8C2] bg-[#F5F8F2] p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Voice input language"
          >
            <button
              type="button"
              onClick={() => handleVoiceLangChange("hi-IN")}
              aria-pressed={voiceLang === "hi-IN"}
              className={`h-8 px-2.5 rounded-lg transition-colors ${
                voiceLang === "hi-IN"
                  ? "bg-white text-[#123B2A] shadow-sm"
                  : "text-[#414844] hover:text-[#101C2C]"
              }`}
            >
              हिंदी (hi-IN)
            </button>
            <button
              type="button"
              onClick={() => handleVoiceLangChange("en-IN")}
              aria-pressed={voiceLang === "en-IN"}
              className={`h-8 px-2.5 rounded-lg transition-colors ${
                voiceLang === "en-IN"
                  ? "bg-white text-[#123B2A] shadow-sm"
                  : "text-[#414844] hover:text-[#101C2C]"
              }`}
            >
              English (en-IN)
            </button>
          </div>

          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            disabled={speechSupported === false}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
              listening
                ? "bg-[#BA1A1A] text-white border-[#BA1A1A]"
                : speechSupported === false
                ? "bg-[#F3F4F6] text-[#6B7280] border-[#D1D5DB] cursor-not-allowed"
                : "bg-[#123B2A] text-white border-[#123B2A] hover:bg-[#0D3727]"
            }`}
          >
            {listening ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                {tr(lang, "Stop Mic", "रोकें")}
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" />
                {voiceLang === "hi-IN"
                  ? tr(lang, "Speak Hindi", "हिंदी बोलें")
                  : tr(lang, "Speak English", "English बोलें")}
              </>
            )}
          </button>
        </div>
      </div>

      {speechSupported === false && (
        <p className="text-xs text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B]/30 rounded-lg px-3 py-2">
          {tr(
            lang,
            "Browser does not support Web Speech API. Type Hindi, Hinglish, or English below.",
            "इस ब्राउज़र में Web Speech API उपलब्ध नहीं है। नीचे हिंदी, Hinglish या English में टाइप करें।"
          )}
        </p>
      )}

      {micError && (
        <p className="text-xs text-[#93000A] bg-[#FFDAD6] border border-[#BA1A1A]/30 rounded-lg px-3 py-2">
          {micError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setMicError(null);
            }}
            placeholder={tr(
              lang,
              'e.g. "Need a harvester for twelve acres on Monday" or "कल 3 एकड़ रोटावेटर"',
              'उदा. "कल 3 एकड़ रोटावेटर" या "Need a water pump for two days tomorrow"'
            )}
            className="w-full h-10 pl-3.5 pr-9 rounded-xl border border-[#C1C8C2] bg-white text-sm"
            aria-label="Hindi, Hinglish, or English booking input"
          />
          {text && (
            <button
              type="button"
              onClick={() => {
                setText("");
                setConfirmedAcresInput("");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#101C2C]"
              aria-label="Clear input"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleApply}
          disabled={!hasAnyParsed}
          className="h-10 px-4 rounded-xl bg-[#E4F5E9] border border-[#B7DFC5] text-[#0D3727] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#C0EDD4] disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          <Check className="w-4 h-4" />
          {tr(lang, "Pre-fill Form", "फ़ॉर्म में भरें")}
        </button>
      </div>

      {text.trim() && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-[#F5F8F2] border border-[#E4EBE5]">
              <strong>{tr(lang, "Machine:", "मशीन:")}</strong>{" "}
              {parsed.machineType
                ? formatMachineTypeLabel(parsed.machineType, lang)
                : tr(lang, "Not found", "नहीं मिला")}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#F5F8F2] border border-[#E4EBE5]">
              <strong>{tr(lang, "Area:", "रकबा/मात्रा:")}</strong>{" "}
              {parsed.area !== null ? parsed.area : tr(lang, "Not found", "नहीं मिला")}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#F5F8F2] border border-[#E4EBE5]">
              <strong>{tr(lang, "Unit:", "इकाई:")}</strong>{" "}
              {parsed.unit
                ? unitDisplay(parsed.unit, lang)
                : tr(lang, "Not found", "नहीं मिला")}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#F5F8F2] border border-[#E4EBE5] tabular-nums">
              <strong>{tr(lang, "Date:", "तिथि:")}</strong>{" "}
              {parsed.date ?? tr(lang, "Not found", "नहीं मिला")}
            </span>
          </div>

          {parsed.needsBighaConfirmation && (
            <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-xs space-y-2">
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {tr(
                    lang,
                    `Bigha detected (${parsed.area ?? "?"} bigha). Bigha-to-acre varies by area — please ask staff and enter acres manually (not auto-converted).`,
                    `बीघा मिला (${parsed.area ?? "?"} बीघा)। बीघा से एकड़ अलग-अलग क्षेत्र में बदलता है — कृपया स्वयं एकड़ लिखें (अपने आप बदला नहीं गया)।`
                  )}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="bigha-confirmed-acres"
                  className="font-semibold text-[#78350F]"
                >
                  {tr(lang, "Staff-confirmed acres (optional):", "स्टाफ़ द्वारा एकड़ (वैकल्पिक):")}
                </label>
                <input
                  id="bigha-confirmed-acres"
                  type="number"
                  min="0"
                  step="0.01"
                  value={confirmedAcresInput}
                  onChange={(e) => setConfirmedAcresInput(e.target.value)}
                  placeholder="e.g. 2.5"
                  className="w-28 h-8 px-2.5 rounded-lg border border-[#D97706]/50 bg-white text-[#101C2C] text-xs tabular-nums"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
