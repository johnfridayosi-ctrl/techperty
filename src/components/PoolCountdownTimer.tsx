"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

// Target launch: 34 days from Dec 26, 2026 -> Jan 29, 2027 07:15:00 WAT (+01:00)
const POOL_TARGET_TIMESTAMP = new Date("2027-01-29T07:15:00+01:00").getTime();

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

function getCountdownParts(nowMs: number): CountdownParts {
  const diff = Math.max(0, POOL_TARGET_TIMESTAMP - nowMs);
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isLive: false };
}

const pad2 = (n: number) => String(n).padStart(2, "0");

export function PoolCountdownTimer() {
  const { tr } = useLanguage();
  const [timeLeft, setTimeLeft] = useState<CountdownParts>({
    days: 34,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isLive: false,
  });

  useEffect(() => {
    const sync = () => setTimeLeft(getCountdownParts(Date.now()));
    sync();
    const timer = setInterval(sync, 1000);
    return () => clearInterval(timer);
  }, []);

  if (timeLeft.isLive) {
    return (
      <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>{tr("Utility asset co-ownership pool is now open")}</span>
      </div>
    );
  }

  const units = [
    { value: pad2(timeLeft.days), label: "Days" },
    { value: pad2(timeLeft.hours), label: "Hrs" },
    { value: pad2(timeLeft.minutes), label: "Min" },
    { value: pad2(timeLeft.seconds), label: "Sec" },
  ];

  return (
    <div className="mt-6 max-w-md rounded-2xl border border-purple-200/80 bg-white/95 p-3.5 sm:px-4 sm:py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-600" />
        </span>
        <Clock className="h-3.5 w-3.5 text-purple-600 shrink-0" />
        <span>{tr("Next utility asset co-ownership pool opens in")}</span>
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {units.map((u) => (
          <div
            key={u.label}
            className="flex flex-col items-center justify-center rounded-xl border border-purple-100 bg-[#160731] px-2 py-2 text-white"
          >
            <span className="text-lg sm:text-xl font-bold tracking-tight tabular-nums leading-none">
              {u.value}
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-purple-200">
              {tr(u.label)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
