"use client";

import { Heart, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";

export function CharityDonationBox({
  onOpenDonation,
  className = "",
}: {
  onOpenDonation: () => void;
  className?: string;
}) {
  const { tr } = useLanguage();
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-rose-200/90 bg-gradient-to-r from-rose-50/70 via-white to-amber-50/50 p-4 sm:p-5 shadow-sm transition-all hover:shadow-md ${className}`}
    >
      <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left justify-between gap-4">
        <div className="flex flex-col items-center sm:flex-row sm:items-start gap-3.5">
          <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 shadow-sm">
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <Heart className="h-4 w-4 fill-current text-rose-600 animate-pulse" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="text-xs font-bold text-slate-900 tracking-tight">
                {tr("Sponsor Community Tech Access")}
              </span>
              <Badge className="border-0 bg-rose-100/90 text-rose-800 text-xs font-semibold py-0.5 px-2.5">
                {tr("100% Transparent Impact")}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
              {tr("Empower underrepresented youth, developer laptops & community solar initiatives. Any donation amount at all is welcomed.")}
            </p>
          </div>
        </div>

        {/* Animated Donate Button */}
        <div className="shrink-0 self-center">
          <button
            type="button"
            onClick={onOpenDonation}
            className="group relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-600 via-rose-500 to-orange-500 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition-all duration-300 hover:scale-[1.04] hover:shadow-lg hover:shadow-rose-500/35 active:scale-[0.98] overflow-hidden cursor-pointer"
          >
            {/* Subtle light sweep reflection */}
            <span className="absolute inset-0 w-1/2 h-full bg-white/20 skew-x-12 -translate-x-full group-hover:translate-x-[300%] transition-transform duration-1000 ease-out pointer-events-none" />

            <Heart className="h-3.5 w-3.5 fill-current text-white animate-bounce group-hover:scale-125 transition-transform" />
            <span>{tr("EMpower")}</span>
            <ArrowRight className="h-3 w-3 opacity-80 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
