"use client";

import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { playDailyClaimSound } from "@/lib/sounds";
import { BUSINESS_QUESTIONS, rateBusiness, scoreBusinessAnswers } from "@shared/rewards";
import {
  Award,
  Crown,
  Wallet,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Copy,
  Check,
  TrendingUp,
  CreditCard,
  Building,
  AlertCircle,
  ExternalLink,
  Flame,
  ShieldCheck,
  Share2,
  Calendar,
  DollarSign,
  Gift,
  Heart,
  ChevronRight,
  Info,
  Loader2,
  Lock,
  Trophy,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { TechpertyFinancialCentre } from "@/components/TechpertyFinancialCentre";
import { RewardsMarketplace } from "@/components/RewardsMarketplace";

interface RewardsPlatformProps {
  demoMode?: boolean;
  invalidate?: any;
  user?: any;
}

export function RewardsPlatform({ demoMode = false, invalidate, user }: RewardsPlatformProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "financial_centre" | "marketplace" | "wallet" | "referrals" | "tasks" | "leaderboard">("overview");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [proofDialogTask, setProofDialogTask] = useState<any | null>(null);
  const [proofText, setProofText] = useState("");
  const [proofUrl, setProofUrl] = useState("");

  // Bank Form State
  const [bankForm, setBankForm] = useState({
    bankName: "",
    accountNumber: "",
    accountName: "",
  });
  const [bankEditing, setBankEditing] = useState(false);

  // Business Questionnaire State
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(BUSINESS_QUESTIONS.map((q) => [q.id, ""]))
  );
  const [assessmentResult, setAssessmentResult] = useState<any>(null);
  const [unansweredIds, setUnansweredIds] = useState<string[]>([]);

  // Queries
  const rewardsQuery = trpc.member.rewardsOverview.useQuery(undefined, {
    enabled: !demoMode,
  });
  const leaderboardQuery = trpc.member.leaderboard.useQuery(undefined, {
    enabled: !demoMode && activeTab === "leaderboard",
  });

  const utils = trpc.useUtils();

  // Mutations
  const claimDailyLogin = trpc.member.claimDailyLogin.useMutation({
    onSuccess: (data: any) => {
      playDailyClaimSound();
      if (data?.alreadyClaimed) {
        toast.info(data.message || "You have already claimed today's daily streak bonus!");
      } else {
        toast.success(data.message || `+${data.pointsAwarded} points awarded!`);
      }
      utils.member.rewardsOverview.invalidate();
      if (invalidate?.member?.home) invalidate.member.home.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const claimStreakBonus = trpc.member.claimStreakBonus.useMutation({
    onSuccess: (res: any) => {
      playDailyClaimSound();
      if (res?.alreadyClaimed) {
        toast.info(res.message);
      } else {
        toast.success(res.message);
      }
      utils.member.rewardsOverview.invalidate();
      utils.member.financialCentre.invalidate();
      utils.member.financialLedger.invalidate();
      if (invalidate?.member?.home) invalidate.member.home.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const saveBankDetails = trpc.member.saveBankDetails.useMutation({
    onSuccess: () => {
      toast.success("Bank details saved securely for commission payouts.");
      setBankEditing(false);
      utils.member.rewardsOverview.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const requestWithdrawal = trpc.member.requestWithdrawal.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || "Withdrawal request submitted successfully.");
      setWithdrawAmount("");
      setShowWithdrawDialog(false);
      utils.member.rewardsOverview.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const claimTask = trpc.member.claimTask.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setProofDialogTask(null);
      setProofText("");
      setProofUrl("");
      utils.member.rewardsOverview.invalidate();
      if (invalidate?.member?.home) invalidate.member.home.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const assessment = trpc.member.assessment.useMutation({
    onSuccess: (res) => {
      setAssessmentResult(res);
      if (res?.alreadyClaimed || res?.pointsAwarded === 0) {
        toast.success(`Business diagnostic saved! Rating: ${res?.rating} (${res?.score}/${res?.maxScore} pts). Points were previously claimed.`);
      } else {
        toast.success(`Business diagnostic submitted! Rating: ${res?.rating} · +${res?.pointsAwarded ?? 0} points awarded!`);
      }
      utils.member.rewardsOverview.invalidate();
      if (invalidate?.member?.home) invalidate.member.home.invalidate();
      setTimeout(() => {
        document.getElementById("diagnostic-result-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    },
    onError: (err) => {
      toast.error(err.message || "Failed to submit assessment. Please check your answers and try again.");
    },
  });

  const data = rewardsQuery.data;

  // Load previously completed business diagnostic if available
  useEffect(() => {
    if (data?.latestAssessment && !assessmentResult) {
      try {
        const savedAnswers = JSON.parse(data.latestAssessment.answers);
        if (savedAnswers && typeof savedAnswers === "object") {
          setAnswers((prev) => ({ ...prev, ...savedAnswers }));
        }
      } catch {}
      setAssessmentResult({
        score: data.latestAssessment.score,
        rating: data.latestAssessment.rating,
        result: data.latestAssessment.result,
        pointsAwarded: data.latestAssessment.pointsAwarded,
        maxScore: BUSINESS_QUESTIONS.length * 25,
      });
    }
  }, [data?.latestAssessment]);
  const programmeYear = data?.programmeYear || 2026;
  const pointsAccount = data?.pointsAccount || {
    balance: user?.points || 0,
    annualPoints: 0,
    annualCeiling: 3000,
    lifetimeEarned: user?.points || 0,
    isGrandChampion: false,
    grandChampionRank: null,
    canClaimDailyLogin: true,
    currentRank: 1,
    currentStreak: 0,
  };
  const wallet = data?.wallet || {
    commissionBalance: 0,
    totalCommissionEarned: 0,
    pendingWithdrawal: 0,
    totalWithdrawn: 0,
    bankName: null,
    accountNumber: null,
    accountName: null,
  };
  const referralInfo = data?.referralInfo || {
    referralCode: "ROX-MEMBERSHIP",
    commissionRatePercent: 1.8,
    commissionDurationMonths: 12,
    totalReferrals: 0,
    referralsList: [],
  };
  const grandChampions = data?.grandChampions || [];
  const grandChampionsSlotsRemaining = data?.grandChampionsSlotsRemaining ?? 3;
  const tasks = data?.tasks || [];
  const recentCommissions = data?.recentCommissions || [];
  const withdrawals = data?.withdrawals || [];
  const pointsHistory = data?.pointsHistory || [];

  // Referral Info & Codes - unique membership code based on account ID
  const membershipCode = user?.id ? `ROX-${1000 + Number(user.id)}` : "ROX-MEMBER";
  const activeReferralCode = (data?.referralInfo?.referralCode && data?.referralInfo?.referralCode !== "ROX-MEMBERSHIP")
    ? data.referralInfo.referralCode
    : (user?.referralCode && user.referralCode !== "ROX-MEMBERSHIP")
    ? user.referralCode
    : membershipCode;

  // Referral URL
  const origin = typeof window !== "undefined" ? window.location.origin : "https://techperty.roxtechnologies.com";
  const referralUrl = `${origin}/workspace?ref=${activeReferralCode}`;

  const copyReferralCode = () => {
    navigator.clipboard.writeText(activeReferralCode);
    setCopiedCode(true);
    toast.success(`Referral code "${activeReferralCode}" copied to clipboard!`);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const copyReferralLink = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopiedLink(true);
    toast.success("Referral link copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const shareOnTwitter = () => {
    const text = encodeURIComponent(
      `Join me on Rox Technologies Community — the platform for tech founders & builders. Use my referral link to get started: ${referralUrl}`
    );
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank");
  };

  const shareOnWhatsApp = () => {
    const text = encodeURIComponent(
      `Join me on Rox Technologies Community — the platform for tech founders & builders! Sign up with my link: ${referralUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(withdrawAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }
    if (amountNum > wallet.commissionBalance) {
      toast.error(`Amount exceeds available commission balance (₦${wallet.commissionBalance.toLocaleString()}).`);
      return;
    }
    requestWithdrawal.mutate({ amount: amountNum });
  };

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    saveBankDetails.mutate(bankForm);
  };

  const handleAnswerChange = (questionId: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
    if (val.trim()) {
      setUnansweredIds((prev) => prev.filter((id) => id !== questionId));
    }
  };

  const handleSubmitAssessment = () => {
    const missing = BUSINESS_QUESTIONS.filter((q) => !answers[q.id]?.trim());

    if (demoMode) {
      if (missing.length > 0) {
        setUnansweredIds(missing.map((q) => q.id));
        const firstMissing = missing[0];
        const idx = BUSINESS_QUESTIONS.findIndex((q) => q.id === firstMissing.id);
        toast.error(`Please answer Question ${idx + 1}: "${firstMissing.label}" to complete your assessment.`);
        const el = document.getElementById(`diagnostic-q-${firstMissing.id}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          const inputEl = el.querySelector("textarea, select") as HTMLElement;
          inputEl?.focus();
        }
        return;
      }
      // Demo evaluation
      const score = scoreBusinessAnswers(answers);
      const rating = rateBusiness(score);
      const res = {
        score,
        rating,
        pointsAwarded: score,
        maxScore: BUSINESS_QUESTIONS.length * 25,
        result:
          rating === "Exceptional readiness"
            ? "Your idea has strong evidence, a defined customer, and a credible path to action. Protect the basics and run the next test."
            : rating === "Strong potential"
            ? "Your business shows useful clarity. Strengthen the weakest answer with one customer conversation or measurable test."
            : rating === "Promising idea"
            ? "There is a workable starting point. Focus on validating the problem, customer, and payment path before scaling."
            : "Your next win is validation: speak to a specific customer, test the problem, and write down what you learn.",
      };
      setAssessmentResult(res);
      setUnansweredIds([]);
      toast.success(`Assessment evaluated: ${rating} (${score}/250 pts)! Sign in to claim your points.`);
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      setTimeout(() => {
        document.getElementById("diagnostic-result-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
      return;
    }

    if (missing.length > 0) {
      setUnansweredIds(missing.map((q) => q.id));
      const firstMissing = missing[0];
      const idx = BUSINESS_QUESTIONS.findIndex((q) => q.id === firstMissing.id);
      toast.error(`Please answer Question ${idx + 1}: "${firstMissing.label}" before submitting.`);
      const el = document.getElementById(`diagnostic-q-${firstMissing.id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const inputEl = el.querySelector("textarea, select") as HTMLElement;
        inputEl?.focus();
      }
      return;
    }

    setUnansweredIds([]);
    assessment.mutate({ answers });
  };

  const answeredQuestions = BUSINESS_QUESTIONS.filter((q) => Boolean(answers[q.id]?.trim())).length;

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0a1e42] to-purple-950 p-6 sm:p-10 text-white shadow-2xl">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="border border-purple-400/30 bg-purple-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-purple-200">
                Programme Year {programmeYear}
              </Badge>
              {pointsAccount.isGrandChampion ? (
                <Badge className="border border-amber-400/50 bg-amber-500/30 px-3 py-1 text-xs font-bold text-amber-200 shadow-sm shadow-amber-500/20">
                  <Crown className="mr-1.5 h-3.5 w-3.5 text-amber-300" />
                  GRAND CHAMPION #{pointsAccount.grandChampionRank}
                </Badge>
              ) : (
                <Badge className="border border-white/20 bg-white/10 px-3 py-1 text-xs text-slate-300">
                  Ceiling: 3,000 Points · {3 - grandChampionsSlotsRemaining}/3 Champions Crowned
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              REWARDS & <span className="bg-gradient-to-r from-amber-300 via-emerald-300 to-sky-300 bg-clip-text text-transparent">COMMISSIONS</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              The official loyalty, leaderboard and referral ecosystem for Rox Technologies. Earn up to 3,000 points annually, claim one of three Grand Champion crowns, and earn 1.80% monthly cash commissions on direct referrals for 12 months.
            </p>
          </div>

          {/* Daily Check-in CTA button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Button
              disabled={claimDailyLogin.isPending || (!demoMode && !pointsAccount.canClaimDailyLogin)}
              onClick={() => {
                if (demoMode) {
                  window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signup" } }));
                  return;
                }
                claimDailyLogin.mutate(undefined);
              }}
              className={`h-14 rounded-2xl px-6 text-sm font-bold shadow-xl transition-all ${
                demoMode || pointsAccount.canClaimDailyLogin
                  ? "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:brightness-110 text-white shadow-amber-500/30 ring-2 ring-amber-400/50 animate-pulse cursor-pointer"
                  : "bg-white/10 text-slate-300 border border-white/10 cursor-not-allowed"
              }`}
            >
              <Flame className={`mr-2 h-5 w-5 ${demoMode || pointsAccount.canClaimDailyLogin ? "text-amber-200" : "text-slate-400"}`} />
              {demoMode
                ? "Sign in to Claim Daily +5 Pts"
                : claimDailyLogin.isPending
                ? "Claiming..."
                : pointsAccount.canClaimDailyLogin
                ? "Claim Daily +5 Points"
                : "Daily Streak Active (+5 Claimed)"}
            </Button>
          </div>
        </div>

        {/* Ambient subtle glow background */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-80 w-80 rounded-full bg-emerald-600/20 blur-3xl" />
      </div>

      {/* 4 Core Metric Highlight Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Annual Points Score */}
        <Card className="relative overflow-hidden border-slate-200 bg-white shadow-sm hover:shadow-md transition">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Annual Score ({programmeYear})
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {pointsAccount.annualPoints.toLocaleString()}
              </span>
              <span className="text-sm font-medium text-slate-500">/ 3,000 pts</span>
            </div>
            <div className="mt-3">
              <Progress
                value={Math.min(100, (pointsAccount.annualPoints / 3000) * 100)}
                className="h-2 bg-amber-100"
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {3000 - pointsAccount.annualPoints > 0
                ? `${(3000 - pointsAccount.annualPoints).toLocaleString()} pts remaining to annual ceiling`
                : "Annual points ceiling achieved!"}
            </p>
          </CardContent>
        </Card>

        {/* Metric 2: Grand Champions Status */}
        <Card className="relative overflow-hidden border-slate-200 bg-white shadow-sm hover:shadow-md transition">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Grand Champions
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <Crown className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {pointsAccount.isGrandChampion ? `#${pointsAccount.grandChampionRank}` : `${3 - grandChampionsSlotsRemaining}/3`}
              </span>
              <span className="text-sm font-medium text-slate-500">
                {pointsAccount.isGrandChampion ? "Grand Champion" : "Slots Claimed"}
              </span>
            </div>
            <p className="mt-4 text-xs font-medium text-purple-700">
              {pointsAccount.isGrandChampion ? (
                <span className="inline-flex items-center gap-1">
                  Position locked in Hall of Fame <Trophy className="h-3.5 w-3.5 text-amber-500" />
                </span>
              ) : grandChampionsSlotsRemaining > 0 ? (
                `${grandChampionsSlotsRemaining} of 3 positions available for ${programmeYear}`
              ) : (
                "All 3 positions claimed for this year (cap 2,999)"
              )}
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Commission Wallet Balance */}
        <Card className="relative overflow-hidden border-slate-200 bg-white shadow-sm hover:shadow-md transition">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Commission Wallet
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Wallet className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-700">
                ₦{wallet.commissionBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>Lifetime: ₦{wallet.totalCommissionEarned.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              {wallet.pendingWithdrawal > 0 && (
                <span className="text-amber-600 font-medium">Pending: ₦{wallet.pendingWithdrawal.toLocaleString()}</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metric 4: Direct Referrals & Code */}
        <Card className="relative overflow-hidden border-slate-200 bg-white shadow-sm hover:shadow-md transition">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Direct Referrals
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Users className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {referralInfo.totalReferrals}
              </span>
              <span className="text-sm font-medium text-slate-500">Members</span>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50/70 px-2.5 py-1.5 text-xs text-sky-900">
              <span className="font-mono font-bold text-sky-950">{activeReferralCode}</span>
              <button
                type="button"
                onClick={copyReferralCode}
                className="font-semibold text-sky-700 hover:text-sky-950 flex items-center gap-1 transition"
                title="Copy Referral Code"
              >
                {copiedCode ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                {copiedCode ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-2 text-xs font-medium text-sky-700">
              1.80% monthly commission for 12 months
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "overview"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Award className="h-4 w-4" />
          Overview & Points
        </button>

        <button
          onClick={() => setActiveTab("financial_centre")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "financial_centre"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <ShieldCheck className="h-4 w-4 text-cyan-400" />
          Financial Centre & Ledger
        </button>

        <button
          onClick={() => setActiveTab("marketplace")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "marketplace"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Gift className="h-4 w-4 text-purple-400" />
          Rewards Marketplace
        </button>

        <button
          onClick={() => setActiveTab("wallet")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "wallet"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Wallet className="h-4 w-4" />
          Wallet & Cash Commissions (₦)
          {wallet.commissionBalance > 0 && (
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-400">
              ₦{wallet.commissionBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("referrals")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "referrals"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Users className="h-4 w-4" />
          Referrals (1.80%)
        </button>

        <button
          onClick={() => setActiveTab("tasks")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "tasks"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Tasks & Campaigns
        </button>

        <button
          onClick={() => setActiveTab("leaderboard")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "leaderboard"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Crown className="h-4 w-4" />
          Leaderboard & Hall of Fame
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: OVERVIEW & POINTS */}
      {/* ========================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {/* Grand Champions Rule Clarification Card */}
          <div className="rounded-2xl border border-purple-200/80 bg-gradient-to-r from-purple-50 via-indigo-50 to-amber-50 p-6 text-slate-800 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-amber-500" />
                  <h3 className="text-base font-bold text-slate-900">
                    The Grand Champion 3,000-Point Rule
                  </h3>
                </div>
                <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
                  To preserve prestige and excellence, the 3,000-point ceiling is strictly limited to <strong>exactly three members per programme year</strong>. Once three members claim Grand Champion status, all subsequent members reach an annual ceiling of <strong>2,999 points</strong>.
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <Badge className="bg-purple-600 text-white px-3 py-1 text-xs">
                  {3 - grandChampionsSlotsRemaining} of 3 Claimed
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab("leaderboard")}
                  className="rounded-xl border-purple-300 hover:bg-purple-100"
                >
                  View Podium <ChevronRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* LOYALTY POINTS ENGINE: LOGIN STREAKS & 8 EARNING CHANNELS */}
          <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-white via-amber-50/30 to-orange-50/20 p-6 sm:p-7 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <h3 className="text-lg font-bold text-slate-950">
                    Loyalty Points Engine & Streak Milestones
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  Consecutive daily logins build your streak. Achieve 7, 14, and 30-day milestone streaks to unlock verified bonus multipliers on top of your daily check-in.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-amber-200 shadow-xs shrink-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <Flame className="h-6 w-6 animate-pulse" />
                </div>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Current Streak
                  </span>
                  <span className="text-2xl font-black text-slate-950">
                    {(data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0)} Days
                  </span>
                </div>
              </div>
            </div>

            {/* Streak Milestones Buttons */}
            <div className="grid gap-3 sm:grid-cols-3">
              {/* 7-Day */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-800">7-Day Streak</span>
                    <Badge className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 font-bold">+35 PTS</Badge>
                  </div>
                  <p className="text-xs text-slate-500">Log in 7 days consecutively to claim bonus.</p>
                </div>
                <Button
                  size="sm"
                  disabled={demoMode || (data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0) < 7 || claimStreakBonus.isPending}
                  onClick={() => claimStreakBonus.mutate({ milestone: 7 })}
                  className="mt-3 w-full h-8 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-white disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {(data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0) >= 7 ? "Claim +35 PTS" : "Need 7 Days"}
                </Button>
              </div>

              {/* 14-Day */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-800">14-Day Streak</span>
                    <Badge className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 font-bold">+100 PTS</Badge>
                  </div>
                  <p className="text-xs text-slate-500">Maintain a 2-week active streak.</p>
                </div>
                <Button
                  size="sm"
                  disabled={demoMode || (data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0) < 14 || claimStreakBonus.isPending}
                  onClick={() => claimStreakBonus.mutate({ milestone: 14 })}
                  className="mt-3 w-full h-8 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-white disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {(data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0) >= 14 ? "Claim +100 PTS" : "Need 14 Days"}
                </Button>
              </div>

              {/* 30-Day */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-800">30-Day Master Streak</span>
                    <Badge className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 font-bold">+250 PTS</Badge>
                  </div>
                  <p className="text-xs text-slate-500">A full month of continuous dedication.</p>
                </div>
                <Button
                  size="sm"
                  disabled={demoMode || (data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0) < 30 || claimStreakBonus.isPending}
                  onClick={() => claimStreakBonus.mutate({ milestone: 30 })}
                  className="mt-3 w-full h-8 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-white disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {(data?.streakInfo?.currentStreak ?? pointsAccount.currentStreak ?? 0) >= 30 ? "Claim +250 PTS" : "Need 30 Days"}
                </Button>
              </div>
            </div>

            {/* 8 Verified Earning Channels Summary */}
            <div className="border-t border-amber-200/60 pt-4">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                8 Integrated Points Earning Channels (Audited & Duplicate Protected)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Daily Check-In (+5)</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Login Streaks (to +250)</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Approved Tasks</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Course Completion (+50)</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Event Attendance (+20)</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Verified Referrals (+50)</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Community Post (+10)</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">Partner Activity (+25)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Referral Code & Affiliate Showcase Card */}
          <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-br from-white via-sky-50/40 to-indigo-50/40 p-6 sm:p-7 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="border-0 bg-sky-600 text-white text-xs font-bold px-2.5 py-0.5">
                    <Sparkles className="mr-1 h-3 w-3" /> Rox Member Referral Code
                  </Badge>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    +50 Pts Bonus + 1.80% Monthly Commission
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                  Your Referral Code is Ready to Share
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Invite other builders and creators with your unique code. You receive <strong>+50 loyalty points</strong> instantly when they register, and a recurring <strong>1.80% monthly cash commission</strong> on their subscription payments for 12 months.
                </p>
              </div>

              {/* Code Display & Share Buttons */}
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
                {/* Monospace Code Display */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-sky-300 bg-white px-4 py-2.5 shadow-sm">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Your Referral Code
                    </div>
                    <div className="font-mono text-base font-extrabold text-slate-900 tracking-wide">
                      {activeReferralCode}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyReferralCode}
                    className="rounded-xl border-sky-200 hover:bg-sky-50 text-xs font-semibold gap-1.5 h-8"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? "Copied" : "Copy Code"}
                  </Button>
                </div>

                {/* Share Link & Social Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    onClick={copyReferralLink}
                    className="rounded-xl h-10 px-4 text-xs font-bold bg-slate-950 text-white hover:bg-slate-800 shadow-sm gap-1.5"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLink ? "Link Copied!" : "Copy Link"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={shareOnWhatsApp}
                    className="rounded-xl h-10 px-3 border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold gap-1"
                  >
                    <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                    WhatsApp
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={shareOnTwitter}
                    className="rounded-xl h-10 px-3 border-sky-300 text-sky-700 hover:bg-sky-50 text-xs font-semibold gap-1"
                  >
                    <Share2 className="h-3.5 w-3.5 text-sky-600" />
                    X
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left 2 Cols: Business Idea Diagnostic Questionnaire */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-slate-200/90 shadow-sm">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-purple-700">
                        Diagnostic Assessment (+50 Pts)
                      </div>
                      <CardTitle className="mt-1 text-2xl font-bold">
                        Business Readiness & Diagnostic Check
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Answer 10 diagnostic questions to rate your venture readiness and claim up to 50 loyalty points.
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className={`font-semibold ${answeredQuestions === BUSINESS_QUESTIONS.length ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-purple-300 text-purple-700'}`}>
                      {answeredQuestions} / {BUSINESS_QUESTIONS.length} Answered
                    </Badge>
                  </div>
                  <Progress
                    value={(answeredQuestions / BUSINESS_QUESTIONS.length) * 100}
                    className="mt-4 h-2 bg-purple-100"
                  />
                </CardHeader>
                <CardContent className="space-y-4">
                  {BUSINESS_QUESTIONS.map((question, idx) => {
                    const isUnanswered = unansweredIds.includes(question.id);
                    const isFilled = Boolean(answers[question.id]?.trim());
                    return (
                      <div
                        key={question.id}
                        id={`diagnostic-q-${question.id}`}
                        className={`rounded-xl border p-4 transition duration-200 ${
                          isUnanswered
                            ? "border-rose-400 bg-rose-50/40 ring-2 ring-rose-400/40 shadow-sm"
                            : isFilled
                            ? "border-purple-200/90 bg-purple-50/20 hover:border-purple-300"
                            : "border-slate-200 hover:border-purple-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold uppercase text-purple-700">
                                Question {idx + 1}
                              </span>
                              {isUnanswered && (
                                <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                                  <AlertCircle className="h-3 w-3" /> Answer required
                                </span>
                              )}
                              {isFilled && (
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                                  <Check className="h-3 w-3" /> Answered
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm font-semibold text-slate-900 mt-1">
                              {question.label}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">{question.helper}</p>
                          </div>
                          <Badge variant="outline" className="text-xs shrink-0 border-purple-200 text-purple-800">
                            Max 25 pts
                          </Badge>
                        </div>

                        {question.type === "textarea" ? (
                          <Textarea
                            value={answers[question.id] || ""}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            placeholder={question.placeholder}
                            className={`mt-3 min-h-20 rounded-xl text-sm transition ${
                              isUnanswered
                                ? "border-rose-400 focus-visible:ring-rose-400 bg-white"
                                : "border-slate-200 focus-visible:border-purple-500 focus-visible:ring-purple-200"
                            }`}
                          />
                        ) : (
                          <select
                            value={answers[question.id] || ""}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            className={`mt-3 h-10 w-full rounded-xl border bg-white px-3 text-sm text-slate-800 outline-none transition ${
                              isUnanswered
                                ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-200"
                                : "border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                            }`}
                          >
                            <option value="">Select the most accurate response...</option>
                            {question.options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label} · ({opt.points}/25)
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}

                  <div className="space-y-2 pt-2">
                    <Button
                      type="button"
                      disabled={assessment.isPending}
                      onClick={handleSubmitAssessment}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-purple-700 via-indigo-600 to-purple-800 text-white font-bold hover:brightness-110 shadow-md shadow-purple-600/20 cursor-pointer text-base transition duration-150"
                    >
                      {assessment.isPending ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="h-5 w-5 animate-spin" /> Evaluating answers & claiming points...
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          Submit Business Diagnostic & Claim Points
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </span>
                      )}
                    </Button>
                    {answeredQuestions < BUSINESS_QUESTIONS.length && (
                      <p className="text-center text-xs text-slate-500">
                        {answeredQuestions} of {BUSINESS_QUESTIONS.length} questions completed · Click button to check and submit
                      </p>
                    )}
                  </div>

                  {assessmentResult && (
                    <div
                      id="diagnostic-result-card"
                      className="rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-50 via-teal-50 to-white p-6 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                              Diagnostic Assessment Result
                            </span>
                          </div>
                          <div className="mt-1 text-2xl font-bold text-slate-900">
                            {assessmentResult.rating}
                          </div>
                        </div>
                        <div className="rounded-xl bg-white px-4 py-2 text-right shadow-sm border border-emerald-200">
                          <span className="text-2xl font-black text-emerald-700">
                            {assessmentResult.score} / {assessmentResult.maxScore}
                          </span>
                          <div className="text-xs font-semibold text-emerald-600">
                            {assessmentResult.pointsAwarded > 0
                              ? `+${assessmentResult.pointsAwarded} pts awarded to wallet`
                              : "Points credited to wallet"}
                          </div>
                        </div>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-700 bg-white/80 rounded-xl p-4 border border-emerald-100">
                        {assessmentResult.result}
                      </p>
                      {demoMode && (
                        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4">
                          <div className="text-xs text-amber-900 font-medium">
                            Sign in or register your Rox account to claim these points into your live wallet balance!
                          </div>
                          <Button
                            type="button"
                            onClick={() =>
                              window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }))
                            }
                            className="shrink-0 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-9 px-4"
                          >
                            Sign In to Claim Points
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Col: Points Activity Ledger */}
            <div className="space-y-6">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" />
                    Points Activity Ledger
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Real-time traceable point credits and milestone awards.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pointsHistory.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No points recorded yet. Complete tasks or check in daily to start earning!
                    </div>
                  ) : (
                    pointsHistory.slice(0, 10).map((item: any) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold text-slate-900 line-clamp-1">
                            {item.reason}
                          </div>
                          <div className="text-xs text-slate-400">
                            {new Date(item.createdAt).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                        <Badge
                          className={`shrink-0 ${
                            item.amount > 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {item.amount > 0 ? `+${item.amount}` : item.amount} pts
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Points Rules Summary Card */}
              <Card className="border-slate-200 bg-slate-50/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    Program Rules & Ceiling
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Annual score maximum is <strong>3,000 points</strong>.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Strictly <strong>3 Grand Champions</strong> crowned per year.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Subsequent scores cap automatically at <strong>2,999 points</strong>.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Daily check-in grants <strong>+5 points</strong> every 24 hours.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Direct referrals grant <strong>+50 points</strong> instantly.</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: TECHPERTY FINANCIAL CENTRE & FINANCIAL LEDGER */}
      {/* ========================================================= */}
      {activeTab === "financial_centre" && (
        <TechpertyFinancialCentre demoMode={demoMode} />
      )}

      {/* ========================================================= */}
      {/* TAB 3: REWARDS MARKETPLACE */}
      {/* ========================================================= */}
      {activeTab === "marketplace" && (
        <RewardsMarketplace demoMode={demoMode} />
      )}

      {/* ========================================================= */}
      {/* TAB 4: WALLET & COMMISSIONS */}
      {/* ========================================================= */}
      {activeTab === "wallet" && (
        <div className="space-y-8">
          {/* Commission System Rule Explainer */}
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 p-6 text-slate-800 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    1.80% Monthly Referral Commission System
                  </h3>
                </div>
                <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
                  Every time a direct referral pays for their Rox membership subscription (Standard, Pro, or Lifetime), you receive an automated <strong>1.80% cash commission</strong> directly into this wallet (for up to 12 months from signup).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => setShowWithdrawDialog(true)}
                  disabled={demoMode || wallet.commissionBalance <= 0}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 shadow-md shadow-emerald-600/20"
                >
                  <DollarSign className="mr-1 h-4 w-4" />
                  Request Cash Withdrawal
                </Button>
              </div>
            </div>
          </div>

          {/* Wallet Financial Overview Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-slate-200 shadow-sm bg-white">
              <CardContent className="p-5">
                <div className="text-xs font-semibold uppercase text-slate-500">Available Balance</div>
                <div className="mt-2 text-3xl font-extrabold text-emerald-700">
                  ₦{wallet.commissionBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="mt-2 text-xs text-slate-500">Available for bank withdrawal</div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm bg-white">
              <CardContent className="p-5">
                <div className="text-xs font-semibold uppercase text-slate-500">Total Commissions Earned</div>
                <div className="mt-2 text-3xl font-extrabold text-slate-900">
                  ₦{wallet.totalCommissionEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="mt-2 text-xs text-slate-500">All-time 1.80% referral payouts</div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm bg-white">
              <CardContent className="p-5">
                <div className="text-xs font-semibold uppercase text-slate-500">Pending Withdrawal</div>
                <div className="mt-2 text-3xl font-extrabold text-amber-600">
                  ₦{wallet.pendingWithdrawal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="mt-2 text-xs text-slate-500">Under admin review / transfer</div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm bg-white">
              <CardContent className="p-5">
                <div className="text-xs font-semibold uppercase text-slate-500">Total Withdrawn</div>
                <div className="mt-2 text-3xl font-extrabold text-slate-800">
                  ₦{wallet.totalWithdrawn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="mt-2 text-xs text-slate-500">Paid out to bank accounts</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left 2 Cols: Commission Streams & Withdrawal History */}
            <div className="lg:col-span-2 space-y-6">
              {/* Commission Earnings Streams Table */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                    Direct Referral Commission Streams (1.80%)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Traceable log of all 1.80% monthly commission distributions generated from your referrals.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {recentCommissions.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No referral commissions recorded yet. Share your referral link with tech founders and developers to start earning 1.80% monthly cash!
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="pb-2.5 font-semibold">Date</th>
                            <th className="pb-2.5 font-semibold">Referred Member</th>
                            <th className="pb-2.5 font-semibold">Plan</th>
                            <th className="pb-2.5 font-semibold">Cycle</th>
                            <th className="pb-2.5 font-semibold text-right">Commission (1.80%)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recentCommissions.map((comm: any) => (
                            <tr key={comm.id} className="hover:bg-slate-50">
                              <td className="py-3 text-slate-600">
                                {new Date(comm.createdAt).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </td>
                              <td className="py-3 font-semibold text-slate-900">
                                {comm.sourceUser?.name || comm.sourceUser?.email || "Member"}
                              </td>
                              <td className="py-3 text-slate-600">{comm.plan}</td>
                              <td className="py-3">
                                <Badge variant="outline" className="text-xs px-2 py-0.5">
                                  Month {comm.monthNumber}/12
                                </Badge>
                              </td>
                              <td className="py-3 text-right font-bold text-emerald-700">
                                +₦{comm.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Withdrawal Requests History */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" />
                    Withdrawal Requests History
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Payout requests processed by Rox finance team.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {withdrawals.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No withdrawal requests yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="pb-2.5 font-semibold">Date</th>
                            <th className="pb-2.5 font-semibold">Amount</th>
                            <th className="pb-2.5 font-semibold">Bank Destination</th>
                            <th className="pb-2.5 font-semibold">Reference</th>
                            <th className="pb-2.5 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {withdrawals.map((w: any) => (
                            <tr key={w.id} className="hover:bg-slate-50">
                              <td className="py-3 text-slate-600">
                                {new Date(w.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-3 font-bold text-slate-900">
                                ₦{w.amount.toLocaleString()}
                              </td>
                              <td className="py-3 text-slate-600">
                                {w.bankName} ({w.accountNumber})
                              </td>
                              <td className="py-3 font-mono text-xs text-slate-500">
                                {w.reference}
                              </td>
                              <td className="py-3 text-right">
                                <Badge
                                  className={
                                    w.status === "paid"
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : w.status === "rejected"
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : "bg-amber-50 text-amber-700 border-amber-200"
                                  }
                                >
                                  {w.status.toUpperCase()}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Col: Bank Details Form */}
            <div className="space-y-6">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Building className="h-4 w-4 text-slate-600" />
                      Payout Bank Account
                    </CardTitle>
                    {wallet.bankName && !bankEditing && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setBankForm({
                            bankName: wallet.bankName || "",
                            accountNumber: wallet.accountNumber || "",
                            accountName: wallet.accountName || "",
                          });
                          setBankEditing(true);
                        }}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        Edit
                      </Button>
                    )}
                  </div>
                  <CardDescription className="text-xs">
                    Your Nigerian bank account details for commission withdrawals.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {wallet.bankName && !bankEditing ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Bank Name</span>
                        <span className="font-semibold text-slate-900">{wallet.bankName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Account Number</span>
                        <span className="font-mono font-semibold text-slate-900">{wallet.accountNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Account Name</span>
                        <span className="font-semibold text-slate-900">{wallet.accountName}</span>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-200 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified for automatic payout processing
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveBank} className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-700">Bank Name</label>
                        <Input
                          placeholder="e.g. Zenith Bank, GTBank, Access Bank"
                          value={bankForm.bankName}
                          onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                          className="mt-1 h-9 text-xs rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-700">Account Number (10 Digits)</label>
                        <Input
                          placeholder="0123456789"
                          maxLength={10}
                          value={bankForm.accountNumber}
                          onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value.replace(/\D/g, "") })}
                          className="mt-1 h-9 text-xs rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-700">Account Holder Name</label>
                        <Input
                          placeholder="Full Name as on Bank Account"
                          value={bankForm.accountName}
                          onChange={(e) => setBankForm({ ...bankForm, accountName: e.target.value })}
                          className="mt-1 h-9 text-xs rounded-xl"
                          required
                        />
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          type="submit"
                          disabled={saveBankDetails.isPending}
                          className="w-full h-9 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
                        >
                          {saveBankDetails.isPending ? "Saving..." : "Save Bank Details"}
                        </Button>
                        {bankEditing && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setBankEditing(false)}
                            className="h-9 rounded-xl text-xs"
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>

              {/* Cash Out Rules */}
              <Card className="border-slate-200 bg-emerald-50/40 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xs font-bold uppercase text-emerald-800 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Withdrawal Security Rules
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-slate-600">
                  <p>• Payouts are made directly via Nigerian NIP instant bank transfers.</p>
                  <p>• Payout requests are verified against real subscription payments with audit logging.</p>
                  <p>• Requests rejected by finance are instantly refunded back into your wallet balance.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: REFERRAL PROGRAM */}
      {/* ========================================================= */}
      {activeTab === "referrals" && (
        <div className="space-y-8">
          {/* Referral Hero Card */}
          <div className="rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50 via-indigo-50 to-purple-50 p-6 sm:p-10 shadow-sm">
            <div className="max-w-3xl space-y-4">
              <Badge className="bg-sky-600 text-white px-3 py-1 text-xs">
                Rox Partner Referral Program
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Share Rox Technologies. Earn 1.80% Every Month For 12 Months.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Invite founders, builders, and engineers to join Rox Tech Community. You immediately receive <strong>+50 loyalty points</strong> when they register, and a guaranteed <strong>1.80% monthly cash commission</strong> on every subscription payment they make for an entire year.
              </p>

              {/* Unique Referral Link Box */}
              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="flex-1 rounded-2xl border border-slate-300 bg-white px-4 py-3 font-mono text-xs text-slate-800 shadow-inner flex items-center justify-between">
                  <span className="truncate">{referralUrl}</span>
                  <Badge variant="secondary" className="ml-2 font-mono font-bold text-slate-700 shrink-0">
                    {activeReferralCode}
                  </Badge>
                </div>
                <Button
                  onClick={copyReferralCode}
                  variant="outline"
                  className="rounded-2xl h-11 px-4 font-bold border-sky-300 text-sky-800 hover:bg-sky-50 shrink-0 shadow-sm"
                >
                  {copiedCode ? <Check className="mr-1.5 h-4 w-4 text-emerald-600" /> : <Copy className="mr-1.5 h-4 w-4" />}
                  {copiedCode ? "Code Copied!" : "Copy Code"}
                </Button>
                <Button
                  onClick={copyReferralLink}
                  className="rounded-2xl h-11 px-5 font-bold bg-slate-950 text-white hover:bg-slate-800 shrink-0 shadow-md"
                >
                  {copiedLink ? <Check className="mr-1.5 h-4 w-4 text-emerald-400" /> : <Copy className="mr-1.5 h-4 w-4" />}
                  {copiedLink ? "Link Copied!" : "Copy Link"}
                </Button>
                <Button
                  variant="outline"
                  onClick={shareOnWhatsApp}
                  className="rounded-2xl h-11 px-4 border-emerald-300 text-emerald-700 hover:bg-emerald-50 shrink-0"
                >
                  <Share2 className="mr-1.5 h-4 w-4 text-emerald-600" />
                  WhatsApp
                </Button>
                <Button
                  variant="outline"
                  onClick={shareOnTwitter}
                  className="rounded-2xl h-11 px-4 border-sky-300 text-sky-700 hover:bg-sky-50 shrink-0"
                >
                  <Share2 className="mr-1.5 h-4 w-4 text-sky-600" />
                  X / Twitter
                </Button>
              </div>
            </div>
          </div>

          {/* Direct Referrals List Table */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Users className="h-5 w-5 text-sky-600" />
                    Your Direct Referrals ({referralInfo.totalReferrals})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Members registered using your unique referral code.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="border-slate-300 text-slate-700">
                  12-Month Eligibility Tracker
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {referralInfo.referralsList.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                    <Users className="h-6 w-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">No referrals yet</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Copy your referral link above and share with your network to start accumulating points and monthly recurring commissions.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-3 font-semibold">Member</th>
                        <th className="pb-3 font-semibold">Joined Date</th>
                        <th className="pb-3 font-semibold">Tier</th>
                        <th className="pb-3 font-semibold">Commission Window</th>
                        <th className="pb-3 font-semibold text-right">Total Commission Paid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {referralInfo.referralsList.map((refItem: any) => (
                        <tr key={refItem.id} className="hover:bg-slate-50">
                          <td className="py-3 font-semibold text-slate-900">
                            {refItem.user?.name || refItem.user?.email}
                          </td>
                          <td className="py-3 text-slate-600">
                            {new Date(refItem.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3">
                            <Badge
                              className={
                                refItem.user?.membershipTier === "lifetime"
                                  ? "bg-gradient-to-r from-purple-700 to-amber-500 text-white"
                                  : refItem.user?.membershipTier === "pro"
                                  ? "bg-slate-950 text-white"
                                  : refItem.user?.membershipTier === "standard"
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-100 text-slate-700"
                              }
                            >
                              {refItem.user?.membershipTier ? refItem.user.membershipTier.toUpperCase() : "FREE"}
                            </Badge>
                          </td>
                          <td className="py-3">
                            {new Date() <= new Date(refItem.commissionEligibleUntil) ? (
                              <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                                Active (Until {new Date(refItem.commissionEligibleUntil).toLocaleDateString()})
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="border-slate-200 text-slate-400">
                                Expired (12 mos completed)
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 text-right font-bold text-emerald-700">
                            ₦{refItem.totalCommissionPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: TASKS & CAMPAIGNS */}
      {/* ========================================================= */}
      {activeTab === "tasks" && (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                Reward Tasks & Community Campaigns
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Complete approved activities, engage with the ecosystem, and earn verified points towards your annual score.
              </p>
            </div>
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800 px-3 py-1 text-xs">
              Ceiling: 3,000 pts / year
            </Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tasks.map((task: any) => (
              <Card
                key={task.id}
                className={`border-slate-200 shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                  task.isCompleted ? "bg-slate-50/60 opacity-90" : "bg-white"
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs uppercase font-bold text-slate-600 px-2 py-0.5">
                      {task.category}
                    </Badge>
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-extrabold text-xs px-2.5 py-0.5">
                      +{task.pointsAward} PTS
                    </Badge>
                  </div>
                  <CardTitle className="text-base font-bold mt-3 text-slate-900">
                    {task.title}
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed text-slate-600 mt-1">
                    {task.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    {task.actionUrl && (
                      <a
                        href={task.actionUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        Action Link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <div className="ml-auto">
                      {task.isCompleted ? (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" />
                          Completed
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          disabled={demoMode || claimTask.isPending}
                          onClick={() => {
                            if (task.requiresProof) {
                              setProofDialogTask(task);
                            } else {
                              claimTask.mutate({ taskId: task.id });
                            }
                          }}
                          className="h-8 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
                        >
                          {task.requiresProof ? "Submit Proof" : "Claim Points"}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: LEADERBOARD & GRAND CHAMPIONS */}
      {/* ========================================================= */}
      {activeTab === "leaderboard" && (
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Badge className="bg-purple-100 text-purple-800 border-purple-200 px-3 py-1 font-bold">
              Programme Year {programmeYear}
            </Badge>
            <h2 className="text-3xl font-extrabold text-slate-950">
              The Grand Champions Hall of Fame
            </h2>
            <p className="text-sm text-slate-500">
              Only three members per year achieve the 3,000-point ceiling and claim eternal Grand Champion status.
            </p>
          </div>

          {/* Grand Champions 3-Podium Showcase */}
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((rank) => {
              const champion = grandChampions.find((c) => c.rank === rank);
              const isFirst = rank === 1;
              const isSecond = rank === 2;
              const isThird = rank === 3;

              return (
                <Card
                  key={rank}
                  className={`relative overflow-hidden shadow-lg border-2 text-center p-6 transition ${
                    champion
                      ? isFirst
                        ? "border-amber-400 bg-gradient-to-b from-amber-500/10 via-white to-amber-50"
                        : isSecond
                        ? "border-slate-300 bg-gradient-to-b from-slate-200/20 via-white to-slate-50"
                        : "border-amber-700/40 bg-gradient-to-b from-amber-800/10 via-white to-orange-50"
                      : "border-dashed border-slate-300 bg-slate-50/50"
                  }`}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-md ${
                        champion
                          ? isFirst
                            ? "bg-amber-400 text-amber-950"
                            : isSecond
                            ? "bg-slate-300 text-slate-800"
                            : "bg-amber-700 text-white"
                          : "bg-slate-200 text-slate-400"
                      }`}
                    >
                      <Crown className="h-7 w-7" />
                    </div>

                    <div className="mt-4">
                      <Badge
                        className={`text-xs font-bold uppercase ${
                          champion ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        Rank #{rank} Champion
                      </Badge>
                    </div>

                    {champion ? (
                      <div className="mt-4 space-y-2">
                        <div className="text-lg font-extrabold text-slate-900">
                          {champion.user?.name || champion.user?.email}
                        </div>
                        <Badge
                          className={
                            champion.user?.membershipTier === "lifetime"
                              ? "bg-gradient-to-r from-purple-700 to-amber-500 text-white text-xs px-2 py-0.5"
                              : champion.user?.membershipTier === "pro"
                              ? "bg-slate-950 text-white text-xs px-2 py-0.5"
                              : champion.user?.membershipTier === "standard"
                              ? "bg-emerald-500 text-white text-xs px-2 py-0.5"
                              : "bg-slate-200 text-slate-700 text-xs px-2 py-0.5"
                          }
                        >
                          {champion.user?.membershipTier?.toUpperCase() || "MEMBER"}
                        </Badge>
                        <div className="mt-2 inline-flex items-center justify-center gap-1 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-900">
                          <span>3,000 Points Locked</span>
                          <Lock className="h-3.5 w-3.5 text-amber-700" />
                        </div>
                        <div className="text-xs text-slate-400">
                          Achieved on {new Date(champion.achievedAt).toLocaleDateString()}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-2">
                        <div className="text-sm font-semibold text-slate-400">
                          Slot Open & Unclaimed
                        </div>
                        <p className="text-xs text-slate-400 max-w-[200px] mx-auto">
                          Be one of the first 3 members to reach 3,000 points in {programmeYear} to claim this podium.
                        </p>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Leaderboard Table (Ranks 1 to 50) */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    Annual Points Leaderboard ({programmeYear})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Live member rankings based on verified annual points score.
                  </CardDescription>
                </div>
                <div className="text-xs text-slate-500">
                  Total Participants: <strong>{leaderboardQuery.data?.totalParticipants || 1}</strong>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-3 font-semibold w-16">Rank</th>
                      <th className="pb-3 font-semibold">Member</th>
                      <th className="pb-3 font-semibold">Tier</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Annual Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(leaderboardQuery.data?.leaderboard || []).map((row: any) => {
                      const isCurrentUser = user && row.user?.id === user.id;

                      return (
                        <tr
                          key={row.rank}
                          className={`hover:bg-slate-50 ${
                            isCurrentUser ? "bg-amber-50/70 font-semibold" : ""
                          }`}
                        >
                          <td className="py-3">
                            {row.isGrandChampion ? (
                              <span className="flex items-center gap-1 font-bold text-amber-600">
                                <Crown className="h-3.5 w-3.5" /> #{row.rank}
                              </span>
                            ) : (
                              <span className="font-semibold text-slate-600">#{row.rank}</span>
                            )}
                          </td>
                          <td className="py-3 font-medium text-slate-900">
                            {row.user?.name || row.user?.email}
                            {isCurrentUser && (
                              <Badge className="ml-2 bg-amber-600 text-white text-xs px-2 py-0.5">
                                YOU
                              </Badge>
                            )}
                          </td>
                          <td className="py-3">
                            <Badge
                              className={
                                row.user?.membershipTier === "lifetime"
                                  ? "bg-gradient-to-r from-purple-700 to-amber-500 text-white text-xs px-2 py-0.5"
                                  : row.user?.membershipTier === "pro"
                                  ? "bg-slate-950 text-white text-xs px-2 py-0.5"
                                  : row.user?.membershipTier === "standard"
                                  ? "bg-emerald-500 text-white text-xs px-2 py-0.5"
                                  : "bg-slate-100 text-slate-700 text-xs px-2 py-0.5"
                              }
                            >
                              {row.user?.membershipTier?.toUpperCase() || "FREE"}
                            </Badge>
                          </td>
                          <td className="py-3">
                            {row.isGrandChampion ? (
                              <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold">
                                Grand Champion #{row.grandChampionRank}
                              </Badge>
                            ) : row.annualPoints >= 2999 ? (
                              <Badge variant="outline" className="border-purple-300 text-purple-700">
                                Max Capped (2,999)
                              </Badge>
                            ) : (
                              <span className="text-slate-400">Contender</span>
                            )}
                          </td>
                          <td className="py-3 text-right font-bold text-slate-900">
                            {row.annualPoints.toLocaleString()} pts
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Cash Withdrawal Modal Dialog */}
      {showWithdrawDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md border-slate-200 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                Request Cash Commission Withdrawal
              </CardTitle>
              <CardDescription className="text-xs">
                Funds are disbursed to your verified bank account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Available Balance:</span>
                    <span className="font-bold text-emerald-700">
                      ₦{wallet.commissionBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Destination Account:</span>
                    <span className="font-semibold text-slate-800">
                      {wallet.bankName} ({wallet.accountNumber})
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Withdrawal Amount (₦ Naira)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="100"
                    max={wallet.commissionBalance}
                    placeholder="Enter amount"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="mt-1 h-10 rounded-xl"
                    required
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="submit"
                    disabled={requestWithdrawal.isPending}
                    className="w-full h-10 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {requestWithdrawal.isPending ? "Submitting..." : "Confirm & Submit Request"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowWithdrawDialog(false)}
                    className="h-10 rounded-xl"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Task Proof Submission Modal Dialog */}
      {proofDialogTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md border-slate-200 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-base font-bold">
                Submit Activity Proof: {proofDialogTask.title}
              </CardTitle>
              <CardDescription className="text-xs">
                Provide verification details or link proof to claim +{proofDialogTask.pointsAward} points.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Proof URL / Link</label>
                <Input
                  placeholder="https://..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  className="mt-1 h-9 text-xs rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Verification Notes</label>
                <Textarea
                  placeholder="Describe how you completed this task..."
                  value={proofText}
                  onChange={(e) => setProofText(e.target.value)}
                  className="mt-1 min-h-20 text-xs rounded-xl"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  disabled={claimTask.isPending || (!proofUrl && !proofText)}
                  onClick={() =>
                    claimTask.mutate({
                      taskId: proofDialogTask.id,
                      proofText,
                      proofUrl,
                    })
                  }
                  className="w-full h-9 rounded-xl font-bold bg-slate-900 text-white hover:bg-slate-800 text-xs"
                >
                  {claimTask.isPending ? "Submitting..." : "Submit for Admin Review"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setProofDialogTask(null)}
                  className="h-9 rounded-xl text-xs"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
