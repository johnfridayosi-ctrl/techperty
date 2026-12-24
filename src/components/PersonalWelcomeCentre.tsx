"use client";

import { useMemo } from "react";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import { FancyLiveDailyStreakButton } from "@/components/DailyStreakWidget";
import { RoxIdBadge } from "@/components/RoxIdBadge";
import {
  CreditCard,
  Crown,
  Flame,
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

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between pb-2">
      {/* Left: Quiet Identity & Minimal Greeting */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <RoxIdBadge membershipId={membershipId} variant="compact" />
          <MembershipTierBadge tier={tier} className="text-xs py-0.5 px-2.5" />
          {chiefSeat && (
            <button
              type="button"
              onClick={() => onNavigate("chiefs")}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:border-purple-300 transition cursor-pointer"
              title={chiefSeat.seatTitle}
            >
              <Crown className="h-3 w-3 text-purple-600 shrink-0" />
              <span>Chief #{chiefSeat.seatNumber}</span>
            </button>
          )}
          {demoMode && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
              Preview
            </span>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
            Good to see you, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Learning, opportunities, and community updates at a glance.
          </p>
        </div>
      </div>

      {/* Right: Calm Two-Action Bar */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {canClaimDaily && onClaimDaily ? (
          <button
            type="button"
            disabled={isClaimingDaily}
            onClick={onClaimDaily}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#160731] hover:bg-purple-900 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>{isClaimingDaily ? "Checking in…" : "Daily check-in · +5 pts"}</span>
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
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-purple-300 hover:text-purple-800 transition cursor-pointer"
        >
          <CreditCard className="h-3.5 w-3.5 text-purple-600" />
          <span>Smart Card</span>
        </button>
      </div>
    </div>
  );
}
