"use client";

import React, { useState, useTransition } from "react";
import { searchParcelAction, ParcelSearchResult } from "@/app/actions/tracking";
import { ParcelCard } from "@/components/ParcelCard";
import confetti from "canvas-confetti";
import {
  Search,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Clock,
} from "lucide-react";

const PHONE_1 = "0789094047";
const PHONE_1_INTL = "94789094047";
const PHONE_2 = "0710161699";
const PHONE_2_INTL = "94710161699";

export function TrackingSearch() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [results, setResults] = useState<ParcelSearchResult[] | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = phoneNumber.trim();
    if (!query) return;

    setErrorMsg(null);
    setHasSearched(false);

    startTransition(async () => {
      const res = await searchParcelAction(query);
      setHasSearched(true);

      if (!res.success) {
        setErrorMsg(res.error || "සොයාගැනීමේදී දෝෂයක් සිදුවිය.");
        setResults([]);
      } else {
        const found = res.data || [];
        setResults(found);
        if (found.length > 0) {
          try {
            confetti({
              particleCount: 65,
              spread: 55,
              origin: { y: 0.7 },
              colors: ["#FACC15", "#EAB308", "#0F172A", "#1E3A8A"],
            });
          } catch {
            // fallback
          }
        }
      }
    });
  };

  const whatsappText = encodeURIComponent("මගේ A/L Media Tute එක ගැන දැනගැනීමට අවශ්යයි");

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 px-0.5 sm:px-1">
      {/* Search Input Box */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-7 shadow-xl shadow-sky-900/5">
        <form onSubmit={handleSearch} className="space-y-3.5">
          <label
            htmlFor="phone-search-input"
            className="block text-xs sm:text-sm font-semibold text-[#0F172A]"
          >
            දුරකථන අංකය (Mobile Number)
          </label>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 sm:px-3 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20 transition-all">
            {/* Country Flag Badge */}
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] sm:text-xs font-bold text-[#0F172A] select-none shrink-0 shadow-2xs">
              <span className="text-sm">🇱🇰</span>
              <span>+94</span>
            </div>

            <input
              id="phone-search-input"
              type="tel"
              inputMode="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="ඔබගේ දුරකථන අංකය ඇතුළත් කරන්න (උදා: 071XXXXXXX)"
              className="w-full h-12 sm:h-13 bg-transparent text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none tabular-nums min-w-0"
              autoComplete="tel"
              required
            />

            {phoneNumber && (
              <button
                type="button"
                onClick={() => setPhoneNumber("")}
                className="text-xs font-semibold text-slate-400 hover:text-[#0F172A] px-1.5 py-1 cursor-pointer shrink-0"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 px-0.5">
            <span>සම්පූර්ණ අංකය හෝ අවසන් අංක 4-9 ඇතුළත් කරන්න</span>
            <span className="font-mono text-slate-400 tabular-nums">උදා: 0789094047</span>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full mt-1 py-3.5 px-5 bg-[#0F172A] hover:bg-[#1E3A8A] text-white font-semibold rounded-xl shadow-md shadow-slate-900/15 active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 text-sm sm:text-base min-h-[50px] touch-manipulation cursor-pointer"
          >
            {isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-amber-400 rounded-full animate-spin shrink-0" />
                <span>පාර්සලය සොයමින් පවතී...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
                <span>Tute එක පරීක්ෂා කරන්න (Track Parcel)</span>
                <ArrowRight className="w-4 h-4 ml-0.5 shrink-0" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Error Message Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-300 flex items-start gap-2.5 text-red-800 text-xs sm:text-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <div className="font-medium">{errorMsg}</div>
        </div>
      )}

      {/* Results Area */}
      {hasSearched && results && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>හමුවූ නිබන්ධන පාර්සල් ({results.length})</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-medium">
              පසුගිය මාස 3 ඉතිහාසය
            </span>
          </div>

          {/* Cards List: Top one is latest and default expanded, older ones collapsed */}
          <div className="space-y-3">
            {results.map((parcel, idx) => (
              <ParcelCard
                key={`${parcel.tracking_code}-${idx}`}
                parcel={parcel}
                isLatest={idx === 0}
                index={idx}
              />
            ))}
          </div>
        </div>
      )}

      {/* Fallback Card When Not Found (WhatsApp Only - NO Voice Call Buttons) */}
      {hasSearched && results && results.length === 0 && (
        <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-tight">
                පාර්සලය තවම සොයාගත නොහැකි විය
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 font-medium">
                ඔබගේ පාර්සලය තවම Delivery එකට භාරදී නොමැත. කරුණාකර පහත අංකවලට WhatsApp පණිවිඩයක් යොමුකර විමසන්න.
              </p>
            </div>
          </div>

          {/* WhatsApp Only Action Buttons (Calls Removed completely) */}
          <div className="space-y-2.5 pt-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              පන්ති කාර්යාලයීය WhatsApp සහාය (WhatsApp Support Only):
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* WhatsApp Button 1 */}
              <a
                href={`https://wa.me/${PHONE_1_INTL}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-xl text-xs sm:text-sm flex items-center justify-between shadow-sm transition-colors min-h-[48px] touch-manipulation"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageCircle className="w-4 h-4 fill-white shrink-0" />
                  <span className="truncate">WhatsApp විමසීම් (Admin 1)</span>
                </div>
                <span className="font-mono text-[11px] opacity-95 tabular-nums shrink-0 ml-2">
                  {PHONE_1}
                </span>
              </a>

              {/* WhatsApp Button 2 */}
              <a
                href={`https://wa.me/${PHONE_2_INTL}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-xl text-xs sm:text-sm flex items-center justify-between shadow-sm transition-colors min-h-[48px] touch-manipulation"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageCircle className="w-4 h-4 fill-white shrink-0" />
                  <span className="truncate">WhatsApp විමසීම් (Admin 2)</span>
                </div>
                <span className="font-mono text-[11px] opacity-95 tabular-nums shrink-0 ml-2">
                  {PHONE_2}
                </span>
              </a>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 text-center pt-3 border-t border-slate-200/80">
            * පාර්සල් විස්තර දිනපතා සවස තැපැල් කාර්යාලයට භාරදුන් පසු නවතම කාණ්ඩ සමඟ යාවත්කාලීන වේ.
          </div>
        </div>
      )}

      {/* Security & Privacy Notice */}
      <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 text-center px-2">
        <ShieldCheck className="w-3.5 h-3.5 text-[#0F172A] shrink-0" />
        <span>Masked Student Privacy &bull; Zero Public Scraping</span>
      </div>
    </div>
  );
}
