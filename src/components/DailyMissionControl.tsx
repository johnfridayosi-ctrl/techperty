"use client";

import { useState, useMemo, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { playDailyClaimSound } from "@/lib/sounds";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Flame,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  Zap,
} from "lucide-react";

export interface Mission {
  id: string;
  category: "today" | "weekly" | "community" | "learning" | "referral" | "campaigns";
  categoryLabel: string;
  title: string;
  instructions: string;
  points: number;
  difficulty: "Starter" | "Intermediate" | "Advanced";
  expiryText: string;
  completionCriteria: string;
  actionLabel: string;
  actionTab?: string;
}

const MISSIONS_CATALOG: Mission[] = [
  // Today's Missions
  {
    id: "m_daily_login",
    category: "today",
    categoryLabel: "Today's Missions",
    title: "Daily Ecosystem Check-in",
    instructions: "Sign into your Dashboard, review trending announcements, and verify your account status.",
    points: 5,
    difficulty: "Starter",
    expiryText: "Resets every 24h at 00:00 UTC",
    completionCriteria: "Claim daily check-in reward at the personal welcome centre.",
    actionLabel: "Claim +5 Pts",
    actionTab: "overview",
  },
  {
    id: "m_daily_insight",
    category: "today",
    categoryLabel: "Today's Missions",
    title: "Review Daily Technology Insight",
    instructions: "Read today's practical system prompt and consider how it applies to your business operations.",
    points: 5,
    difficulty: "Starter",
    expiryText: "Expires today",
    completionCriteria: "Read the curated daily insight card on your dashboard.",
    actionLabel: "Read Insight",
    actionTab: "overview",
  },

  // Weekly Missions
  {
    id: "m_weekly_diagnostic",
    category: "weekly",
    categoryLabel: "Weekly Missions",
    title: "Business Readiness Diagnostic Review",
    instructions: "Answer the 10 diagnostic questions to evaluate your pricing, customer retention, and workflow automation.",
    points: 25,
    difficulty: "Intermediate",
    expiryText: "Resets this Sunday",
    completionCriteria: "Submit diagnostic check on the rewards platform.",
    actionLabel: "Take Assessment",
    actionTab: "rewards",
  },
  {
    id: "m_weekly_class",
    category: "weekly",
    categoryLabel: "Weekly Missions",
    title: "Attend or Watch a Masterclass Session",
    instructions: "Join a scheduled live class or review a recorded practical AI implementation session.",
    points: 20,
    difficulty: "Intermediate",
    expiryText: "Weekly cadence",
    completionCriteria: "Register and participate in an upcoming community workshop.",
    actionLabel: "View Classes",
    actionTab: "classes",
  },

  // Community Missions
  {
    id: "m_community_comment",
    category: "community",
    categoryLabel: "Community Missions",
    title: "Contribute One Meaningful Discussion Reply",
    instructions: "Share a technical discovery, ask a thoughtful question, or answer a peer's architecture bottleneck.",
    points: 15,
    difficulty: "Starter",
    expiryText: "Ongoing",
    completionCriteria: "Post a verified constructive comment in any public forum channel.",
    actionLabel: "Open Discussions",
    actionTab: "community",
  },
  {
    id: "m_community_intro",
    category: "community",
    categoryLabel: "Community Missions",
    title: "Introduce Yourself & Share Your Specialization",
    instructions: "Post a brief profile in the 'Techperty Announcements' or 'All discussions' channel describing what you are building.",
    points: 15,
    difficulty: "Starter",
    expiryText: "One-time milestone",
    completionCriteria: "Publish an introduction post with your skills and collaboration goals.",
    actionLabel: "Write Introduction",
    actionTab: "community",
  },

  // Learning Missions
  {
    id: "m_learning_module",
    category: "learning",
    categoryLabel: "Learning Missions",
    title: "Complete One Practical AI Course Module",
    instructions: "Advance through 'AI Tools Every Business Owner Should Know' and complete the interactive lesson checkpoints.",
    points: 30,
    difficulty: "Advanced",
    expiryText: "Self-paced",
    completionCriteria: "Reach 100% completion on any certified academy module.",
    actionLabel: "Continue Learning",
    actionTab: "learn",
  },

  // Referral Missions
  {
    id: "m_referral_share",
    category: "referral",
    categoryLabel: "Referral Missions",
    title: "Share Your Techperty Identity Passport",
    instructions: "Export your digital passport pass from your Smart Membership Card section in Membership & Billing or share your unique verification link on WhatsApp or professional networks.",
    points: 15,
    difficulty: "Starter",
    expiryText: "Active campaign",
    completionCriteria: "Share passport verification URL with fellow founders and professionals.",
    actionLabel: "View Card & Passport",
    actionTab: "membership",
  },
  {
    id: "m_referral_invite",
    category: "referral",
    categoryLabel: "Referral Missions",
    title: "Invite a Builder to Techperty",
    instructions: "Invite an operator, developer, or founder to join the community using your unique referral code.",
    points: 50,
    difficulty: "Advanced",
    expiryText: "Active rewards year",
    completionCriteria: "Referred member signs up and completes their member profile.",
    actionLabel: "Get Referral Link",
    actionTab: "rewards",
  },

  // Special Campaigns
  {
    id: "m_campaign_charity",
    category: "campaigns",
    categoryLabel: "Special Campaigns",
    title: "Support Roxtech Community Charity",
    instructions: "Contribute to community tech education or convert excess points to charity seed funds.",
    points: 25,
    difficulty: "Intermediate",
    expiryText: "Quarterly Campaign",
    completionCriteria: "Complete a verified donation or points contribution.",
    actionLabel: "Donate to Charity",
    actionTab: "overview",
  },
];

