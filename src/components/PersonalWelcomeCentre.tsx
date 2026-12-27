"use client";

import { useMemo } from "react";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import { FancyLiveDailyStreakButton } from "@/components/DailyStreakWidget";
import { RoxIdBadge } from "@/components/RoxIdBadge";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  ArrowRight,
  CreditCard,
  Crown,
  Flame,
  Lock,
} from "lucide-react";

interface PersonalWelcomeCentreProps {
  user: any;
  points: number;
  demoMode: boolean;
  onNavigate: (tab: string) => void;
  onOpenPassport?: () => void;
  onOpenDonation?: () => void;
  canClaimDaily?: boolean;
  onClaimDaily?: () => void;
  onClaimMilestone?: (milestone: 7 | 14 | 30) => Promise<any> | void;
  isClaimingDaily?: boolean;
  unreadNotificationsCount?: number;
  currentStreak?: number;
  weekTracker?: any[];
  streakPoints?: number;
  chiefSeat?: {
    seatNumber: number;
    seatTitle: string;
    membershipCode: string;
  } | null;
}

export function PersonalWelcomeCentre({
  user,
  demoMode,
  onNavigate,
  canClaimDaily = false,
  onClaimDaily,
  onClaimMilestone,
  isClaimingDaily = false,
  currentStreak = 3,
  weekTracker,
  chiefSeat,
}: PersonalWelcomeCentreProps) {
  const { tr } = useLanguage();
  const membershipId = useMemo(() => {
    if (user?.id) {
      const num =
        typeof user.id === "number"
          ? user.id
          : parseInt(String(user.id).replace(/\D/g, "") || "1", 10);
      return `ROX-${1000 + (num % 9000)}`;
    }
    return "ROX-1001";
  }, [user?.id]);

  const firstName = (user?.name || "Builder").split(" ")[0];
  const tier = (user?.membershipTier || "free").toLowerCase();
  const isAdmin = Boolean(
    !demoMode &&
      (user?.role === "admin" ||
        user?.role === "super_admin" ||
        (user?.adminRole && user.adminRole !== "member"))
  );
  const canAccessChiefs = !demoMode && (isAdmin || tier === "pro" || tier === "core");

  return (
    <div className="flex flex-col items-center text-center gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between sm:text-left">
      {/* Left: Quiet Identity & Editorial Greeting */}
      <div className="space-y-2.5 min-w-0 w-full sm:w-auto">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <RoxIdBadge membershipId={membershipId} variant="compact" />
          <span className="h-3.5 w-px bg-slate-200 hidden sm:inline-block" />
          <MembershipTierBadge tier={tier} className="text-xs py-0.5 px-2.5" />
          {chiefSeat && (
            <button
              type="button"
              onClick={() => onNavigate(canAccessChiefs ? "chiefs" : "membership")}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition cursor-pointer ${
                canAccessChiefs
                  ? "border-amber-200 bg-amber-50/70 text-amber-900 hover:border-amber-300"
                  : "border-slate-200 bg-slate-100 text-slate-600 hover:border-purple-300"
              }`}
              title={
                canAccessChiefs
                  ? chiefSeat.seatTitle
                  : "Council of 12 Chiefs is restricted to Admin and Pro members"
              }
            >
              {canAccessChiefs ? (
                <Crown className="h-3 w-3 text-amber-600 shrink-0" />
              ) : (
                <Lock className="h-3 w-3 text-slate-500 shrink-0" />
              )}
              <span>Chief #{chiefSeat.seatNumber}</span>
            </button>
          )}
          {demoMode && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {tr("Preview")}
            </span>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-slate-950 leading-tight">
            {tr("Good to see you")}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {tr("Learning, opportunities, and community activity at a glance.")}
          </p>
        </div>
      </div>

      {/* Right: Refined Two-Action Cluster */}
      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5 shrink-0">
        {canClaimDaily && onClaimDaily ? (
          <button
            type="button"
            disabled={isClaimingDaily}
            onClick={onClaimDaily}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 hover:bg-amber-100/80 px-4 py-2 text-xs font-semibold text-amber-900 transition cursor-pointer disabled:opacity-60"
          >
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            <span>{isClaimingDaily ? tr("Checking in…") : tr("Daily check-in · +5 pts")}</span>
          </button>
        ) : (
          <FancyLiveDailyStreakButton
            variant="pill"
            currentStreak={currentStreak}
            canClaimDaily={canClaimDaily}
            onClaimDaily={onClaimDaily}
            onClaimMilestone={onClaimMilestone}
            isClaimingDaily={isClaimingDaily}
            weekTracker={weekTracker}
            demoMode={demoMode}
            onNavigate={onNavigate}
          />
        )}

        <button
          type="button"
          onClick={() => onNavigate("membership")}
          className="group inline-flex items-center gap-2 rounded-full bg-[#160731] hover:bg-purple-900 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
        >
          <CreditCard className="h-3.5 w-3.5 text-purple-200" />
          <span>{tr("Receive smart card")}</span>
          <ArrowRight className="h-3 w-3 text-purple-200 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
