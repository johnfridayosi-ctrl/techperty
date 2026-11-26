"use client";

import { useMemo } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import { FancyLiveDailyStreakButton } from "@/components/DailyStreakWidget";
import {
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Compass,
  CreditCard,
  ExternalLink,
  Flame,
  Globe,
  Headphones,
  Heart,
  IdCard,
  MapPin,
  Megaphone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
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
  isClaimingDaily?: boolean;
  unreadNotificationsCount?: number;
  currentStreak?: number;
  weekTracker?: any[];
}

export function PersonalWelcomeCentre({
  user,
  points,
  demoMode,
  onNavigate,
  onOpenPassport,
  onOpenDonation,
  canClaimDaily = false,
  onClaimDaily,
  isClaimingDaily = false,
  unreadNotificationsCount = 2,
  currentStreak = 3,
  weekTracker,
}: PersonalWelcomeCentreProps) {
  // Format membership ID e.g. ROX-1001 or ROX-MEMBER
  const membershipId = useMemo(() => {
    if (user?.id) {
      const num = typeof user.id === "number" ? user.id : parseInt(String(user.id).replace(/\D/g, "") || "1", 10);
      return `ROX-${1000 + (num % 9000)}`;
    }
    return "ROX-1001";
  }, [user?.id]);

  const firstName = (user?.name || "Builder").split(" ")[0];
  const tier = (user?.membershipTier || "free").toLowerCase();

  // Time-of-day greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const initials = (user?.name || "R")
    .split(" ")
    .map((part: string) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-white p-6 sm:p-8 shadow-sm transition-all duration-200 hover:shadow-md hover:border-purple-300">
      {/* Subtle decorative purple/cyan ambient mesh */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gradient-to-br from-purple-500/10 via-fuchsia-400/5 to-cyan-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-gradient-to-tr from-violet-600/5 via-purple-300/10 to-transparent blur-2xl" />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        {/* Left side: Member details, greeting and main headline */}
        <div className="space-y-4 max-w-3xl">
          {/* Top meta strip */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Membership ID Pill */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50/70 px-3 py-1 text-xs font-semibold text-purple-900 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-purple-600" />
              <span className="tracking-wider uppercase font-mono">{membershipId}</span>
            </span>

            {/* Tier Badge */}
            <MembershipTierBadge tier={tier} className="text-xs py-0.5 px-3" />

            {/* Active Platform Status */}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Verified Active Member
            </span>

            {demoMode && (
              <span className="inline-flex items-center rounded-full bg-amber-100/90 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                Preview Mode
              </span>
            )}
          </div>

          {/* Main Headline & Greeting */}
          <div>
            <div className="text-sm font-medium text-purple-700/90 flex items-center gap-2">
              <span>{greeting}, {firstName} 👋</span>
              <span className="inline-block h-1 w-1 rounded-full bg-purple-300" />
              <span className="text-slate-500 text-xs">Ecosystem Overview</span>
            </div>

            <h1 className="mt-1 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-950 leading-[1.18]">
              "Your next opportunity could be one comment away."
            </h1>

            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-600 max-w-2xl">
              Welcome to your Techperty Member HQ. Connect with fellow founders and professionals, explore verified utility opportunities, and level up your skills in our shared digital economy.
            </p>
          </div>

          {/* Member Highlight Stats Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate("rewards")}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-1.5 font-medium transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-900 cursor-pointer"
            >
              <Award className="h-4 w-4 text-purple-600" />
              <span>{points.toLocaleString()} points</span>
            </button>
            {/* Fancy Live-Daily Streak Pill */}
            <FancyLiveDailyStreakButton
              variant="pill"
              currentStreak={currentStreak}
              canClaimDaily={canClaimDaily}
              onClaimDaily={onClaimDaily}
              isClaimingDaily={isClaimingDaily}
              weekTracker={weekTracker}
              demoMode={demoMode}
              onNavigate={onNavigate}
            />
            <button
              type="button"
              onClick={() => onNavigate("opportunities")}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-1.5 font-medium transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-950 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-emerald-600" />
              <span>Radar: 5+ Opportunities</span>
            </button>
          </div>
        </div>

        {/* Right side: Smart Card & Passport Action Card & Quick CTAs */}
        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[250px] shrink-0">
          {/* Official Smart Membership Card & Digital Passport */}
          <button
            type="button"
            onClick={() => onNavigate("membership")}
            className="group relative flex items-center justify-between gap-3.5 rounded-2xl border border-purple-200/90 bg-gradient-to-br from-[#1b0a38] via-[#240d4c] to-[#36136e] p-4 text-left text-white shadow-md shadow-purple-950/20 transition-all hover:scale-[1.01] hover:shadow-lg hover:border-purple-300 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-800/60 border border-purple-400/30 text-purple-200 group-hover:scale-105 transition-transform shadow-xs">
                <CreditCard className="h-5 w-5 text-purple-200" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                  <span>Smart Member Card</span>
                  <span className="rounded-full bg-cyan-400/20 text-cyan-200 border border-cyan-400/30 px-1.5 py-0.2 text-[9px] font-mono">
                    ₦2,080
                  </span>
                </div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  Card & Digital Passport
                  <ChevronRight className="h-4 w-4 text-purple-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-[11px] text-purple-200/80">
                  In Membership & Billing · NFC + Pass
                </div>
              </div>
            </div>
            <QrCode className="h-5 w-5 text-cyan-300/80 shrink-0" />
          </button>

          {/* Quick Action Button Group */}
          <div className="flex flex-wrap sm:flex-nowrap lg:flex-wrap gap-2">
            {canClaimDaily && onClaimDaily && (
              <Button
                size="sm"
                disabled={isClaimingDaily}
                onClick={onClaimDaily}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-3 py-2 text-xs font-bold text-white shadow-sm ring-1 ring-amber-400/40 animate-pulse hover:brightness-110 cursor-pointer"
              >
                <Flame className="mr-1.5 h-3.5 w-3.5 fill-current" />
                {isClaimingDaily ? "Claiming..." : "Claim +5 Pts"}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate("notifications")}
              className="relative flex-1 rounded-xl border-purple-200 hover:bg-purple-50 hover:text-purple-900 text-xs font-semibold"
            >
              <Bell className="mr-1.5 h-3.5 w-3.5 text-purple-600" />
              Notifications
              {unreadNotificationsCount > 0 && (
                <span className="ml-1.5 rounded-full bg-purple-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {unreadNotificationsCount}
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate("contact")}
              className="flex-1 rounded-xl border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              <Headphones className="mr-1.5 h-3.5 w-3.5 text-slate-500" />
              Helpdesk
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