interface DailyMissionControlProps {
  user: any;
  points: number;
  demoMode: boolean;
  onNavigate: (tab: string) => void;
  invalidate?: any;
}

export function DailyMissionControl({
  user,
  points,
  demoMode,
  onNavigate,
  invalidate,
}: DailyMissionControlProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("today");
  const [completedMissionIds, setCompletedMissionIds] = useState<string[]>([]);
  const [celebratingMission, setCelebratingMission] = useState<Mission | null>(null);
  const claimMissionMutation = trpc.member.claimMission.useMutation();

  // Sync completed missions from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("techperty_completed_missions");
      if (saved) {
        setCompletedMissionIds(JSON.parse(saved));
      }
    } catch (e) {}
  }, []);

  const completeMission = async (mission: Mission) => {
    if (completedMissionIds.includes(mission.id)) {
      toast.info("This mission has already been claimed for this period!");
      return;
    }

    if (demoMode) {
      toast.info("Sign in to persist mission points to your audited ledger.");
      return;
    }

    try {
      const res: any = await claimMissionMutation.mutateAsync({ missionId: mission.id });
      playDailyClaimSound();

      const updated = [...completedMissionIds, mission.id];
      setCompletedMissionIds(updated);
      try {
        localStorage.setItem("techperty_completed_missions", JSON.stringify(updated));
      } catch (e) {}

      if (res?.alreadyClaimed) {
        toast.info(res.message || "Already claimed for this period!");
      } else {
        setCelebratingMission(mission);
        toast.success(res?.message || `Mission completed! +${mission.points} points awarded.`);
        setTimeout(() => {
          setCelebratingMission(null);
        }, 4000);
      }

      if (invalidate?.member?.home) invalidate.member.home.invalidate();
      if (invalidate?.member?.rewardsOverview) invalidate.member.rewardsOverview.invalidate();
    } catch (err: any) {
      toast.error(err?.message || "Could not record mission points.");
    }
  };

  const filteredMissions = useMemo(() => {
    if (selectedCategory === "all") return MISSIONS_CATALOG;
    return MISSIONS_CATALOG.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

  const totalPointsAvailable = useMemo(() => {
    return MISSIONS_CATALOG.reduce((acc, m) => acc + m.points, 0);
  }, []);

  const totalPointsClaimed = useMemo(() => {
    return MISSIONS_CATALOG
      .filter((m) => completedMissionIds.includes(m.id))
      .reduce((acc, m) => acc + m.points, 0);
  }, [completedMissionIds]);

  const completionPct = Math.round((completedMissionIds.length / MISSIONS_CATALOG.length) * 100);

  const categories = [
    { id: "today", label: "Today's Missions", icon: Flame },
    { id: "weekly", label: "Weekly Missions", icon: Calendar },
    { id: "community", label: "Community", icon: MessageCircle },
    { id: "learning", label: "Learning", icon: BookOpen },
    { id: "referral", label: "Referral & Pass", icon: Share2 },
    { id: "campaigns", label: "Campaigns", icon: Trophy },
    { id: "all", label: "All Missions", icon: Target },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-amber-400/10 via-purple-500/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900">
              <Target className="h-3.5 w-3.5 text-purple-600" />
              <span>Daily Mission Control</span>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Turn Daily Participation Into Measurable Progress
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Clear participation milestones designed to develop skills, grow community connections, and earn audited loyalty points towards the annual 3,000-point cap.
            </p>
          </div>

          {/* Points Progress Gauge */}
          <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 sm:p-5 min-w-[240px] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-purple-900 flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-500 fill-current" />
                Missions Progress
              </span>
              <span className="font-bold text-purple-950">{completionPct}%</span>
            </div>
            <Progress value={completionPct} className="h-2 bg-purple-200/60" />
            <div className="flex flex-wrap justify-between gap-1 text-xs text-slate-500 pt-1">
              <span>{completedMissionIds.length} of {MISSIONS_CATALOG.length} completed</span>
              <span className="font-semibold text-purple-800">+{totalPointsClaimed} pts earned</span>
            </div>
          </div>
        </div>
      </div>

      {/* Satisfying Celebration Alert */}
      {celebratingMission && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-300 rounded-3xl border border-emerald-300 bg-gradient-to-r from-emerald-500 via-teal-600 to-emerald-700 p-6 text-white shadow-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md">
              <Trophy className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Verified Mission Complete!
              </div>
              <div className="text-lg font-extrabold text-white">
                {celebratingMission.title}
              </div>
              <div className="text-xs text-emerald-100">
                +{celebratingMission.points} loyalty points added to your audited ledger.
              </div>
            </div>
          </div>
          <Badge className="border-0 bg-white text-emerald-800 font-extrabold text-sm px-3 py-1">
            +{celebratingMission.points} Pts
          </Badge>
        </div>
      )}

      {/* Category Pills Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? "bg-purple-700 text-white shadow-xs"
                  : "border border-purple-100/90 bg-white text-slate-600 hover:bg-purple-50 hover:text-purple-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Missions Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredMissions.map((mission) => {
          const isCompleted = completedMissionIds.includes(mission.id);

          return (
            <Card
              key={mission.id}
              className={`border transition-all ${
                isCompleted
                  ? "border-emerald-200 bg-emerald-50/30"
                  : "border-slate-200/80 bg-white hover:border-purple-300 hover:shadow-xs"
              }`}
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-xs font-semibold ${
                          mission.difficulty === "Starter"
                            ? "border-emerald-200 text-emerald-700 bg-emerald-50"
                            : mission.difficulty === "Intermediate"
                            ? "border-amber-200 text-amber-700 bg-amber-50"
                            : "border-purple-200 text-purple-700 bg-purple-50"
                        }`}
                      >
                        {mission.difficulty}
                      </Badge>
                      <span className="text-xs text-slate-400 font-medium">
                        {mission.expiryText}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-950 flex items-center gap-2">
                      {mission.title}
                      {isCompleted && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                    </h3>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-center shrink-0">
                    <span className="text-xs uppercase font-bold text-amber-700 block">Reward</span>
                    <span className="font-extrabold text-amber-900 text-sm">+{mission.points} Pts</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">
                  {mission.instructions}
                </p>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700 block mb-0.5">Completion Criteria:</span>
                  {mission.completionCriteria}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                  <span className="text-xs text-slate-400">
                    Audited ledger: Anti-duplicate protected
                  </span>

                  {isCompleted ? (
                    <Button
                      size="sm"
                      disabled
                      className="rounded-xl bg-emerald-100 text-emerald-800 hover:bg-emerald-100 font-bold text-xs"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      Claimed (+{mission.points})
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => {
                        if (mission.actionTab) {
                          onNavigate(mission.actionTab);
                        }
                        completeMission(mission);
                      }}
                      className="rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs shadow-xs"
                    >
                      {mission.actionLabel}
                      <Sparkles className="ml-1.5 h-3.5 w-3.5 text-purple-200" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Rules & Anti-Fraud Transparency Box */}
      <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-5 text-xs text-slate-600 leading-relaxed space-y-2">
        <div className="font-bold text-purple-950 flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-purple-700" />
          Mission Integrity & Programme Rules
        </div>
        <div>
          Points allocations are capped at an annual maximum of 3,000 points. Only three member accounts can achieve the 3,000-point milestone within each programme year. Repeated submissions, bot automation, or invalid task completions are flagged by our anti-tamper ledger to ensure fair recognition for all builders.
        </div>
      </div>
    </div>
  );
}
