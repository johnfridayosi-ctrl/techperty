"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Flame,
  Sparkles,
  CheckCircle2,
  Clock,
  Award,
  ArrowRight,
  Zap,
  Target,
  Trophy,
  Calendar,
  Gift,
  ChevronRight,
  TrendingUp,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { playDailyClaimSound } from "@/lib/sounds";

export interface DayProgress {
  day: string;
  date: string;
  dayNumber: number;
  isToday: boolean;
  isClaimed: boolean;
  isPast: boolean;
  points: number;
}

export interface DailyStreakWidgetProps {
  currentStreak?: number;
  streakPoints?: number;
  canClaimDaily?: boolean;
  onClaimDaily?: () => Promise<any> | void;
  onClaimMilestone?: (milestone: 7 | 14 | 30) => Promise<any> | void;
  isClaimingDaily?: boolean;
  weekTracker?: DayProgress[];
  demoMode?: boolean;
  variant?: "header" | "pill" | "card";
  className?: string;
  onNavigate?: (tab: string) => void;
}

export function FancyLiveDailyStreakButton({
  currentStreak = 3,
  canClaimDaily = true,
  onClaimDaily,
  onClaimMilestone,
  isClaimingDaily = false,
  weekTracker,
  demoMode = false,
  variant = "header",
  className = "",
  onNavigate,
}: DailyStreakWidgetProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  // Fallback 7-day tracker if none provided
  const days: DayProgress[] = useMemo(() => {
    if (weekTracker && weekTracker.length === 7) return weekTracker;
    const now = new Date();
    const daysArr = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const currentDayIdx = (now.getDay() + 6) % 7; // 0=Mon, 6=Sun
    return daysArr.map((d, i) => ({
      day: d,
      date: new Date(now.getTime() + (i - currentDayIdx) * 86400000).toISOString().slice(0, 10),
      dayNumber: new Date(now.getTime() + (i - currentDayIdx) * 86400000).getDate(),
      isToday: i === currentDayIdx,
      isClaimed: i < currentDayIdx || (i === currentDayIdx && !canClaimDaily),
      isPast: i < currentDayIdx,
      points: i === 6 ? 10 : 5,
    }));
  }, [weekTracker, canClaimDaily]);

  const handleClaim = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (demoMode) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      }
      return;
    }
    if (!canClaimDaily || isClaimingDaily) return;

    try {
      if (onClaimDaily) {
        await onClaimDaily();
      } else {
        toast.success("Daily streak continued! +5 points awarded.");
      }
      playDailyClaimSound();
      setCelebrating(true);
      setTimeout(() => setCelebrating(false), 2500);
    } catch (err: any) {
      console.warn("Streak claim error:", err);
    }
  };

  // 1. Header Variant - Sleek Luxury SaaS Top Bar Pill
  if (variant === "header") {
    return (
      <>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          title="Live Daily Streak - Click to view or claim"
          className={`group relative inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-xs transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
            canClaimDaily
              ? "border-amber-300/90 bg-gradient-to-r from-amber-500/15 via-orange-500/20 to-amber-500/10 text-amber-950 hover:border-amber-400 hover:shadow-amber-500/15"
              : "border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-amber-50/50 text-slate-800 hover:border-purple-300"
          } ${className}`}
        >
          {/* Animated Glowing Flame Icon */}
          <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 text-white shadow-xs group-hover:scale-110 transition-transform">
            {canClaimDaily && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-60" />
            )}
            <Flame className="relative h-3.5 w-3.5 fill-current animate-pulse" />
          </div>

          {/* Streak count & live label */}
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold tracking-tight text-slate-950">
              {currentStreak}
            </span>
            <span className="font-medium text-slate-700 hidden sm:inline">
              Day Streak
            </span>
          </div>

          {/* Live Claim CTA / Active Indicator */}
          {canClaimDaily ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-xs font-bold text-white shadow-xs animate-pulse">
              <Zap className="h-3 w-3 fill-current" />
              <span>Claim +5</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2 py-0.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              <span className="hidden md:inline">Done</span>
            </span>
          )}
        </button>

        <DailyStreakModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          currentStreak={currentStreak}
          canClaimDaily={canClaimDaily}
          onClaimDaily={handleClaim}
          onClaimMilestone={onClaimMilestone}
          isClaimingDaily={isClaimingDaily}
          days={days}
          demoMode={demoMode}
          onNavigate={onNavigate}
        />
      </>
    );
  }

  // 2. Pill Variant - For highlight bars or overview headers
  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className={`group relative inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-xs transition-all duration-200 hover:scale-[1.02] cursor-pointer ${
          canClaimDaily
            ? "border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 text-amber-950 hover:border-amber-400 hover:shadow-md hover:shadow-amber-500/10"
            : "border-slate-200/90 bg-slate-50/60 text-slate-800 hover:border-purple-300 hover:bg-purple-50/50"
        } ${className}`}
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-xs group-hover:scale-105 transition-transform">
          <Flame className="h-3 w-3 fill-current" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-slate-900">
            {currentStreak} Day Live Streak
          </span>
          {canClaimDaily && (
            <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-xs font-bold text-white shadow-xs animate-pulse">
              +5
            </span>
          )}
        </div>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
      </button>

      <DailyStreakModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentStreak={currentStreak}
        canClaimDaily={canClaimDaily}
        onClaimDaily={handleClaim}
        onClaimMilestone={onClaimMilestone}
        isClaimingDaily={isClaimingDaily}
        days={days}
        demoMode={demoMode}
        onNavigate={onNavigate}
      />
    </>
  );
}

