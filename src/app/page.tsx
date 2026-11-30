import { TrackingSearch } from "@/components/TrackingSearch";
import { Zap, Truck, Shield, Video, ExternalLink } from "lucide-react";

export default function Home() {
  return (
    <div className="w-full min-h-screen overflow-x-hidden text-[#0F172A] flex flex-col justify-between">
      {/* Top Header */}
      <header className="w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {/* Deep Navy Brand Icon Lockup */}
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#0F172A] flex items-center justify-center text-amber-400 ring-1 ring-slate-900/10 shadow-sm shrink-0">
              <Video className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>

            {/* Branding details */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-bold tracking-tight text-[#0F172A] truncate">
                  සුරංග ගමගේ
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-100/90 text-[#0F172A] border border-amber-300/80 shrink-0">
                  A/L MASS MEDIA
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                Tute Delivery Tracking &bull; mediasuranga.lk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://mediasuranga.lk"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-slate-600 hover:text-[#0F172A] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-slate-100/80 transition-colors"
            >
              <span>mediasuranga.lk</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>

            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-[#0F172A] bg-white px-3.5 py-1.5 rounded-full border border-[#CBD5E1] shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>SL Post Live System</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Hero & Search Container */}
      <main className="flex-1 max-w-4xl mx-auto px-3 sm:px-6 py-7 sm:py-14 w-full flex flex-col items-center">
        {/* Hero Title */}
        <div className="text-center space-y-3 sm:space-y-4 max-w-2xl mx-auto mb-6 sm:mb-9 px-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-sm text-[11px] font-semibold tracking-wide text-[#0F172A]">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span>MEDIA SURANGA &bull; A/L MASS MEDIA</span>
          </div>

          <h1 className="text-[1.6rem] sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
            <span className="block">ඔබේ මාසික නිබන්ධන</span>
            <span className="block mt-1">
              බෙදාහැරීමේ තත්ත්වය{" "}
              <span className="relative inline-block whitespace-nowrap after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-1 after:rounded-full after:bg-amber-400">
                පරීක්ෂා කරන්න
              </span>
            </span>
          </h1>

          <p className="text-xs sm:text-base text-slate-600 max-w-lg mx-auto font-medium leading-relaxed pt-1">
            ලියාපදිංචි දුරකථන අංකය ඇතුළත් කර ශ්‍රී ලංකා තැපැල් (SL Post) හරහා ඔබේ Tute Pack එකේ සජීවී තත්ත්වය දැනගන්න.
          </p>
        </div>

        {/* Tracking Search Component with History & Live SL Post Engine */}
        <TrackingSearch />

        {/* Service Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl mt-10 pt-6 border-t border-[#CBD5E1]/70">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-[#CBD5E1] shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-[#0F172A] text-[#FACC15] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F172A]">ක්ෂණික සෙවීම</div>
              <div className="text-[10px] text-slate-500 font-medium">Direct DB lookup</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-[#CBD5E1] shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-blue-200 text-[#0F172A] flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F172A]">Live SL Post Status</div>
              <div className="text-[10px] text-slate-500 font-medium">Real-time postal tracking</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-[#CBD5E1] shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-[#FACC15]/25 border border-[#FACC15]/50 text-[#0F172A] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F172A]">දත්ත රහස්‍යතාව</div>
              <div className="text-[10px] text-slate-500 font-medium">Masked privacy shield</div>
            </div>
          </div>
        </div>
      </main>

      {/* Public Footer */}
      <footer className="w-full border-t border-[#CBD5E1] bg-white/70 backdrop-blur-sm py-5 text-center text-xs text-slate-600">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center sm:text-left">
            <span>&copy; 2026 A/L Mass Media - Suranga Gamage. All rights reserved.</span>
            <span className="hidden sm:inline text-slate-300">&bull;</span>
            <span>Sri Lanka Post Domestic Postal Network</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Built by{" "}
            <a
              href="https://www.itsmanuth.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-[#0F172A] transition-colors underline-offset-4 hover:underline font-medium"
            >
              Thunder Storm Studio
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
