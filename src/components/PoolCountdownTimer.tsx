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
      <div className="mt-5 mx-auto lg:mx-0 inline-flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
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
    <div className="mt-6 mx-auto lg:mx-0 w-full max-w-md overflow-visible rounded-2xl border border-purple-200/80 bg-white/95 p-3.5 sm:px-4 sm:py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-center lg:justify-start gap-2 text-xs font-semibold text-slate-700 text-center lg:text-left">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-600" />
        </span>
        <Clock className="h-3.5 w-3.5 text-purple-600 shrink-0" />
        <span>{tr("Next utility asset co-ownership pool opens in")}</span>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 overflow-visible">
        {units.map((u) => (
          <div
            key={u.label}
            className="relative flex flex-col items-center justify-center rounded-xl border border-purple-100 bg-[#160731] px-2 py-2 text-white"
          >
            {u.label === "Days" && (
              <svg
                viewBox="0 0 64 52"
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 -left-2 z-10 h-9 w-11 -rotate-12 drop-shadow-[0_2px_4px_rgba(15,23,42,0.35)]"
              >
                <defs>
                  <linearGradient id="santa-cap-red" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="60%" stopColor="#dc2626" />
                    <stop offset="100%" stopColor="#991b1b" />
                  </linearGradient>
                </defs>
                {/* Red conical cap body drooping toward the right */}
                <path
                  d="M14 35 C16 18, 28 7, 41 11 C49 13, 53 19, 53 24 C46 21, 44 27, 47 35 Z"
                  fill="url(#santa-cap-red)"
                  stroke="#991b1b"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                {/* Soft inner highlight */}
                <path
                  d="M21 31 C22 20, 29 13, 38 14"
                  fill="none"
                  stroke="#fca5a5"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.55"
                />
                {/* Fluffy white pom-pom */}
                <circle
                  cx="53.5"
                  cy="24.5"
                  r="5.5"
                  fill="#ffffff"
                  stroke="#e2e8f0"
                  strokeWidth="1.2"
                />
                {/* Fluffy white fur brim */}
                <rect
                  x="9"
                  y="32"
                  width="42"
                  height="11.5"
                  rx="5.75"
                  fill="#ffffff"
                  stroke="#e2e8f0"
                  strokeWidth="1.2"
                />
              </svg>
            )}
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