// 3. Dedicated Dashboard Card Variant
export function DailyStreakCard({
  currentStreak = 3,
  streakPoints,
  canClaimDaily = true,
  onClaimDaily,
  onClaimMilestone,
  isClaimingDaily = false,
  weekTracker,
  demoMode = false,
  onNavigate,
  className = "",
}: DailyStreakWidgetProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  // Fallback 7-day tracker if none provided
  const days: DayProgress[] = useMemo(() => {
    if (weekTracker && weekTracker.length === 7) return weekTracker;
    const now = new Date();
    const daysArr = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const currentDayIdx = (now.getDay() + 6) % 7;
    return daysArr.map((d, i) => ({
      day: d,
      date: new Date(now.getTime() + (i - currentDayIdx) * 86400000).toISOString().slice(0, 10),
      dayNumber: new Date(now.getTime() + (i - currentDayIdx) * 86400000).getDate(),
      isToday: i === currentDayIdx,
      isClaimed: i < currentDayIdx || (i === currentDayIdx && !canClaimDaily),
      isPast: i < currentDayIdx,
      points: i === 6 ? 10 : 5,
    }));
  }, [weekTracker, canClaimDaily]);

  const handleClaim = async () => {
    if (demoMode) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      }
      return;
    }
    if (!canClaimDaily || isClaimingDaily) return;
    try {
      if (onClaimDaily) {
        await onClaimDaily();
      } else {
        toast.success("Daily streak kept alive! +5 points awarded.");
      }
      playDailyClaimSound();
      setCelebrating(true);
      setTimeout(() => setCelebrating(false), 2500);
    } catch (err: any) {
      console.warn("Streak claim error:", err);
    }
  };

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-3xl border border-amber-200/90 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 p-5 sm:p-6 shadow-sm transition-all duration-200 hover:shadow-md hover:border-amber-300 ${className}`}
      >
        {/* Subtle decorative background ambient glow */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-amber-400/15 via-orange-400/10 to-transparent blur-2xl" />

        <div className="relative z-10 flex flex-col gap-4">
          {/* Top row: Title, Streak Badge and Modal trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/20">
                <Flame className="h-6 w-6 fill-current animate-pulse" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-amber-800">
                    Daily Check-in
                  </span>
                  <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-xs sm:text-sm font-bold px-2.5 py-0.5">
                    Live
                  </Badge>
                  {typeof streakPoints === "number" && (
                    <Badge className="bg-purple-100 text-purple-900 border-purple-200 text-xs sm:text-sm font-bold px-2.5 py-0.5">
                      +{streakPoints.toLocaleString()} pts from streaks
                    </Badge>
                  )}
                </div>
                <h3 className="mt-1 text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-950 flex flex-wrap items-center gap-2">
                  <span>{currentStreak} Day Streak!</span>
                  <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-slate-500">
                    <Flame className="h-3.5 w-3.5 text-orange-500 fill-current" />
                    Burning momentum
                  </span>
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="text-xs sm:text-sm font-semibold text-amber-800 hover:text-amber-950 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              View Streak Milestones <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>

          {/* 7-Day Streak Week Tracker */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 pt-1">
            {days.map((item, idx) => {
              const isSunday = idx === 6;
              return (
                <div
                  key={item.day}
                  className={`flex flex-col items-center justify-between rounded-2xl border p-1.5 sm:p-2.5 text-center transition-all ${
                    item.isClaimed
                      ? "border-emerald-200/80 bg-emerald-50/80 text-emerald-900 shadow-2xs"
                      : item.isToday
                      ? "border-amber-400 bg-gradient-to-b from-amber-100/90 to-orange-100/70 text-amber-950 shadow-sm ring-2 ring-amber-400/40"
                      : "border-slate-200/80 bg-white/70 text-slate-500 opacity-80"
                  }`}
                >
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                    {item.day}
                  </span>

                  <div className="my-1.5 flex h-8 w-8 items-center justify-center rounded-full transition-transform">
                    {item.isClaimed ? (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white font-bold text-xs shadow-xs">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    ) : item.isToday ? (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 text-white font-bold text-xs shadow-sm animate-pulse">
                        <Flame className="h-4 w-4 fill-current" />
                      </div>
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-400 text-xs">
                        {isSunday ? <Gift className="h-3.5 w-3.5 text-amber-600" /> : <Clock className="h-3.5 w-3.5" />}
                      </div>
                    )}
                  </div>

                  <span
                    className={`text-xs sm:text-sm font-bold ${
                      item.isClaimed
                        ? "text-emerald-700"
                        : item.isToday
                        ? "text-amber-900"
                        : isSunday
                        ? "text-amber-600 font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    +{item.points}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Bottom Action Strip: Claim CTA & Resets Info */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-amber-200/60">
            <div className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                {canClaimDaily
                  ? "Today's check-in is ready. Claim your points before midnight!"
                  : "Today's check-in claimed! Next streak claim unlocks at midnight."}
              </span>
            </div>

            {canClaimDaily ? (
              <Button
                type="button"
                disabled={isClaimingDaily}
                onClick={handleClaim}
                className="h-10 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-6 font-bold text-white shadow-md shadow-orange-500/20 hover:from-amber-600 hover:to-orange-600 cursor-pointer text-xs sm:text-sm"
              >
                <Flame className="mr-1.5 h-4 w-4 fill-current animate-pulse" />
                {isClaimingDaily ? "Claiming..." : "Claim Today's +5 Points"}
              </Button>
            ) : (
              <Badge className="w-fit bg-emerald-100 text-emerald-800 border-emerald-300 py-1.5 px-3 text-xs sm:text-sm font-semibold gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Claimed For Today (+5 Pts)
              </Badge>
            )}
          </div>
        </div>
      </div>

      <DailyStreakModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentStreak={currentStreak}
        canClaimDaily={canClaimDaily}
        onClaimDaily={handleClaim}
        onClaimMilestone={onClaimMilestone}
        isClaimingDaily={isClaimingDaily}
        days={days}
        demoMode={demoMode}
        onNavigate={onNavigate}
      />
    </>
  );
}

// 4. Detailed Modal: Live Streak Centre
function DailyStreakModal({
  isOpen,
  onClose,
  currentStreak,
  canClaimDaily,
  onClaimDaily,
  onClaimMilestone,
  isClaimingDaily,
  days,
  demoMode,
  onNavigate,
}: {
  isOpen: boolean;
  onClose: () => void;
  currentStreak: number;
  canClaimDaily: boolean;
  onClaimDaily: () => void;
  onClaimMilestone?: (milestone: 7 | 14 | 30) => Promise<any> | void;
  isClaimingDaily: boolean;
  days: DayProgress[];
  demoMode: boolean;
  onNavigate?: (tab: string) => void;
}) {
  const [claimingMilestone, setClaimingMilestone] = useState<number | null>(null);

  const handleMilestoneClaim = async (milestone: 7 | 14 | 30) => {
    if (demoMode) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      }
      return;
    }
    if (!onClaimMilestone) return;
    try {
      setClaimingMilestone(milestone);
      await onClaimMilestone(milestone);
      playDailyClaimSound();
    } catch (err: any) {
      console.warn("Milestone claim error:", err);
    } finally {
      setClaimingMilestone(null);
    }
  };
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg p-0 overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-2xl">
        {/* Gradient Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#1b0a38] via-[#2d125e] to-[#45187e] p-6 text-white text-center">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange-500/20 blur-2xl" />
          <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-purple-500/30 blur-2xl" />

          <div className="relative z-10 flex flex-col items-center">
            {/* Animated Burning Flame Hero */}
            <div className="relative mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-600 shadow-xl shadow-orange-500/30 border border-amber-300/40">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-3xl bg-orange-400 opacity-40" />
              <Flame className="relative h-10 w-10 fill-white text-white drop-shadow-md animate-pulse" />
            </div>

            <DialogTitle className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {currentStreak} Day Momentum Streak!
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs sm:text-sm text-purple-200 max-w-sm">
              Keep the fire burning! Log in daily to claim points, build habits, and unlock milestone bonuses.
            </DialogDescription>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* 7-Day Tracker Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">Current Week Progress</span>
              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                Sunday earns +10 pts <Gift className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {days.map((item, idx) => {
                const isSunday = idx === 6;
                return (
                  <div
                    key={item.day}
                    className={`flex flex-col items-center justify-between rounded-2xl border p-2 text-center transition-all ${
                      item.isClaimed
                        ? "border-emerald-300 bg-emerald-50 text-emerald-950 font-medium"
                        : item.isToday
                        ? "border-amber-400 bg-amber-50 ring-2 ring-amber-400/40 text-amber-950 font-bold"
                        : "border-slate-200 bg-slate-50/70 text-slate-400"
                    }`}
                  >
                    <span className="text-xs uppercase font-bold">{item.day}</span>
                    <div className="my-1.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold">
                      {item.isClaimed ? (
                        <span className="h-6 w-6 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : item.isToday ? (
                        <span className="h-6 w-6 rounded-full bg-amber-500 text-white flex items-center justify-center animate-pulse">
                          <Flame className="h-3.5 w-3.5 fill-current" />
                        </span>
                      ) : (
                        <span className="text-slate-400">{item.dayNumber}</span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-700">
                      +{item.points}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Claim Action Button */}
          <div className="space-y-2">
            {demoMode ? (
              <Button
                size="lg"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
                  }
                }}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 text-white font-extrabold shadow-lg shadow-orange-500/25 hover:from-amber-600 hover:to-rose-700 cursor-pointer text-sm"
              >
                <Flame className="mr-2 h-5 w-5 fill-current animate-pulse" />
                Sign In to Claim +5 Points
              </Button>
            ) : canClaimDaily ? (
              <Button
                size="lg"
                disabled={isClaimingDaily}
                onClick={onClaimDaily}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 text-white font-extrabold shadow-lg shadow-orange-500/25 hover:from-amber-600 hover:to-rose-700 cursor-pointer text-sm"
              >
                <Flame className="mr-2 h-5 w-5 fill-current animate-pulse" />
                {isClaimingDaily ? "Claiming +5 Points..." : "Claim Today's +5 Points Now"}
              </Button>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>You claimed today's check-in! Resets at midnight UTC+1.</span>
              </div>
            )}
          </div>

          {/* Milestone Bonuses Ladder */}
          <div className="space-y-2.5 pt-1 border-t border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              Streak Milestone Rewards
            </h4>

            <div className="grid gap-2 text-xs">
              {/* 7-Day Milestone */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800 font-bold text-xs">
                    7d
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Weekly Champion</div>
                    <div className="text-xs text-slate-500">7-day continuous participation</div>
                  </div>
                </div>
                {onClaimMilestone && currentStreak >= 7 ? (
                  <Button
                    size="sm"
                    disabled={claimingMilestone === 7}
                    onClick={() => handleMilestoneClaim(7)}
                    className="h-7 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3 cursor-pointer shadow-xs"
                  >
                    {claimingMilestone === 7 ? "Claiming..." : "Claim +15 Pts"}
                  </Button>
                ) : (
                  <Badge className="bg-amber-100 text-amber-800 border-0 font-bold text-xs">
                    +15 Pts Bonus
                  </Badge>
                )}
              </div>

              {/* 14-Day Milestone */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-800 font-bold text-xs">
                    14d
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Fortnight Momentum</div>
                    <div className="text-xs text-slate-500">Two weeks unbroken check-ins</div>
                  </div>
                </div>
                {onClaimMilestone && currentStreak >= 14 ? (
                  <Button
                    size="sm"
                    disabled={claimingMilestone === 14}
                    onClick={() => handleMilestoneClaim(14)}
                    className="h-7 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-3 cursor-pointer shadow-xs"
                  >
                    {claimingMilestone === 14 ? "Claiming..." : "Claim +30 Pts"}
                  </Button>
                ) : (
                  <Badge className="bg-purple-100 text-purple-800 border-0 font-bold text-xs">
                    +30 Pts Bonus
                  </Badge>
                )}
              </div>

              {/* 30-Day Milestone */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-800 font-bold text-xs">
                    30d
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Habit Master Pioneer</div>
                    <div className="text-xs text-slate-500">Monthly consecutive participation</div>
                  </div>
                </div>
                {onClaimMilestone && currentStreak >= 30 ? (
                  <Button
                    size="sm"
                    disabled={claimingMilestone === 30}
                    onClick={() => handleMilestoneClaim(30)}
                    className="h-7 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3 cursor-pointer shadow-xs"
                  >
                    {claimingMilestone === 30 ? "Claiming..." : "Claim +75 Pts"}
                  </Button>
                ) : (
                  <Badge className="bg-rose-100 text-rose-800 border-0 font-bold text-xs">
                    Exclusive Badge + 75 Pts
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Footer CTA */}
          {onNavigate && (
            <div className="pt-2 text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onClose();
                  onNavigate("missions");
                }}
                className="text-xs text-purple-700 hover:text-purple-900 font-semibold"
              >
                Complete Daily Missions for more points <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
