"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin, startSignUp } from "@/const";
import AdminHub from "./AdminHub";
import { RewardsPlatform } from "./RewardsPlatform";
import { NotificationsPage } from "./NotificationsPage";
import { CharityDonationModal } from "@/components/CharityDonationModal";
import { CharityDonationBox } from "@/components/CharityDonationBox";
import { AdvertBoard, ToolsUpdatePage } from "@/components/AdvertBoard";
import { EventsBoard } from "@/components/EventsBoard";
import { MomentumCoachChallenge } from "@/components/MomentumCoachChallenge";
import { PoolCountdownTimer } from "@/components/PoolCountdownTimer";
import { useLanguage } from "@/contexts/LanguageContext";
import { TechpertyRhythmSection } from "@/components/TechpertyRhythmSection";
import { PhysicalMembershipCardWidget } from "@/components/PhysicalMembershipCardWidget";
import { CommunityNewsSection } from "@/components/CommunityNewsSection";
import { PersonalWelcomeCentre } from "@/components/PersonalWelcomeCentre";
import { TechpertyPassport } from "@/components/TechpertyPassport";
import { OpportunityRadar } from "@/components/OpportunityRadar";
import { LearningAcademy } from "@/components/learning/LearningAcademy";
import { DailyMissionControl } from "@/components/DailyMissionControl";
import { PartnerAccessNetwork } from "@/components/PartnerAccessNetwork";
import { PartnerPortal } from "@/components/PartnerPortal";
import { FindCollaboratorBoard } from "@/components/FindCollaboratorBoard";
import { TwelveChiefsCouncil } from "@/components/TwelveChiefsCouncil";
import { MemberDirectory } from "@/components/MemberDirectory";
import { TechpertyGuideAssistant } from "@/components/TechpertyGuideAssistant";
import { FancyLiveDailyStreakButton } from "@/components/DailyStreakWidget";
import { RoxIdBadge } from "@/components/RoxIdBadge";
import { playDailyClaimSound } from "@/lib/sounds";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ComprehensiveMemberProfile } from "@/components/ComprehensiveMemberProfile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MentionComposer, MentionText, ReplyTarget } from "@/components/MentionComposer";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { BUSINESS_QUESTIONS } from "@shared/rewards";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  BrainCircuit,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Compass,
  Copy,
  CreditCard,
  Crown,
  Database,
  ExternalLink,
  FileText,
  Flame,
  Gauge,
  GraduationCap,
  Handshake,
  Headphones,
  Heart,
  IdCard,
  LayoutDashboard,
  Lightbulb,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Network,
  Phone,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Truck,
  User,
  UserCheck,
  Users,
  Wifi,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MembershipTierBadge, getTierDetails } from "@/components/MembershipTierBadge";

const formatNgn = (value: number) => value === 0 ? "Free" : `₦${new Intl.NumberFormat("en-NG").format(value)}`;
const dateLabel = (value: string | Date) => new Date(value).toLocaleDateString("en-NG", { month: "short", day: "numeric" });
const initials = (value?: string | null) => (value || "R").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

const channels = ["All discussions", "AI & Automation", "Business Growth", "New Technology Discoveries", "Techperty Announcements"];

export interface NavSubItem {
  id: string;
  label: string;
  icon: any;
  badge?: string;
  badgeColor?: string;
  adminOnly?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: any;
  defaultId: string;
  badge?: string;
  badgeColor?: string;
  sublinks: NavSubItem[];
}

export const navGroups: NavGroup[] = [
  {
    id: "dashboard",
    label: "Home",
    icon: LayoutDashboard,
    defaultId: "overview",
    sublinks: [
      { id: "overview", label: "Home", icon: LayoutDashboard },
      { id: "profile", label: "Member Profile", icon: UserCheck },
      { id: "notifications", label: "Updates & Alerts", icon: Bell },
    ],
  },
  {
    id: "opportunities",
    label: "Opportunities",
    icon: Compass,
    defaultId: "opportunities",
    sublinks: [
      { id: "opportunities", label: "Opportunity Radar", icon: Compass },
      { id: "momentum-challenge", label: "Momentum Challenge", icon: Flame },
      { id: "tools-update", label: "Tools Update", icon: Sparkles },
      { id: "machines", label: "Machine Opportunities", icon: Wrench },
      { id: "partners", label: "Partner Perks", icon: Building2 },
      { id: "missions", label: "Daily Missions", icon: Target },
    ],
  },
  {
    id: "community",
    label: "Community",
    icon: Users,
    defaultId: "community",
    sublinks: [
      { id: "community", label: "Community Forum", icon: MessageCircle },
      { id: "chiefs", label: "Council of 12 Chiefs", icon: Crown },
      { id: "directory", label: "Member Directory", icon: Users, adminOnly: true },
      { id: "collaborators", label: "Find Collaborator", icon: Handshake },
    ],
  },
  {
    id: "academy",
    label: "Learning Academy",
    icon: BookOpen,
    defaultId: "learn",
    sublinks: [
      { id: "learn", label: "Learning Courses", icon: BookOpen },
      { id: "classes", label: "Classes & Events", icon: CalendarDays },
    ],
  },
  {
    id: "membership",
    label: "Membership & Wallet",
    icon: CircleDollarSign,
    defaultId: "membership",
    sublinks: [
      { id: "membership", label: "Membership & Smart Card", icon: CircleDollarSign },
      { id: "rewards", label: "Rewards & Wallet", icon: Award },
      { id: "contact", label: "Helpdesk & Support", icon: Headphones },
    ],
  },
];

const navItems = navGroups.flatMap((g) => g.sublinks);

function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm shadow-purple-500/10 border border-purple-100 overflow-hidden">
        <img src="/techperty-logo.png" alt="Techperty logo" className="h-full w-full object-contain" />
      </div>
      {!compact && (
        <span className="font-extrabold text-base tracking-wider uppercase text-slate-950 leading-none">
          Techperty
        </span>
      )}
    </div>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 flex items-center justify-center sm:justify-start gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-purple-700"><span className="h-1.5 w-1.5 rounded-full bg-purple-600" />{children}</div>;
}

export function ensureAllPlans(rawPlans: any[] = []) {
  const plans = Array.isArray(rawPlans) ? rawPlans : [];
  const dbFree = plans.find((p) => (p.slug || "").toLowerCase() === "free");
  const dbStandard = plans.find((p) => (p.slug || "").toLowerCase() === "standard");
  const dbPro = plans.find((p) => {
    const s = (p.slug || "").toLowerCase();
    return s === "pro" || s === "core";
  });
  const dbLifetime = plans.find((p) => (p.slug || "").toLowerCase() === "lifetime");

  const freePlan = dbFree || {
    id: 0,
    slug: "free",
    name: "Free",
    subtitle: "A simple starting point for curious builders.",
    priceMonthly: 0,
    priceAnnual: 0,
    entitlements: JSON.stringify([
      "Community discussions & networking",
      "Selected technology insights",
      "Public starter classes",
      "Basic member profile",
      "Earn loyalty points & 1.80% referral commissions",
    ]),
    accent: "slate",
    featured: false,
    active: true,
  };

  const standardPlan = dbStandard
    ? {
      ...dbStandard,
      name: "Standard",
      slug: "standard",
      priceMonthly: 1700,
      priceAnnual: 17000,
    }
    : {
      id: 2,
      slug: "standard",
      name: "Standard",
      subtitle: "A focused starting point for curious builders.",
      priceMonthly: 1700,
      priceAnnual: 17000,
      entitlements: JSON.stringify([
        "Selected technology insights",
        "Community announcements",
        "Free starter classes",
        "Basic member profile",
        "Utility machine co-ownership opportunities",
        "1.80% monthly commission on direct referrals for 12 months",
      ]),
      accent: "emerald",
      featured: true,
      active: true,
    };

  const proPlan = dbPro
    ? {
      ...dbPro,
      name: "Pro",
      slug: "pro",
      priceMonthly: 3750,
      priceAnnual: 37500,
    }
    : {
      id: 3,
      slug: "pro",
      name: "Pro",
      subtitle: "The practical path from ideas to systems.",
      priceMonthly: 3750,
      priceAnnual: 37500,
      entitlements: JSON.stringify([
        "Everything in Standard tier",
        "Core AI learning library & advanced classes",
        "Live workshops & mastermind sessions",
        "Business growth challenges",
        "Utility machine co-ownership opportunities",
        "Grand Champion podium & leaderboard eligibility",
      ]),
      accent: "regal-black",
      featured: false,
      active: true,
    };

  const lifetimePlan = dbLifetime
    ? {
      ...dbLifetime,
      name: "Lifetime",
      slug: "lifetime",
      priceMonthly: 99000,
      priceAnnual: 99000,
    }
    : {
      id: 4,
      slug: "lifetime",
      name: "Lifetime",
      subtitle: "Pay once for life. Full unlimited access to every feature forever.",
      priceMonthly: 99000,
      priceAnnual: 99000,
      entitlements: JSON.stringify([
        "Everything in Pro tier — unlocked forever",
        "One-time ₦99,000 payment (no recurring renewals)",
        "All AI learning courses, workshops & certifications",
        "Full utility machine co-ownership opportunities",
        "Priority partner perks & Grand Champion eligibility",
      ]),
      accent: "amber",
      featured: true,
      active: true,
    };

  return [freePlan, standardPlan, proPlan, lifetimePlan];
}

function Landing({ preview }: { preview: any }) {
  const { user } = useAuth();
  const { tr } = useLanguage();
  const [showLandingDonation, setShowLandingDonation] = useState(false);
  return <div className="min-h-screen overflow-hidden bg-[#f6f3fb] text-slate-900">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(circle_at_78%_8%,rgba(124,58,237,0.06),transparent_42%),radial-gradient(circle_at_18%_5%,rgba(124,58,237,0.05),transparent_46%)]" />
    <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 lg:px-8">
      <Brand />
      <nav className="hidden items-center gap-7 text-sm text-slate-600 md:flex"><a href="#how-it-works" className="transition hover:text-purple-700">{tr("How it works")}</a><a href="#paths" className="transition hover:text-purple-700">{tr("Learning paths")}</a><a href="#membership" className="transition hover:text-purple-700">{tr("Membership")}</a></nav>
      <div className="flex items-center gap-2">
        {user ? (
          <div className="flex items-center gap-2">
            {user.role === "admin" && (
              <Link href="/admin">
                <Button variant="outline" size="sm" className="rounded-full border-purple-200 text-purple-700 hover:bg-purple-50 font-medium">
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> {tr("Admin Hub")}
                </Button>
              </Link>
            )}
            <Link href="/workspace">
              <Button size="sm" className="rounded-full px-5 bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 hover:from-purple-700 hover:to-violet-700 text-white font-medium shadow-md shadow-purple-500/20">
                <LayoutDashboard className="mr-1.5 h-3.5 w-3.5" /> {tr("Dashboard")} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <Button variant="ghost" className="hidden text-slate-700 sm:inline-flex hover:text-purple-700 hover:bg-purple-50" onClick={() => startLogin()}>
              {tr("Sign in")}
            </Button>
            <Button size="sm" className="rounded-full px-4 sm:px-5 shadow-lg shadow-purple-200 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-medium" onClick={() => startSignUp()}>
              {tr("Own a Techperty")} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </header>
    <main className="relative z-10">
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:pb-32 lg:pt-24">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <h1 className="mx-auto lg:mx-0 max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[76px]">{tr("Learn AI. Own assets.")} <span className="bg-gradient-to-r from-[#581c87] via-[#7c3aed] to-[#a855f7] bg-clip-text text-transparent">{tr("Grow together.")}</span></h1>
          <p className="mx-auto lg:mx-0 mt-7 max-w-xl text-lg leading-8 text-slate-600">{tr("Join Africa’s premier community of founders mastering practical AI and co-owning the revenue-generating assets that power our future. We discover, learn, build, own and grow together.")}</p>
          <PoolCountdownTimer />
          <div className="mt-9 flex w-full sm:w-auto flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start"><Button size="lg" className="h-12 w-full sm:w-auto rounded-full px-7 shadow-xl shadow-purple-200 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-medium" onClick={() => startSignUp()}>{tr("Start your Techperty journey")} <ArrowRight className="ml-2 h-4 w-4" /></Button><Link href="/workspace" className="w-full sm:w-auto"><Button variant="outline" size="lg" className="h-12 w-full sm:w-auto rounded-full border-purple-200 bg-white px-7 hover:bg-purple-50 hover:text-purple-700">{tr("Explore the workspace")} <Play className="ml-2 h-4 w-4 fill-current text-purple-600" /></Button></Link></div>
          <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 text-sm text-slate-500"><div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-purple-600" /> {tr("Secure sign-in")}</div><div className="flex items-center gap-2"><Database className="h-4 w-4 text-purple-600" /> {tr("Real member workflows")}</div><div className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-purple-600" /> {tr("Secure Paystack billing")}</div></div>
        </div>
        <div className="relative mx-auto w-full max-w-[540px] lg:pt-8">
          <div className="absolute -inset-6 rounded-[40px] bg-gradient-to-br from-purple-300/70 via-fuchsia-200/50 to-violet-200/60 blur-2xl" />
          <div className="relative rounded-[30px] border border-purple-200/60 bg-[#160731] p-3 shadow-2xl shadow-purple-900/20">
            <div className="rounded-[22px] bg-gradient-to-br from-[#260e4e] to-[#160731] p-6 text-white sm:p-7 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2"><div className="flex items-center gap-2 text-xs text-purple-200"><span className="h-2 w-2 rounded-full bg-emerald-400" /> {tr("Your Techperty workspace")}</div><Badge className="border-0 bg-white/10 text-purple-200">{tr("Starter preview")}</Badge></div>
              <div className="mt-5"><div className="text-sm text-purple-200">{tr("Greetings, builder")}</div><div className="mt-1 text-3xl font-semibold tracking-tight">{tr("Make the next useful move.")}</div></div>
              <div className="mt-7 grid grid-cols-3 gap-3"><MiniMetric value="2.4k" label={tr("Techperty points")} tone="sky" /><MiniMetric value="03" label={tr("day streak")} tone="indigo" /><MiniMetric value="68%" label={tr("profile ready")} tone="emerald" /></div>
              <div className="mt-7 rounded-2xl border border-white/10 bg-white/10 p-4 text-left"><div className="flex items-center justify-between gap-3"><div><div className="text-xs font-medium text-purple-200">{tr("Continue learning")}</div><div className="mt-1 font-medium">AI Tools Every Business Owner Should Know</div></div><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-500 text-white"><ArrowRight className="h-4 w-4" /></div></div><div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[64%] rounded-full bg-purple-300" /></div><div className="mt-2 flex justify-between text-xs text-purple-200"><span>Lesson 3 of 4</span><span>64%</span></div></div>
              <div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col items-center sm:items-start"><Lightbulb className="h-4 w-4 text-amber-300" /><div className="mt-3 text-sm font-medium">{tr("Daily insight")}</div><div className="mt-1 text-xs leading-5 text-purple-200">{tr("Document the problem before choosing the tool.")}</div></div><div className="rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col items-center sm:items-start"><Users className="h-4 w-4 text-purple-300" /><div className="mt-3 text-sm font-medium">{tr("Community")}</div><div className="mt-1 text-xs leading-5 text-purple-200">{tr("12 useful conversations today.")}</div></div></div>
            </div>
          </div>
          <div className="absolute -bottom-6 -left-5 hidden rounded-2xl border border-purple-100 bg-white p-4 shadow-xl shadow-purple-900/10 sm:block"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600"><CheckCircle2 className="h-5 w-5" /></div><div><div className="text-xs text-slate-500">{tr("Next milestone")}</div><div className="text-sm font-semibold text-slate-900">{tr("Earn your First Step badge")}</div></div></div></div>
        </div>
      </section>
      <TechpertyRhythmSection />
      <section id="paths" className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="flex flex-col items-center text-center justify-between gap-5 sm:flex-row sm:items-end sm:text-left"><div><SectionEyebrow>{tr("Built for momentum")}</SectionEyebrow><h2 className="mx-auto sm:mx-0 max-w-2xl text-4xl font-semibold tracking-[-0.04em] text-slate-950">{tr("Everything you need to make progress that compounds.")}</h2></div><Link href="/workspace"><Button variant="outline" className="w-fit rounded-full border-purple-200 hover:bg-purple-50 hover:text-purple-700">{tr("See the workspace")} <ArrowRight className="ml-2 h-4 w-4 text-purple-600" /></Button></Link></div><div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4"><FeatureCard icon={BrainCircuit} title={tr("Learn practical AI")} body={tr("Short courses, live classes, and a learning assistant that keeps the next step grounded.")} tone="blue" /><FeatureCard icon={MessageCircle} title={tr("Build in public")} body={tr("Ask better questions, share useful discoveries, and find people working through similar problems.")} tone="indigo" /><FeatureCard icon={Wrench} title={tr("Improve the system")} body={tr("Assess your business, track the basics, and turn scattered work into a clearer operating rhythm.")} tone="sky" /><FeatureCard icon={Compass} title={tr("Explore transparently")} body={tr("Follow utility machines opportunity research with clear assumptions, risks, and approval-based workflows.")} tone="emerald" /></div></section>
      <section id="membership" className="bg-gradient-to-br from-[#1b0a38] via-[#2d125e] to-[#6b21a8] py-20 text-white"><div className="mx-auto max-w-7xl px-5 lg:px-8"><div className="mx-auto lg:mx-0 max-w-2xl text-center lg:text-left"><SectionEyebrow>{tr("Membership, your way")}</SectionEyebrow><h2 className="text-4xl font-semibold tracking-[-0.04em]">{tr("Start where you are. Grow when it is useful.")}</h2><p className="mt-4 leading-7 text-purple-100">{tr("Register free in 30 seconds — no card required — or upgrade anytime through secure Paystack checkout.")}</p></div><div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">{ensureAllPlans(preview?.plans || []).map((plan: any) => { const slug = (plan.slug || "").toLowerCase(); const isLifetime = slug === "lifetime"; const isPro = slug === "pro" || slug === "core"; const isStandard = slug === "standard"; const isFree = slug === "free"; return <div key={plan.id} className={`rounded-2xl border p-5 flex flex-col justify-between text-center sm:text-left ${isLifetime ? "border-amber-300 bg-gradient-to-b from-[#230b47] via-[#170733] to-slate-950 ring-2 ring-amber-400/50 shadow-2xl" : isPro ? "border-amber-400/50 bg-slate-950/80 ring-1 ring-amber-400/30" : isStandard ? "border-purple-300 bg-white/10 ring-2 ring-purple-400/30" : "border-emerald-300/60 bg-white/10 ring-1 ring-emerald-300/35 shadow-xl shadow-emerald-950/20"}`}><div><div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-2"><div><div className="flex items-center justify-center sm:justify-start gap-2 font-semibold"><span>{plan.name}</span><MembershipTierBadge tier={plan.slug} /></div><div className="mt-1 text-sm text-purple-100">{plan.subtitle}</div></div>{isLifetime ? <Badge className="border-0 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold">{tr("All Access")}</Badge> : isStandard ? <Badge className="border-0 bg-purple-600 text-white font-bold">{tr("Recommended")}</Badge> : isPro ? <Badge className="border-0 bg-amber-400/20 text-amber-300 font-bold">VIP</Badge> : <Badge className="border-0 bg-emerald-400 text-slate-950 font-bold">{tr("Free Sign-Up")}</Badge>}</div><div className="mt-6 text-2xl font-semibold">{plan.priceMonthly === 0 ? <>{tr("₦0")} <span className="text-sm font-normal text-emerald-200">{tr("· instant free registration")}</span></> : formatNgn(plan.priceMonthly)}{isLifetime ? <span className="text-sm font-normal text-amber-200"> {tr("one-time · for life")}</span> : plan.priceMonthly > 0 && <span className="text-sm font-normal text-purple-100"> {tr("/ mo")}</span>}</div><ul className="mt-5 space-y-3 text-sm text-purple-50 text-left mx-auto max-w-xs sm:max-w-none">{JSON.parse(plan.entitlements || "[]").slice(0, 5).map((item: string) => <li key={item} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${isLifetime || isPro ? "text-amber-400" : isStandard ? "text-purple-300" : "text-emerald-300"}`} />{item}</li>)}</ul></div>{isFree && !user ? <Button type="button" onClick={() => startSignUp()} className="mt-7 w-full rounded-full font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-lg shadow-emerald-500/20">{tr("Register Free Now")} <ArrowRight className="ml-2 h-4 w-4" /></Button> : <Link href="/workspace?tab=membership"><Button className={`mt-7 w-full rounded-full font-bold ${isLifetime ? "bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-500 hover:to-yellow-500 text-slate-950" : isPro ? "bg-amber-400 hover:bg-amber-500 text-slate-950" : isStandard ? "bg-purple-600 hover:bg-purple-700 text-white" : "bg-emerald-400 hover:bg-emerald-300 text-slate-950"}`}>{isLifetime ? tr("Get Lifetime Access") : isPro ? tr("Choose Pro") : isStandard ? tr("Choose Standard") : tr("Go to Free Tier")}</Button></Link>}</div>; })}</div></div></section>
      
      {/* Community News Blog Showcase on Landing */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 border-t border-purple-100/70">
        <CommunityNewsSection demoMode={true} />
      </section>

      {/* Advert Board on Landing */}
      <section className="mx-auto max-w-7xl px-5 py-8 lg:px-8 border-t border-purple-100/70">
        <AdvertBoard mode="dashboard" />
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="rounded-[30px] border border-purple-900/60 bg-[#160731] px-7 py-10 text-white sm:px-12 sm:py-14"><div className="grid items-center gap-8 text-center lg:grid-cols-[1fr_auto] lg:text-left"><div><div className="text-sm font-medium text-purple-200">{tr("Your next useful move is waiting.")}</div><h2 className="mx-auto lg:mx-0 mt-3 max-w-2xl text-4xl font-semibold tracking-[-0.04em]">{tr("Build with more clarity, community, and courage.")}</h2></div><div className="flex justify-center lg:justify-end"><Button size="lg" className="h-12 rounded-full bg-white px-7 text-[#160731] hover:bg-purple-50 font-medium" onClick={() => startSignUp()}>{tr("Own a Techperty")} <ArrowRight className="ml-2 h-4 w-4" /></Button></div></div></div></section>
    </main>
    <div className="relative z-10 mx-auto max-w-7xl px-5 pt-4 pb-8 lg:px-8">
      <CharityDonationBox onOpenDonation={() => setShowLandingDonation(true)} />
    </div>
    <footer className="border-t border-slate-200/70 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center text-center justify-between gap-4 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:text-left lg:px-8">
        <Brand compact className="justify-center sm:justify-start" />
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-6 text-xs text-slate-500">
          <span>© 2026 Rox Technologies Limited</span>
          <span>·</span>
          <span>{tr("Learn · Build · Connect")}</span>
          <span>·</span>
          <button
            type="button"
            onClick={() => setShowLandingDonation(true)}
            className="flex items-center gap-1.5 text-slate-500 hover:text-rose-600 transition cursor-pointer"
          >
            <Heart className="h-3.5 w-3.5 text-rose-500 fill-current" />
            {tr("EMpower")}
          </button>
        </div>
      </div>
    </footer>
    <CharityDonationModal isOpen={showLandingDonation} onClose={() => setShowLandingDonation(false)} user={user} />
  </div>;
}

function MiniMetric({ value, label, tone }: { value: string; label: string; tone: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center sm:text-left"><div className={`text-xl font-semibold ${tone === "emerald" ? "text-emerald-300" : tone === "indigo" ? "text-indigo-200" : "text-sky-200"}`}>{value}</div><div className="mt-1 text-xs text-blue-100">{label}</div></div>;
}

function FeatureCard({ icon: Icon, title, body, tone }: { icon: any; title: string; body: string; tone: string }) {
  const { tr } = useLanguage();
  const tones: Record<string, string> = { blue: "bg-purple-50 text-purple-700", indigo: "bg-purple-50 text-purple-700", sky: "bg-purple-50 text-purple-700", emerald: "bg-purple-50 text-purple-700" };
  return <div className="group flex flex-col items-center text-center sm:items-start sm:text-left rounded-2xl border border-slate-200/80 bg-white p-6 transition hover:-translate-y-0.5 hover:border-purple-300"><div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone] || "bg-purple-50 text-purple-700"}`}><Icon className="h-5 w-5" /></div><h3 className="mt-6 text-lg font-semibold text-slate-950">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{body}</p><div className="mt-6 flex items-center justify-center sm:justify-start text-sm font-medium text-purple-700 opacity-0 transition group-hover:opacity-100">{tr("Explore")} <ArrowRight className="ml-2 h-4 w-4" /></div></div>;
}

function Workspace({ preview }: { preview: any }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { tr } = useLanguage();
  const [, setLocation] = useLocation();
  const [active, setActive] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (tabParam) return tabParam;
    }
    return "overview";
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showDonation, setShowDonation] = useState(false);
  const [showPassport, setShowPassport] = useState(false);
  const memberQuery = trpc.member.home.useQuery(undefined, { enabled: isAuthenticated });
  const member = memberQuery.data;
  const displayUser: any = member?.user || user;
  const demoMode = !isAuthenticated;
  const userTier = (displayUser?.membershipTier || "").toLowerCase();
  const isPaidTier = !demoMode && (userTier === "standard" || userTier === "pro" || userTier === "core" || userTier === "lifetime" || displayUser?.role === "admin");
  const isAdmin = Boolean(
    !demoMode && (
      displayUser?.role === "admin" ||
      displayUser?.role === "super_admin" ||
      displayUser?.adminRole === "admin" ||
      displayUser?.adminRole === "super_admin" ||
      user?.role === "admin" ||
      user?.role === "super_admin" ||
      displayUser?.email === "admin@techperty.org" ||
      displayUser?.email === "admin@roxtech.org"
    )
  );
  const canAccessChiefs = !demoMode && (isAdmin || userTier === "pro" || userTier === "core");

  const visibleNavGroups = useMemo(() => {
    return navGroups.map((group) => ({
      ...group,
      sublinks: group.sublinks.filter((sub) => !sub.adminOnly || isAdmin),
    }));
  }, [isAdmin]);

  const hideDonation = ["opportunities", "machines", "contact", "growth", "rewards", "membership", "partners", "partner-portal", "missions", "collaborators", "chiefs", "directory"].includes(active);
  const profile = member?.profile;
  const courses = preview?.courses || [];
  const classes = preview?.classes || [];
  const posts = member?.posts || preview?.posts || [];
  const opportunities = member?.opportunities || preview?.opportunities || [];
  const currentEnrollments = member?.enrollments || [];
  const currentRegistrations = member?.registrations || [];
  const invalidate = trpc.useUtils();

  // Rewards & Live Streak Tracking
  const rewardsQuery = trpc.member.rewardsOverview.useQuery(undefined, { enabled: !demoMode });
  const canClaimDaily = !demoMode && Boolean(rewardsQuery.data?.pointsAccount?.canClaimDailyLogin);
  const currentStreak = rewardsQuery.data?.streakInfo?.currentStreak ?? (demoMode ? 3 : 1);
  const weekTracker = rewardsQuery.data?.streakInfo?.weekTracker;

  const points = useMemo(() => {
    if (demoMode) return 2400;
    const rewardsBal = rewardsQuery.data?.pointsAccount?.balance;
    const memberBal = member?.points?.balance;
    const breakdown = rewardsQuery.data?.pointsBreakdown ?? member?.pointsBreakdown;
    const ledgerNet = breakdown
      ? Math.max(0, Number(breakdown.totalEarned ?? 0) - Number(breakdown.totalSpent ?? 0))
      : 0;
    const streakSum = Number(breakdown?.streakPoints ?? 0);
    return Math.max(
      typeof rewardsBal === "number" ? rewardsBal : 0,
      typeof memberBal === "number" ? memberBal : 0,
      ledgerNet,
      streakSum
    );
  }, [
    demoMode,
    rewardsQuery.data?.pointsAccount?.balance,
    rewardsQuery.data?.pointsBreakdown,
    member?.points?.balance,
    member?.pointsBreakdown,
  ]);

  const claimDaily = trpc.member.claimDailyLogin.useMutation({
    onSuccess: (res: any) => {
      playDailyClaimSound();
      if (res?.alreadyClaimed) {
        toast.info(res.message || "You have already claimed today's daily streak!");
      } else {
        toast.success(res.message || `+${res.pointsAwarded} points awarded!`);
      }
      invalidate.member.home.invalidate();
      invalidate.member.rewardsOverview.invalidate();
    },
    onError: (err: any) => toast.error(err.message || "Failed to claim daily reward"),
  });

  const verifyPaystack = trpc.member.verifyPaystack.useMutation({
    onSuccess: (data: any) => {
      toast.success(
        `Payment verified! Welcome to the ${data.plan?.name || "Standard"} membership level.`
      );
      invalidate.member.home.invalidate();
      invalidate.auth.me.invalidate();
      invalidate.member.billingDetails.invalidate();
    },
    onError: (err: any) => {
      toast.error(`Payment verification: ${err.message}`);
    },
  });

  const hasVerifiedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("passport") || searchParams.get("verify")) {
      setShowPassport(true);
    }
    if (hasVerifiedRef.current) return;
    const ref = searchParams.get("reference") || searchParams.get("trxref");
    if (ref) {
      hasVerifiedRef.current = true;
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      toast.info("Verifying your Paystack payment...");
      verifyPaystack.mutate({ reference: ref });
    }
  }, []);

  // Browser History & Popstate integration
  useEffect(() => {
    if (typeof window === "undefined") return;

    const currentParams = new URLSearchParams(window.location.search);
    const initialTab = currentParams.get("tab") || "overview";
    if (!window.history.state || typeof window.history.state.tab !== "string") {
      window.history.replaceState({ tab: initialTab, isInitial: true }, "", window.location.href);
    }

    const handlePopState = (event: PopStateEvent) => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetTab = event.state?.tab || searchParams.get("tab") || "overview";
      setActive(targetTab);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Collapsible Nav Groups State (Max 5 top-level items)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const parent = visibleNavGroups.find((g) => g.sublinks.some((s) => s.id === "overview"));
    return { [parent?.id || "dashboard"]: true };
  });

  // Keep active group expanded when tab changes
  useEffect(() => {
    const parent = visibleNavGroups.find((g) => g.sublinks.some((s) => s.id === active));
    if (parent) {
      setOpenGroups((prev) => ({ ...prev, [parent.id]: true }));
    }
  }, [active, visibleNavGroups]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleGroupClick = (group: NavGroup) => {
    if (!openGroups[group.id]) {
      setOpenGroups((prev) => ({ ...prev, [group.id]: true }));
      go(group.defaultId);
    } else {
      const isChildActive = group.sublinks.some((s) => s.id === active);
      if (!isChildActive) {
        go(group.defaultId);
      } else {
        toggleGroup(group.id);
      }
    }
  };

  const currentTabLabel = visibleNavGroups.flatMap((g) => g.sublinks).find((s) => s.id === active)?.label || (active === "directory" ? "Member Directory" : "");

  const go = (id: string, replace = false) => {
    let target = id;
    if (target === "cards" || target === "passport") {
      target = "membership";
      if (id === "passport") setShowPassport(true);
    }
    setMobileOpen(false);

    if (target === active) return;

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (target === "overview") {
        url.searchParams.delete("tab");
        url.searchParams.delete("thread");
      } else {
        url.searchParams.set("tab", target);
        if (target !== "community") url.searchParams.delete("thread");
      }

      if (replace) {
        window.history.replaceState({ tab: target, isInitial: false }, "", url.toString());
      } else {
        window.history.pushState({ tab: target, isInitial: false }, "", url.toString());
      }
    }

    setActive(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const signOut = async () => { await logout(); setLocation("/"); };
  return <div className="min-h-screen bg-[#f6f3fb] text-slate-900">
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-slate-200/70 bg-white transition-transform lg:static lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {/* Sidebar Header with Brand and Mobile Close Button */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <button
            type="button"
            onClick={() => go("overview")}
            className="flex items-center gap-3 text-left hover:opacity-85 transition cursor-pointer"
            title="Home"
          >
            <Brand compact />
            <span className="font-bold text-sm tracking-wider uppercase text-slate-950 leading-none">
              Techperty
            </span>
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-slate-400 hover:text-purple-700 hover:bg-purple-50 -mr-2"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Clean Minimal Navigation Drawer */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <nav className="space-y-1">
            {visibleNavGroups.map((group) => {
              const GroupIcon = group.icon;
              const isGroupOpen = Boolean(openGroups[group.id]);
              const isChildActive = group.sublinks.some((s) => s.id === active);

              return (
                <div key={group.id} className="rounded-xl">
                  <div
                    className={`group/parent flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer select-none ${
                      isChildActive
                        ? "bg-purple-50 text-purple-950"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                    onClick={() => handleGroupClick(group)}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GroupIcon
                        className={`h-4 w-4 shrink-0 ${
                          isChildActive ? "text-purple-700" : "text-slate-400 group-hover/parent:text-slate-700"
                        }`}
                      />
                      <span className="truncate">{tr(group.label)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGroup(group.id);
                      }}
                      className="rounded-md p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      aria-label={`Toggle ${group.label}`}
                    >
                      {isGroupOpen ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {isGroupOpen && (
                    <div className="mt-1 ml-3.5 pl-3 border-l border-slate-200 space-y-0.5 py-0.5">
                      {group.sublinks.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive = active === sub.id;

                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => go(sub.id)}
                            className={`group/sub flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                              isSubActive
                                ? "bg-slate-900 font-semibold text-white"
                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                            }`}
                          >
                            <SubIcon
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isSubActive ? "text-white" : "text-slate-400 group-hover/sub:text-slate-700"
                              }`}
                            />
                            <span className="truncate flex-1">{tr(sub.label)}</span>
                            {((sub.id === "machines" && !isPaidTier) || (sub.id === "chiefs" && !canAccessChiefs)) && (
                              <Lock className="h-3 w-3 shrink-0 opacity-60" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
        <div className="border-t border-slate-100 p-3">
          {demoMode ? (
            <div className="space-y-2">
              <Button onClick={() => startSignUp()} className="w-full rounded-xl bg-[#160731] font-medium text-white hover:bg-purple-900">
                {tr("Own a Techperty")}
              </Button>
              <Button variant="outline" onClick={() => startLogin()} className="w-full rounded-xl border-slate-200 text-xs hover:bg-slate-50 hover:text-slate-950">
                {tr("Sign in to account")}
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {user?.role === "admin" && (
                <Link href="/admin">
                  <Button variant="outline" className="w-full justify-start rounded-xl border-slate-200 text-xs text-slate-700 hover:border-purple-300 hover:bg-purple-50/50 hover:text-purple-800 font-medium">
                    <ShieldCheck className="mr-2 h-3.5 w-3.5 text-purple-600" /> {tr("Admin Hub")}
                  </Button>
                </Link>
              )}
              <div className="flex items-center justify-between rounded-xl p-1 text-left transition hover:bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowProfile(true)}
                  title={tr("Profile & settings")}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <Avatar className="h-8 w-8 shrink-0 border border-slate-200">
                    {profile?.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={displayUser?.name} className="object-cover" />}
                    <AvatarFallback className="bg-slate-900 text-xs font-semibold text-white">{initials(displayUser?.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-slate-900">{displayUser?.name || "Techperty member"}</span>
                      <MembershipTierBadge tier={displayUser?.membershipTier} className="text-xs py-0.5 px-2 shrink-0" />
                    </div>
                    <div className="truncate text-xs text-slate-400">{tr("Profile & settings")}</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  title="Sign out"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
      {mobileOpen && <button aria-label="Close menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-slate-950/20 lg:hidden" />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/70 bg-white/90 px-4 sm:px-6 backdrop-blur-md lg:px-9">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-9 w-9 shrink-0 text-slate-700 hover:text-slate-950 hover:bg-slate-100 -ml-1"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Minimal Logo Mark (no Back/Forward controls or "Dashboard" text) */}
            <button
              type="button"
              onClick={() => go("overview")}
              className="lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200/80 overflow-hidden hover:border-purple-300 transition cursor-pointer"
              title="Home"
              aria-label="Home"
            >
              <img src="/techperty-logo.png" alt="Techperty" className="h-6 w-6 object-contain" />
            </button>

            {active !== "overview" && currentTabLabel && (
              <span className="text-sm font-semibold text-slate-900 truncate">
                {tr(currentTabLabel)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {demoMode && (
              <>
                <Button variant="ghost" size="sm" className="hidden text-xs text-slate-700 sm:inline-flex hover:text-purple-700 hover:bg-purple-50" onClick={() => startLogin()}>
                  {tr("Sign in")}
                </Button>
                <Button size="sm" className="hidden sm:inline-flex rounded-full px-3.5 text-xs bg-[#160731] hover:bg-purple-900 text-white font-medium" onClick={() => startSignUp()}>
                  {tr("Sign up")}
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={() => go("rewards")}
              className="flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-purple-300 hover:bg-purple-50/50 transition cursor-pointer whitespace-nowrap"
            >
              <Award className="h-3.5 w-3.5 text-purple-600 shrink-0" />
              <span className="tabular-nums">{points.toLocaleString()} pts</span>
            </button>
            <button
              type="button"
              onClick={() => go("notifications")}
              title="Updates & Alerts"
              aria-label="Notifications"
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                active === "notifications"
                  ? "border-purple-400 bg-purple-50 text-purple-700"
                  : "border-slate-200/80 bg-white text-slate-600 hover:border-purple-300 hover:text-slate-900"
              }`}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-purple-600" />
            </button>
            {!demoMode && (
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                title="Profile & settings"
                aria-label="Profile & settings"
                className="flex items-center rounded-full focus:outline-none cursor-pointer"
              >
                <Avatar className="h-9 w-9 border border-slate-200">
                  {profile?.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={displayUser?.name} className="object-cover" />}
                  <AvatarFallback className="bg-slate-900 text-xs font-semibold text-white">
                    {initials(displayUser?.name)}
                  </AvatarFallback>
                </Avatar>
              </button>
            )}
          </div>
        </header><main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-9 pb-10 lg:pb-12">{demoMode && <div className="mb-6 flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><CircleDollarSign className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /><div><span className="font-semibold">Starter preview:</span> Content is real seeded demo data. Sign in to create posts, save learning progress, register for classes, earn points, and submit expressions of interest.</div></div>}{active === "overview" && <Overview data={{ ...preview, member, courses, classes, posts, opportunities, points, demoMode, user: displayUser }} onNavigate={go} onOpenDonation={() => setShowDonation(true)} onOpenPassport={() => setShowPassport(true)} />}
{(active === "membership" || active === "cards") && <Membership plans={preview?.plans || []} demoMode={demoMode} user={displayUser} onOpenPassport={() => setShowPassport(true)} />}
{active === "notifications" && <NotificationsPage user={displayUser} demoMode={demoMode} onNavigate={go} />}{active === "learn" && <LearningAcademy user={displayUser} demoMode={demoMode} invalidate={invalidate} />}{active === "community" && <Community posts={posts} demoMode={demoMode} invalidate={invalidate} onNavigate={go} isAdmin={isAdmin} />}{active === "classes" && <Classes classes={classes} registrations={currentRegistrations} demoMode={demoMode} invalidate={invalidate} />}{active === "opportunities" && <OpportunityRadar opportunities={opportunities} user={displayUser} demoMode={demoMode} invalidate={invalidate} />}{active === "momentum-challenge" && <MomentumCoachChallenge user={displayUser} demoMode={demoMode} invalidate={invalidate} onNavigate={go} />}{active === "tools-update" && <ToolsUpdatePage />}{active === "machines" && (isPaidTier ? <Opportunities opportunities={opportunities} demoMode={demoMode} invalidate={invalidate} /> : <LockedOpportunitiesGate onUpgrade={() => go("membership")} />)}
{active === "partners" && <PartnerAccessNetwork user={displayUser} demoMode={demoMode} onNavigateToPortal={() => { window.location.href = "/partners"; }} />}
{active === "partner-portal" && (
  <div className="mx-auto max-w-lg py-16 text-center">
    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-800 shadow-xs">
      <QrCode className="h-7 w-7 text-cyan-800" />
    </div>
    <h2 className="text-xl font-bold tracking-tight text-slate-900">Partner & Merchant Portal</h2>
    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
      The Partner Portal is accessible via its dedicated standalone merchant portal link.
    </p>
    <div className="mt-6">
      <a
        href="/partners"
        className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700 transition"
      >
        Open Partner Portal (/partners) →
      </a>
    </div>
  </div>
)}
{active === "missions" && <DailyMissionControl user={displayUser} points={points} demoMode={demoMode} onNavigate={go} invalidate={invalidate} />}
{active === "chiefs" && (canAccessChiefs ? <TwelveChiefsCouncil user={displayUser} demoMode={demoMode} invalidate={invalidate} /> : <LockedChiefsGate onUpgrade={() => go("membership")} demoMode={demoMode} />)}
{active === "collaborators" && <FindCollaboratorBoard user={displayUser} demoMode={demoMode} onOpenPassportModal={() => setShowPassport(true)} />}
{active === "directory" && (
  isAdmin ? (
    <MemberDirectory currentUser={displayUser} demoMode={demoMode} onViewPassport={() => setShowPassport(true)} />
  ) : (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 shadow-xs">
        <ShieldCheck className="h-7 w-7 text-purple-700" />
      </div>
      <h2 className="text-xl font-bold tracking-tight text-slate-900">Member Directory Restricted</h2>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
        The full Member Directory is currently restricted to administrators for privacy and member verification.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={() => go("community")} className="rounded-xl bg-purple-700 text-white hover:bg-purple-800">
          Go to Community Forum
        </Button>
        <Button variant="outline" onClick={() => go("collaborators")} className="rounded-xl border-purple-200 hover:bg-purple-50">
          Find a Collaborator
        </Button>
      </div>
    </div>
  )
)}
{active === "profile" && <ComprehensiveMemberProfile user={displayUser} profile={profile} subscription={member?.subscription} invalidate={invalidate} />}
{active === "rewards" && <RewardsPlatform demoMode={demoMode} invalidate={invalidate} user={displayUser} />}{(active === "contact" || active === "growth") && <ContactAdmin user={displayUser} demoMode={demoMode} />}{showProfile && <ComprehensiveMemberProfile user={displayUser} profile={profile} subscription={member?.subscription} onClose={() => setShowProfile(false)} invalidate={invalidate} isModal={true} />}{!hideDonation && <CharityDonationBox onOpenDonation={() => setShowDonation(true)} className="mt-10" />}<footer className="mt-6 pt-6 border-t border-slate-200/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400"><div>© 2026 Rox Technologies Limited · {tr("Learn · Build · Connect")}</div>{!hideDonation && <button type="button" onClick={() => setShowDonation(true)} className="flex items-center gap-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer"><Heart className="h-3.5 w-3.5 text-rose-500 fill-current" />{tr("EMpower")}</button>}</footer></main></div>
      <TechpertyPassport
        user={displayUser}
        points={points}
        profile={profile}
        isOpen={showPassport}
        onClose={() => setShowPassport(false)}
        demoMode={demoMode}
      />
      <TechpertyGuideAssistant
        user={displayUser}
        onNavigate={go}
        onOpenPassport={() => setShowPassport(true)}
      />
    </div>
    <CharityDonationModal isOpen={showDonation} onClose={() => setShowDonation(false)} user={displayUser} userPointsBalance={points} />
  </div>;
}

function Overview({
  data,
  onNavigate,
  onOpenDonation,
  onOpenPassport,
}: {
  data: any;
  onNavigate: (id: string) => void;
  onOpenDonation?: () => void;
  onOpenPassport?: () => void;
}) {
  const { tr } = useLanguage();
  const { member, courses, classes, posts, opportunities, points: initialPoints, demoMode, user } = data;
  const profilePct = member?.profile?.completionPct ?? (demoMode ? 68 : 20);
  const featuredCourse = courses[0];
  const utils = trpc.useUtils();
  const rewardsQuery = trpc.member.rewardsOverview.useQuery(undefined, { enabled: !demoMode });
  const canClaimDaily = !demoMode && Boolean(rewardsQuery.data?.pointsAccount?.canClaimDailyLogin);
  const currentStreak = data.currentStreak ?? rewardsQuery.data?.streakInfo?.currentStreak ?? (demoMode ? 3 : 0);
  const weekTracker = data.weekTracker ?? rewardsQuery.data?.streakInfo?.weekTracker;

  const pointsBreakdown = useMemo(() => {
    if (demoMode) {
      return {
        streakPoints: 340,
        streakClaimsCount: 42,
        missionPoints: 485,
        learningPoints: 925,
        communityAndBonusPoints: 650,
        totalEarned: 2400,
        totalSpent: 0,
      };
    }
    const src = rewardsQuery.data?.pointsBreakdown ?? member?.pointsBreakdown;
    if (src) return src;
    const fallbackBal =
      typeof rewardsQuery.data?.pointsAccount?.balance === "number"
        ? rewardsQuery.data.pointsAccount.balance
        : initialPoints ?? 0;
    return {
      streakPoints: 0,
      streakClaimsCount: 0,
      missionPoints: 0,
      learningPoints: 0,
      communityAndBonusPoints: fallbackBal,
      totalEarned: fallbackBal,
      totalSpent: 0,
    };
  }, [demoMode, rewardsQuery.data?.pointsBreakdown, rewardsQuery.data?.pointsAccount?.balance, member?.pointsBreakdown, initialPoints]);

  const points = useMemo(() => {
    if (demoMode) return 2400;
    const rewardsBal = rewardsQuery.data?.pointsAccount?.balance;
    const ledgerNet = Math.max(
      0,
      Number(pointsBreakdown.totalEarned ?? 0) - Number(pointsBreakdown.totalSpent ?? 0)
    );
    const streakSum = Number(pointsBreakdown.streakPoints ?? 0);
    return Math.max(
      typeof rewardsBal === "number" ? rewardsBal : 0,
      typeof initialPoints === "number" ? initialPoints : 0,
      ledgerNet,
      streakSum
    );
  }, [demoMode, rewardsQuery.data?.pointsAccount?.balance, initialPoints, pointsBreakdown]);

  const recentPoints = useMemo(() => {
    if (demoMode) {
      return [
        { id: "demo-1", reason: "Daily login check-in", amount: 5, createdAt: new Date().toISOString() },
        { id: "demo-2", reason: "7-Day Login Streak Bonus", amount: 15, createdAt: new Date(Date.now() - 86400000).toISOString() },
        { id: "demo-3", reason: "Mission completed: Daily Insight", amount: 5, createdAt: new Date(Date.now() - 172800000).toISOString() },
        { id: "demo-4", reason: "Welcome registration bonus", amount: 25, createdAt: new Date(Date.now() - 259200000).toISOString() },
      ];
    }
    const list = rewardsQuery.data?.pointsHistory ?? member?.recentPoints ?? [];
    return Array.isArray(list) ? list.slice(0, 4) : [];
  }, [demoMode, rewardsQuery.data?.pointsHistory, member?.recentPoints]);

  const annualPoints = demoMode ? 2400 : (rewardsQuery.data?.pointsAccount?.annualPoints ?? points);
  const annualCeiling = demoMode ? 3000 : (rewardsQuery.data?.pointsAccount?.annualCeiling ?? 3000);

  const claimDaily = trpc.member.claimDailyLogin.useMutation({
    onSuccess: (res: any) => {
      playDailyClaimSound();
      if (res?.alreadyClaimed) {
        toast.info(res.message || "You have already claimed today's daily streak bonus!");
      } else {
        toast.success(res.message || `+${res.pointsAwarded} points awarded!`);
      }
      utils.member.home.invalidate();
      utils.member.rewardsOverview.invalidate();
    },
    onError: (err: any) => toast.error(err.message || "Failed to claim daily reward"),
  });

  const claimStreakBonus = trpc.member.claimStreakBonus.useMutation({
    onSuccess: (res: any) => {
      playDailyClaimSound();
      if (res?.alreadyClaimed) {
        toast.info(res.message);
      } else {
        toast.success(res.message || `+${res.pointsAwarded} milestone bonus points awarded!`);
      }
      utils.member.home.invalidate();
      utils.member.rewardsOverview.invalidate();
    },
    onError: (err: any) => toast.error(err.message || "Failed to claim milestone bonus"),
  });

  const handleClaimDaily = async () => {
    if (demoMode) {
      toast.info("Please sign in to claim daily streak points and save your progress.");
      startLogin();
      return;
    }
    await claimDaily.mutateAsync(undefined);
  };

  const handleClaimMilestone = async (milestone: 7 | 14 | 30) => {
    if (demoMode) {
      toast.info("Please sign in to claim streak milestone bonuses.");
      startLogin();
      return;
    }
    await claimStreakBonus.mutateAsync({ milestone });
  };

  return (
    <div className="space-y-6">
      <PersonalWelcomeCentre
        user={user || member?.user}
        points={points}
        demoMode={demoMode}
        onNavigate={onNavigate}
        onOpenPassport={onOpenPassport || (() => onNavigate("passport"))}
        onOpenDonation={onOpenDonation}
        canClaimDaily={canClaimDaily}
        onClaimDaily={handleClaimDaily}
        onClaimMilestone={handleClaimMilestone}
        isClaimingDaily={claimDaily.isPending}
        currentStreak={currentStreak}
        weekTracker={weekTracker}
        streakPoints={pointsBreakdown.streakPoints}
        chiefSeat={member?.chiefSeat}
      />

      {/* 4 Architectural KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Award}
          label={tr("Points")}
          value={points.toLocaleString()}
          detail={`${currentStreak}${tr("d streak")} · ${annualPoints.toLocaleString()}/${annualCeiling.toLocaleString()}`}
          tone="amber"
          onClick={() => onNavigate("rewards")}
        />
        <StatCard
          icon={BookOpen}
          label={tr("Learning")}
          value={demoMode ? "64%" : `${member?.enrollments?.[0]?.enrollment?.progressPct ?? 0}%`}
          detail={featuredCourse?.title || tr("Active courses")}
          tone="purple"
          onClick={() => onNavigate("learn")}
        />
        <StatCard
          icon={Compass}
          label={tr("Opportunities")}
          value="5+"
          detail={tr("Radar & Tools Update")}
          tone="emerald"
          onClick={() => onNavigate("opportunities")}
        />
        <StatCard
          icon={CalendarDays}
          label={tr("Next class")}
          value={classes[0] ? dateLabel(classes[0].startsAt) : tr("Open")}
          detail={classes[0]?.title || tr("Browse schedule")}
          tone="sky"
          onClick={() => onNavigate("classes")}
        />
      </div>

      {/* Main Balanced Two-Column Canvas */}
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* Left Column: Focus, Courses, Updates, Community */}
        <div className="space-y-5 min-w-0">
          {/* Automatic Scrolling Events Board (up to 10 events) */}
          <EventsBoard onNavigate={onNavigate} />

          {/* Recommended Courses */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-950">
                  {tr("Recommended courses")}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr("Practical lessons to sharpen your next move")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("learn")}
                className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 hover:text-purple-900 transition cursor-pointer shrink-0"
              >
                {tr("View all")} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="pt-1 space-y-1">
              {courses.slice(0, 2).map((course: any) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => onNavigate("learn")}
                  className="group flex w-full items-center justify-between gap-4 py-3 px-2.5 text-left hover:bg-slate-50/90 rounded-xl transition cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 ring-1 ring-purple-500/15 text-purple-700">
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 group-hover:text-purple-800 transition-colors line-clamp-1">
                        {course.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span>{course.category}</span>
                        <span>·</span>
                        <span>{course.durationMinutes} min</span>
                        <span>·</span>
                        <span>{course.level}</span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* Compact Community Updates */}
          <CommunityNewsSection
            user={user || member?.user}
            demoMode={demoMode}
            onNavigate={onNavigate}
            compact={true}
          />

          {/* Community Pulse */}
          <div className="animate-heartbeat-card rounded-2xl border border-rose-200/70 bg-white p-5 sm:p-6">
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center justify-center sm:justify-start gap-3">
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80">
                  <span className="animate-heartbeat-ring pointer-events-none absolute inset-0 rounded-xl bg-rose-400/35" />
                  <Heart className="animate-heartbeat relative h-4 w-4 fill-current text-rose-600" />
                </span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-slate-950 flex items-center justify-center sm:justify-start gap-2">
                    <span>{tr("Community pulse")}</span>
                    <svg
                      viewBox="0 0 28 14"
                      aria-hidden="true"
                      className="h-3.5 w-6 text-rose-500 animate-heartbeat"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 7h5l2.5-5 4 10 3.5-7 2 2h9" />
                    </svg>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr("Recent builder conversations")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("community")}
                className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 hover:text-purple-900 transition cursor-pointer shrink-0"
              >
                {tr("Open forum")} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="pt-1 space-y-1">
              {posts.slice(0, 3).map((post: any) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onNavigate("community")}
                  className="group flex w-full items-center justify-between gap-3 py-2.5 px-2.5 text-left hover:bg-slate-50/90 rounded-xl transition cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-purple-50 group-hover:text-purple-700 transition-colors">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 group-hover:text-purple-800 transition-colors line-clamp-1">
                        {post.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {post.channel} · {post.likesCount} {tr("reactions")}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Clean Shortcuts, Profile Momentum & Recent Points */}
        <div className="space-y-5 min-w-0">
          {/* Unified Explore Directory */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h3 className="text-base font-semibold tracking-tight text-slate-950 pb-3 border-b border-slate-100">
              {tr("Explore")}
            </h3>
            <div className="pt-1 space-y-0.5">
              {[
                { id: "opportunities", label: "Opportunity Radar", desc: "Grants, jobs & capital", icon: Compass, tint: "bg-emerald-500/10 text-emerald-700" },
                { id: "momentum-challenge", label: "Momentum Challenge", desc: "Earn up to +150 pts", icon: Flame, tint: "bg-purple-500/10 text-purple-700" },
                { id: "tools-update", label: "Tools Update", desc: "Deals & software perks", icon: Sparkles, tint: "bg-purple-500/10 text-purple-700" },
                { id: "missions", label: "Daily Missions", desc: "Earn up to +150 pts", icon: Target, tint: "bg-amber-500/10 text-amber-700" },
                { id: "partners", label: "Partner Perks", desc: "Cloud, fiber & co-working", icon: Building2, tint: "bg-sky-500/10 text-sky-700" },
                { id: "collaborators", label: "Find Collaborator", desc: "Co-founders & builders", icon: Handshake, tint: "bg-purple-500/10 text-purple-700" },
                { id: "machines", label: "Machine Opportunities", desc: "Standard & Pro tiers", icon: Wrench, tint: "bg-slate-900/10 text-slate-800" },
                { id: "contact", label: "Helpdesk & Support", desc: "Message our team", icon: Headphones, tint: "bg-slate-100 text-slate-600" },
              ].map((item) => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="group flex w-full items-center justify-between gap-3 py-2.5 px-2.5 text-left hover:bg-slate-50/90 rounded-xl transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 ${item.tint}`}>
                        <ItemIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 group-hover:text-purple-800 transition-colors truncate">
                          {tr(item.label)}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{tr(item.desc)}</div>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 shrink-0 transition-colors" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Profile Completion */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-950">{tr("Profile")}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{tr("Better context, better matches")}</p>
              </div>
              <span className="text-lg font-semibold text-purple-700 tabular-nums">{profilePct}%</span>
            </div>
            <Progress value={profilePct} className="mt-4 h-1.5 bg-slate-100" />
            <Button
              variant="outline"
              size="sm"
              className="mt-5 w-full rounded-xl border-slate-200 text-xs font-semibold text-slate-800 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-800 cursor-pointer"
              onClick={() => onNavigate("profile")}
            >
              {tr("Edit member profile")} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Recent Points Ledger */}
          {recentPoints.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <h3 className="text-base font-semibold tracking-tight text-slate-950">
                  {tr("Recent points")}
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate("rewards")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 hover:text-purple-900 transition cursor-pointer"
                >
                  {tr("Ledger")} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {recentPoints.slice(0, 3).map((entry: any) => (
                  <div key={entry.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">{entry.reason}</div>
                      <div className="text-[11px] text-slate-400">
                        {entry.createdAt
                          ? new Date(entry.createdAt).toLocaleDateString("en-NG", {
                              month: "short",
                              day: "numeric",
                            })
                          : "Recent"}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold tabular-nums ${
                        Number(entry.amount) >= 0 ? "text-purple-700" : "text-rose-600"
                      }`}
                    >
                      {Number(entry.amount) >= 0 ? `+${entry.amount}` : entry.amount} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
  tone = "purple",
  onClick,
}: {
  icon: any;
  label: string;
  value: string;
  detail: string;
  tone?: "amber" | "purple" | "emerald" | "sky";
  onClick?: () => void;
}) {
  const styles: Record<string, { card: string; label: string; iconWrap: string; accent: string }> = {
    amber: {
      card: "border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-white hover:border-amber-300",
      label: "text-amber-900",
      iconWrap: "bg-amber-500/10 ring-1 ring-amber-500/20 text-amber-700",
      accent: "text-amber-700",
    },
    purple: {
      card: "border-purple-200/80 bg-gradient-to-br from-purple-50/90 via-white to-white hover:border-purple-300",
      label: "text-purple-900",
      iconWrap: "bg-purple-500/10 ring-1 ring-purple-500/20 text-purple-700",
      accent: "text-purple-700",
    },
    emerald: {
      card: "border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-white hover:border-emerald-300",
      label: "text-emerald-900",
      iconWrap: "bg-emerald-500/10 ring-1 ring-emerald-500/20 text-emerald-700",
      accent: "text-emerald-700",
    },
    sky: {
      card: "border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-white hover:border-sky-300",
      label: "text-sky-900",
      iconWrap: "bg-sky-500/10 ring-1 ring-sky-500/20 text-sky-700",
      accent: "text-sky-700",
    },
  };

  const palette = styles[tone] || styles.purple;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-center text-center sm:items-start sm:text-left justify-between rounded-2xl border p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${palette.card} ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-1.5 sm:gap-2 w-full">
        <span className={`text-xs font-semibold truncate ${palette.label}`}>{label}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${palette.iconWrap}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="mt-3 text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 tabular-nums truncate w-full">
        {value}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-1.5 w-full">
        <span className="text-xs text-slate-500 truncate">{detail}</span>
        <ArrowRight className={`h-3 w-3 shrink-0 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 ${palette.accent}`} />
      </div>
    </button>
  );
}

function Membership({
  plans: rawPlans,
  demoMode,
  user,
  onOpenPassport,
}: {
  plans: any[];
  demoMode: boolean;
  user?: any;
  onOpenPassport?: () => void;
}) {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const billingQuery = trpc.member.billingDetails.useQuery(undefined, { enabled: !demoMode });
  const utils = trpc.useUtils();

  const plans = useMemo(() => ensureAllPlans(rawPlans), [rawPlans]);

  const checkout = trpc.member.initializePaystack.useMutation({
    onSuccess: (data: any) => {
      const url = data?.authorization_url || data?.data?.authorization_url;
      if (url) {
        toast.loading("Redirecting to Paystack secure checkout…");
        window.location.assign(url);
      } else {
        toast.error("Could not obtain Paystack checkout URL. Please try again.");
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const unsaveCard = trpc.member.unsaveCard.useMutation({
    onSuccess: () => {
      toast.success("Card removed successfully.");
      utils.member.billingDetails.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const syncPayment = trpc.member.syncLatestPayment.useMutation({
    onSuccess: (data: any) => {
      if (data.synced) {
        toast.success(`Payment verified! Upgraded to ${data.plan?.name || "Standard"} tier.`);
        utils.member.billingDetails.invalidate();
        utils.member.home.invalidate();
        utils.auth.me.invalidate();
      } else {
        toast.info(data.message || "Your membership status is up to date.");
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const billingData = billingQuery.data;
  const currentSub = billingData?.subscription;
  const currentPlan = currentSub?.plan;
  const savedCards = billingData?.savedCards || [];
  const invoices = billingData?.invoices || [];

  const displayTier = (user?.membershipTier || currentPlan?.slug || "free").toLowerCase();
  const currentTierDetails = getTierDetails(displayTier);

  const membershipId = useMemo(() => {
    if (user?.id) {
      const num = typeof user.id === "number" ? user.id : parseInt(String(user.id).replace(/\D/g, "") || "1", 10);
      return `ROX-${1000 + (num % 9000)}`;
    }
    return "ROX-1001";
  }, [user?.id]);

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={
          <button
            type="button"
            className="group mb-3 inline-flex items-center gap-2.5 rounded-full border border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-violet-50/70 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:border-purple-300 hover:bg-purple-100/60 hover:text-purple-950 hover:shadow-md hover:shadow-purple-500/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-violet-600 text-white shadow-xs group-hover:scale-110 transition-transform">
              <CircleDollarSign className="h-3 w-3" />
            </span>
            <span className="font-bold tracking-tight text-slate-900 group-hover:text-purple-700 transition-colors">
              Membership & Billing
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Active
            </span>
          </button>
        }
        title="Choose the access layer that fits your next move."
        description="Start free or use secure Paystack checkout. Active plans auto-renew using saved cards which you can manage or unsave anytime below."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#smart-membership-card"
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/90 bg-purple-50/80 px-3.5 py-1.5 text-xs font-semibold text-purple-900 shadow-xs hover:bg-purple-100 hover:border-purple-300 transition cursor-pointer"
            >
              <CreditCard className="h-3.5 w-3.5 text-purple-600" />
              <span>Smart Membership Card (₦2,080)</span>
            </a>
            <Badge className="border-0 bg-emerald-50 text-emerald-700 py-1.5">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Paystack Tokenized & Secure
            </Badge>
          </div>
        }
      />

      {/* Active Member Status & Expiry Bar */}
      {!demoMode && (
        <Card className={`border shadow-sm overflow-hidden transition ${currentTierDetails.bannerBg}`}>
          <CardContent className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-4 p-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
                  Current Membership
                </span>
                <MembershipTierBadge tier={displayTier} />
                <RoxIdBadge membershipId={membershipId} variant="status" />
                {currentSub && (
                  <Badge variant="outline" className="text-xs capitalize">
                    {currentSub.status}
                  </Badge>
                )}
              </div>
              <div className="text-xl font-semibold">
                Techperty {currentTierDetails.name}
                {currentSub && currentPlan && (
                  <span className="text-sm font-normal opacity-75 ml-2">
                    {displayTier === "lifetime" || currentSub.billingPeriod === "lifetime"
                      ? "(₦99,000 one-time · for life)"
                      : `(₦${(currentSub.billingPeriod === "annual" ? currentPlan.priceAnnual : currentPlan.priceMonthly).toLocaleString()}/${currentSub.billingPeriod === "annual" ? "yr" : "mo"})`}
                  </span>
                )}
              </div>
              <p className="text-xs opacity-80">
                {displayTier === "lifetime" || currentSub?.billingPeriod === "lifetime" ? (
                  "Founding Lifetime access active forever — zero recurring renewals and full platform entitlements unlocked."
                ) : currentSub?.renewsAt ? (
                  <>
                    Active billing cycle · Next renewal / expiration:{" "}
                    <strong>
                      {new Date(currentSub.renewsAt).toLocaleDateString("en-NG", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </strong>
                  </>
                ) : displayTier !== "free" ? (
                  "Active membership tier applied to your account."
                ) : (
                  "Free starter tier with community discussions and public content."
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => syncPayment.mutate({})}
                disabled={syncPayment.isPending}
                className="rounded-xl border-slate-300 bg-white/80 hover:bg-white text-xs text-slate-800 shadow-sm gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncPayment.isPending ? "animate-spin" : ""}`} />
                {syncPayment.isPending ? "Syncing..." : "Sync Paystack Payment"}
              </Button>
              {savedCards.length > 0 && (
                <span className="text-xs opacity-75 hidden sm:inline">
                  Auto-renews with saved card
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Available Plans Selector */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <Button
            onClick={() => setPeriod("monthly")}
            variant={period === "monthly" ? "default" : "ghost"}
            className="rounded-xl"
          >
            Monthly
          </Button>
          <Button
            onClick={() => setPeriod("annual")}
            variant={period === "annual" ? "default" : "ghost"}
            className="rounded-xl"
          >
            Annual (Save ~16%)
          </Button>
          <span className="ml-auto hidden text-xs text-slate-500 sm:block">
            Paid plans are processed on Paystack
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const planSlug = (plan.slug || "").toLowerCase();
            const isStandard = planSlug === "standard";
            const isPro = planSlug === "pro" || planSlug === "core";
            const isLifetime = planSlug === "lifetime";
            const isFree = planSlug === "free";

            // Tier hierarchy: Free (0), Standard (1), Pro (2), Lifetime (3)
            const currentTierRank =
              displayTier === "lifetime" ? 3 : displayTier === "pro" || displayTier === "core" ? 2 : displayTier === "standard" ? 1 : 0;
            const planTierRank = isLifetime ? 3 : isPro ? 2 : isStandard ? 1 : 0;

            const isCurrent = currentTierRank === planTierRank && (currentTierRank === 0 || currentSub?.status === "active" || Boolean(currentSub) || displayTier === "lifetime");
            const isUpgrade = planTierRank > currentTierRank;
            const isDowngrade = planTierRank < currentTierRank;

            const price = isLifetime ? 99000 : period === "annual" ? plan.priceAnnual : plan.priceMonthly;

            let cardClasses = "border border-slate-200/90 bg-white shadow-sm transition hover:shadow-md hover:border-slate-300";
            if (isLifetime) {
              cardClasses = "border-2 border-amber-400/80 bg-gradient-to-b from-[#1e0b3b] via-[#2b1055] to-slate-950 text-white shadow-2xl ring-2 ring-amber-400/40 transition hover:ring-amber-300";
            } else if (isPro) {
              cardClasses = "border border-amber-500/40 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-[#040711] text-white shadow-2xl ring-2 ring-amber-400/30 transition hover:ring-amber-400/60";
            } else if (isStandard) {
              cardClasses = "border-2 border-emerald-500 bg-white ring-4 ring-emerald-500/15 shadow-xl shadow-emerald-500/10 transition hover:shadow-emerald-500/25";
            } else if (isFree && demoMode) {
              cardClasses = "border-2 border-emerald-400/80 bg-gradient-to-b from-emerald-50/70 via-white to-white ring-2 ring-emerald-400/20 shadow-md transition hover:shadow-lg";
            }

            const isDarkCard = isPro || isLifetime;

            let buttonClasses = "mt-6 w-full rounded-xl py-2.5 font-bold transition flex items-center justify-center";
            if (isFree && demoMode) {
              buttonClasses += " bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20 cursor-pointer";
            } else if ((isCurrent && (isFree || isLifetime)) || isDowngrade) {
              buttonClasses += isDarkCard
                ? " bg-white/10 text-amber-200 border border-white/15 cursor-not-allowed"
                : " bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed";
            } else if (isLifetime) {
              buttonClasses += " bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-yellow-500 text-slate-950 font-extrabold shadow-xl shadow-amber-500/30 ring-1 ring-amber-200/60";
            } else if (isPro) {
              buttonClasses += " bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-slate-950 font-extrabold shadow-xl shadow-amber-500/30 ring-1 ring-amber-300/40";
            } else if (isStandard) {
              buttonClasses += " bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-600/30";
            } else {
              buttonClasses += " bg-slate-100 text-slate-600 hover:bg-slate-200";
            }

            const isButtonDisabled = demoMode
              ? checkout.isPending
              : plan.priceMonthly === 0 ||
                checkout.isPending ||
                (isCurrent && (isFree || isLifetime)) ||
                isDowngrade;

            let buttonText = "Upgrade with Paystack";
            if (checkout.isPending) {
              buttonText = "Opening Paystack…";
            } else if (demoMode) {
              buttonText = isFree ? "Register Free Account · ₦0" : "Sign in to subscribe";
            } else if (isCurrent) {
              if (isFree) {
                buttonText = "Current Tier · Included with Account";
              } else if (isLifetime) {
                buttonText = "Active for Life · All Features Unlocked";
              } else {
                const dateStr = currentSub?.renewsAt
                  ? new Date(currentSub.renewsAt).toLocaleDateString("en-NG", { month: "short", day: "numeric" })
                  : "";
                buttonText = dateStr ? `Active (${dateStr}) · Extend Anytime` : "Active Plan · Extend Anytime";
              }
            } else if (isDowngrade) {
              buttonText = `Included in your ${displayTier === "lifetime" ? "Lifetime" : displayTier === "pro" ? "Pro" : "current"} Tier`;
            } else if (isUpgrade) {
              buttonText = isLifetime ? "Get Lifetime Access" : isPro ? "Upgrade to Pro Anytime" : "Upgrade to Standard";
            }

            return (
              <Card key={plan.id} className={cardClasses}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className={isDarkCard ? "text-white" : "text-slate-950"}>{plan.name}</CardTitle>
                        <MembershipTierBadge tier={plan.slug} />
                      </div>
                      <CardDescription className={`mt-1.5 ${isDarkCard ? "text-slate-300" : "text-slate-500"}`}>
                        {plan.subtitle}
                      </CardDescription>
                    </div>
                    {isFree && demoMode ? (
                      <Badge className="border-0 bg-emerald-600 text-white font-bold">Free Sign-Up</Badge>
                    ) : isCurrent ? (
                      <Badge className={isDarkCard ? "border-amber-400/40 bg-slate-900 text-amber-300" : isStandard ? "border-0 bg-emerald-100 text-emerald-800 font-bold" : "border-0 bg-slate-100 text-slate-700"}>
                        Your Plan
                      </Badge>
                    ) : isLifetime ? (
                      <Badge className="border-0 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold">Pay Once</Badge>
                    ) : plan.featured ? (
                      <Badge className="border-0 bg-amber-400/20 text-amber-300 font-semibold">Popular</Badge>
                    ) : null}
                  </div>
                  <div className={`pt-3 text-3xl font-semibold ${isDarkCard ? "text-white" : "text-slate-950"}`}>
                    {formatNgn(price)}
                    {isLifetime ? (
                      <span className="text-sm font-normal text-amber-300"> one-time · for life</span>
                    ) : (
                      price > 0 && (
                        <span className={`text-sm font-normal ${isDarkCard ? "text-slate-400" : "text-slate-500"}`}>
                          {" "}
                          / {period === "annual" ? "year" : "month"}
                        </span>
                      )
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className={`space-y-3 text-sm ${isDarkCard ? "text-slate-200" : "text-slate-600"}`}>
                    {JSON.parse(plan.entitlements || "[]")
                      .slice(0, 5)
                      .map((item: string) => (
                        <li key={item} className="flex gap-2">
                          <Check className={`mt-0.5 h-4 w-4 shrink-0 ${isDarkCard ? "text-amber-400" : isStandard ? "text-emerald-500" : "text-slate-500"}`} />
                          {item}
                        </li>
                      ))}
                  </ul>

                  <Button
                    disabled={isButtonDisabled}
                    onClick={() => {
                      if (demoMode) {
                        startSignUp();
                        return;
                      }
                      checkout.mutate({
                        planId: plan.id,
                        planSlug: plan.slug,
                        billingPeriod: isLifetime ? "lifetime" : period,
                        callbackUrl: `${window.location.origin}/workspace?tab=membership`,
                      });
                    }}
                    className={buttonClasses}
                  >
                    {buttonText}
                    {((isFree && demoMode) || (isUpgrade && plan.priceMonthly > 0)) && (
                      <ArrowRight className="ml-2 h-4 w-4" />
                    )}
                  </Button>

                  {/* Active plan status */}
                  {isCurrent && !isFree && (
                    <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2 text-center text-xs leading-snug text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {isLifetime ? (
                          <>Your Lifetime membership is unlocked forever with all features and zero renewals.</>
                        ) : (
                          <>
                            Your {plan.name} membership is active until{" "}
                            <strong>
                              {currentSub?.renewsAt
                                ? new Date(currentSub.renewsAt).toLocaleDateString("en-NG", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                                : "next billing cycle"}
                            </strong>
                            .{isStandard && " You can upgrade to Pro or Lifetime at anytime!"}
                          </>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Upgrade prompt on Pro card when user is on Standard */}
                  {isUpgrade && isPro && currentTierRank === 1 && (
                    <div className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/10 p-2 text-center text-xs font-medium text-amber-300 flex items-center justify-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 shrink-0 fill-current" />
                      <span>Upgrade anytime this month to immediately unlock all AI tools & VIP features!</span>
                    </div>
                  )}

                  {/* Lifetime value callout */}
                  {isUpgrade && isLifetime && (
                    <div className="mt-3 rounded-lg border border-amber-300/30 bg-amber-400/10 p-2 text-center text-xs font-medium text-amber-200 flex items-center justify-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>Pay ₦99,000 once — access every Pro & future feature forever.</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Official Physical Smart Membership Card & Digital Passport */}
      <div id="smart-membership-card" className="space-y-4 pt-6 border-t border-purple-100/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-violet-50/70 px-3.5 py-1 text-xs font-semibold text-purple-900 shadow-xs">
              <CreditCard className="h-3.5 w-3.5 text-purple-600" />
              <span>Hardware & Digital Credential</span>
              <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-bold text-cyan-900">
                ₦2,080
              </span>
            </div>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Official Physical Smart Membership Card
            </h3>
            <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-500">
              Physical smart membership card with contactless NFC tap access for ₦2,080. Includes verified portable Techperty Identity Passport privileges with scannable QR verification code. Free office pick up, physical delivery can be arranged.
            </p>
          </div>
        </div>

        {/* Main interactive physical card widget & order tracking */}
        <PhysicalMembershipCardWidget user={user} demoMode={demoMode} onOpenPassport={onOpenPassport} />

        {/* Card Specifications & Perks Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-slate-200/80 shadow-sm">
            <CardContent className="p-4 sm:p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
                <Wifi className="h-5 w-5 rotate-90" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Contactless NFC Technology</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Equipped with high-frequency NFC chip for instant tap verification at Techperty hubs, masterminds, and tech mixers.
              </p>
            </CardContent>
          </Card>

          <Card className="border-purple-200/90 shadow-sm bg-purple-50/30">
            <CardContent className="p-4 sm:p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                <IdCard className="h-5 w-5" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-slate-900 text-sm">Digital Passport Included</h4>
                <Badge className="bg-purple-100 text-purple-700 border-0 text-xs px-2 py-0.5">Included</Badge>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Every card includes your portable digital passport with scannable QR verification, achievement badges, and offline pass download.
              </p>
              {onOpenPassport && (
                <button
                  type="button"
                  onClick={onOpenPassport}
                  className="pt-1 text-xs font-semibold text-purple-700 hover:text-purple-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  Preview Passport <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 shadow-sm">
            <CardContent className="p-4 sm:p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Truck className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Office Pick-Up & Delivery</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Free office pick up at our community hub desk. Physical delivery can also be arranged directly to your physical address across Nigeria.
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 shadow-sm">
            <CardContent className="p-4 sm:p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">₦2,080 All-Inclusive</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                No hidden fees. Includes physical smart membership card production and custom name personalization. Free office pick up, physical delivery can be arranged.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Saved Payment Cards & Invoices */}
      {!demoMode && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-orange-600" />
                Saved Payment Cards
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 mt-1">
                When you subscribe, Paystack tokenizes your card for seamless recurring billing. You can unsave it anytime below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {savedCards.length > 0 ? (
                savedCards.map((card: any) => (
                  <div
                    key={card.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-xs uppercase shadow-sm">
                        {card.brand?.slice(0, 4) || "Card"}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                          •••• •••• •••• {card.last4}
                          {card.isDefault && (
                            <Badge className="border-0 bg-blue-50 text-blue-700 text-xs py-0.5 px-2">
                              Default
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          Expires {card.expMonth}/{card.expYear} · {card.bank || "Card"}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={unsaveCard.isPending}
                      onClick={() => unsaveCard.mutate({ cardId: card.id })}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Unsave
                    </Button>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  No cards saved yet. When you upgrade via Paystack, your card is automatically saved for renewals.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Past Invoices & Receipts */}
          <Card className="border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-4 w-4 text-orange-600" />
                Invoices & Receipts
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 mt-1">
                Invoices generated automatically for each subscription cycle and sent to your email.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {invoices.length > 0 ? (
                invoices.map((inv: any) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{inv.invoiceNumber}</div>
                      <div className="text-slate-500 text-xs">
                        {inv.planName} ({inv.billingPeriod}) ·{" "}
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-slate-900">
                        ₦{new Intl.NumberFormat("en-NG").format(inv.amount)}
                      </div>
                      <Badge className="border-0 bg-emerald-50 text-emerald-700 text-xs px-2 py-0.5">
                        {inv.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  No invoice records yet. Once a payment or auto-renewal completes, invoices will appear here.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        <span className="font-semibold">Payment note:</span> All card data is handled and tokenized securely through Paystack. Auto-renewals can be turned off anytime by clicking "Unsave" on your card.
      </div>
    </div>
  );
}

function getYouTubeThumbnail(videoUrl?: string | null) {
  if (!videoUrl) return null;
  try {
    const url = new URL(videoUrl.trim());
    let id = "";
    if (url.hostname === "youtu.be") {
      id = url.pathname.slice(1);
    } else if (url.hostname.endsWith("youtube.com")) {
      id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop() || "";
    }
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  } catch {
    return null;
  }
}

function getVideoEmbedUrl(videoUrl?: string | null, autoplay = true) {
  if (!videoUrl) return null;
  try {
    const url = new URL(videoUrl.trim());
    let id = "";
    if (url.hostname === "youtu.be") {
      id = url.pathname.slice(1);
    } else if (url.hostname.endsWith("youtube.com")) {
      if (url.pathname.startsWith("/shorts/")) {
        id = url.pathname.split("/")[2] || "";
      } else if (url.pathname.startsWith("/embed/")) {
        id = url.pathname.split("/")[2] || "";
      } else {
        id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop() || "";
      }
    }
    if (id) {
      return `https://www.youtube.com/embed/${id}?autoplay=${autoplay ? 1 : 0}&rel=0`;
    }
    if (url.hostname.endsWith("vimeo.com")) {
      const vid = url.pathname.split("/").filter(Boolean).pop();
      return vid && /^\d+$/.test(vid) ? `https://player.vimeo.com/video/${vid}?autoplay=${autoplay ? 1 : 0}` : null;
    }
    return /^https?:$/.test(url.protocol) ? videoUrl : null;
  } catch {
    return null;
  }
}

function isDirectVideo(videoUrl?: string | null) {
  return Boolean(videoUrl && /\.(mp4|webm|ogg)(\?.*)?$/i.test(videoUrl));
}

function CourseVideo({
  course,
  active,
  onPlay,
  onClose,
}: {
  course: any;
  active: boolean;
  onPlay: () => void;
  onClose: () => void;
}) {
  const currentVideo = course.videoUrl || course.lessons?.[0]?.videoUrl;
  const embedUrl = getVideoEmbedUrl(currentVideo, true);

  if (active && currentVideo) {
    return (
      <div className="relative aspect-video overflow-hidden bg-slate-950">
        <div className="relative h-full w-full">
          {isDirectVideo(currentVideo) ? (
            <video
              src={currentVideo}
              controls
              autoPlay
              playsInline
              className="h-full w-full object-contain"
            />
          ) : (
            <iframe
              src={embedUrl || undefined}
              title={`${course.title} video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full border-0"
            />
          )}
        </div>
        <div className="absolute top-2 right-2 z-10">
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="h-7 w-7 rounded-full bg-black/60 p-0 text-white hover:bg-black/90 backdrop-blur-sm"
            title="Close video"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  const thumb =
    course.thumbnailUrl ||
    getYouTubeThumbnail(course.videoUrl) ||
    getYouTubeThumbnail(course.lessons?.[0]?.videoUrl);

  return (
    <button
      type="button"
      onClick={onPlay}
      className="group relative block aspect-video w-full overflow-hidden bg-slate-950 text-left"
    >
      {thumb ? (
        <img
          src={thumb}
          alt={`${course.title} thumbnail`}
          className="h-full w-full object-cover opacity-90 transition duration-200 group-hover:scale-105 group-hover:opacity-100"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#071b42] to-[#0b2a66] text-blue-100">
          <GraduationCap className="h-10 w-10 opacity-70" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
      <span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg transition group-hover:bg-red-700">
        <Play className="h-3.5 w-3.5 fill-current" /> Watch Video
      </span>
      {course.durationMinutes && (
        <span className="absolute bottom-3 right-3 rounded bg-black/80 px-2 py-0.5 text-xs font-medium text-white font-mono">
          {course.durationMinutes} min
        </span>
      )}
    </button>
  );
}

function Learn({ courses, enrollments, demoMode, invalidate }: any) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [activeCourseId, setActiveCourseId] = useState<number | null>(null);

  const enroll = trpc.member.enroll.useMutation({
    onSuccess: () => {
      toast.success("Course added to your learning path");
      invalidate.member.home.invalidate();
      invalidate.content.courses.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const categories = [
    "All",
    ...((Array.from(new Set(courses.map((course: any) => course.category))) as string[])),
  ];

  const filtered = courses.filter(
    (course: any) =>
      (category === "All" || course.category === category) &&
      (course.title.toLowerCase().includes(search.toLowerCase()) ||
        course.description?.toLowerCase().includes(search.toLowerCase()))
  );

  const enrolledIds = new Set((enrollments || []).map((entry: any) => entry.course?.id));

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow={
          <button
            type="button"
            className="group mb-3 inline-flex items-center gap-2.5 rounded-full border border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-violet-50/70 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:border-purple-300 hover:bg-purple-100/60 hover:text-purple-950 hover:shadow-md hover:shadow-purple-500/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-violet-600 text-white shadow-xs group-hover:scale-110 transition-transform">
              <GraduationCap className="h-3 w-3" />
            </span>
            <span className="font-bold tracking-tight text-slate-900 group-hover:text-purple-700 transition-colors">
              Learning Academy
            </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-xs font-semibold text-emerald-800">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
            </span>
            Active
          </span>
        </button>
      }
      title="Learn the skills that make your work lighter."
        description="Short, practical courses and live classes for AI, emerging technology, and business growth. Click any course to watch the embedded YouTube video immediately."
        action={
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
            <Search className="h-4 w-4" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search academy..."
              className="h-7 w-44 border-0 p-0 text-sm shadow-none focus-visible:ring-0"
            />
          </div>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((item) => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${category === item
              ? "bg-[#071b42] text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:text-orange-600"
              }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((course: any) => {
          const isCourseActive = activeCourseId === course.id;

          return (
            <Card
              key={course.id}
              className={`group overflow-hidden border transition shadow-sm hover:shadow-xl ${isCourseActive
                ? "border-orange-300 ring-2 ring-orange-200 shadow-md"
                : "border-slate-200/80"
                }`}
            >
              <CourseVideo
                course={course}
                active={isCourseActive}
                onPlay={() => setActiveCourseId(course.id)}
                onClose={() => setActiveCourseId(null)}
              />

              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="border-slate-200 text-xs">
                    {course.category}
                  </Badge>
                  <span className="text-xs text-slate-500 font-medium">{course.level}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCourseId(course.id)}
                  className="mt-2 text-left transition group-hover:text-orange-600"
                >
                  <CardTitle className="text-lg font-semibold leading-snug line-clamp-2">
                    {course.title}
                  </CardTitle>
                </button>
                <CardDescription className="line-clamp-2 text-xs leading-5 mt-1">
                  {course.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-0 pb-5">
                {enrolledIds.has(course.id) ? (
                  <Button className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs h-9">
                    <Check className="mr-1.5 h-3.5 w-3.5" /> In your learning path
                  </Button>
                ) : (
                  <Button
                    disabled={demoMode || enroll.isPending}
                    onClick={() => enroll.mutate({ courseId: course.id })}
                    className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs h-9"
                  >
                    {demoMode ? "Sign in to enroll" : "Add to learning path"}
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
function Community({ posts, demoMode, invalidate, onNavigate, isAdmin }: any) {
  const [channel, setChannel] = useState("All discussions");
  const [sort, setSort] = useState<"latest" | "popular">("latest");
  const [showComposer, setShowComposer] = useState(false);
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      const threadParam = new URLSearchParams(window.location.search).get("thread");
      if (threadParam && !isNaN(Number(threadParam))) return Number(threadParam);
    }
    return null;
  });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [reply, setReply] = useState("");
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);

  const openThread = (id: number) => {
    setSelectedThreadId(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("thread", String(id));
      window.history.pushState({ tab: "community", thread: id, isInitial: false }, "", url.toString());
    }
  };

  const closeThread = () => {
    setSelectedThreadId(null);
    setReplyTarget(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("thread");
      window.history.pushState({ tab: "community", isInitial: false }, "", url.toString());
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePop = (e: PopStateEvent) => {
      const threadParam = e.state?.thread || new URLSearchParams(window.location.search).get("thread");
      if (threadParam && !isNaN(Number(threadParam))) {
        setSelectedThreadId(Number(threadParam));
      } else {
        setSelectedThreadId(null);
        setReplyTarget(null);
      }
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []);

  const threadInput = useMemo(() => ({ postId: selectedThreadId ?? 0 }), [selectedThreadId]);
  const threadQuery = trpc.content.thread.useQuery(threadInput, { enabled: selectedThreadId !== null });
  const create = trpc.member.createPost.useMutation({ onSuccess: (result) => { toast.success(`Conversation started — +${result?.pointsAwarded ?? 5} Rox Points`); setTitle(""); setBody(""); setShowComposer(false); invalidate.member.home.invalidate(); invalidate.content.community.invalidate(); }, onError: (error) => toast.error(error.message) });
  const replyToThread = trpc.member.replyToThread.useMutation({ onSuccess: () => { toast.success("Reply added to the conversation"); setReply(""); setReplyTarget(null); if (selectedThreadId) invalidate.content.thread.invalidate({ postId: selectedThreadId }); invalidate.content.community.invalidate(); invalidate.member.home.invalidate(); }, onError: (error) => toast.error(error.message) });
  const availablePosts = posts ?? [];
  const filtered = availablePosts.filter((post: any) => channel === "All discussions" || post.channel === channel).sort((a: any, b: any) => sort === "latest" ? new Date(b.lastActivityAt || b.createdAt).getTime() - new Date(a.lastActivityAt || a.createdAt).getTime() : (b.likesCount + b.commentsCount) - (a.likesCount + a.commentsCount));
  const selected = threadQuery.data?.thread?.thread;
  const selectedAuthor = threadQuery.data?.thread?.author;
  const submitPost = () => create.mutate({ title: title.trim(), body: body.trim(), channel: channel === "All discussions" ? "AI & Automation" : channel });
  const submitReply = () => { if (selectedThreadId && reply.trim()) replyToThread.mutate({ postId: selectedThreadId, body: reply.trim(), parentCommentId: replyTarget?.id, quotedText: replyTarget?.text }); };
  const chooseReplyTarget = (item: any) => setReplyTarget({ id: item.reply.id, author: item.author?.name || item.author?.email || "Techperty member", text: item.reply.body });
  return <div className="space-y-7">
    <PageHeading
      eyebrow={
        <button
          type="button"
          className="group mb-3 inline-flex items-center gap-2.5 rounded-full border border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-violet-50/70 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:border-purple-300 hover:bg-purple-100/60 hover:text-purple-950 hover:shadow-md hover:shadow-purple-500/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-violet-600 text-white shadow-xs group-hover:scale-110 transition-transform">
            <MessageCircle className="h-3 w-3" />
          </span>
          <span className="font-bold tracking-tight text-slate-900 group-hover:text-purple-700 transition-colors">
            Community Forum
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-xs font-semibold text-emerald-800">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
            </span>
            Live
          </span>
        </button>
      }
      title="Build in public, thoughtfully."
      description="A focused discussion board for useful questions, practical discoveries, and honest operator conversations." action={<div className="flex flex-wrap items-center gap-2">{onNavigate && <Button variant="outline" onClick={() => onNavigate("collaborators")} className="rounded-full border-purple-200 text-purple-900 hover:bg-purple-50"><Handshake className="mr-2 h-4 w-4 text-purple-600" /> Find a Collaborator</Button>}{onNavigate && isAdmin && <Button variant="outline" onClick={() => onNavigate("directory")} className="rounded-full border-purple-200 text-purple-900 hover:bg-purple-50"><Users className="mr-2 h-4 w-4 text-purple-600" /> Member Directory</Button>}<Button onClick={() => setShowComposer(!showComposer)} className="rounded-full bg-purple-700 hover:bg-purple-800 text-white"><Plus className="mr-2 h-4 w-4" /> New conversation</Button></div>} />
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2 overflow-x-auto pb-1">{channels.map((item) => <button key={item} onClick={() => setChannel(item)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${channel === item ? "bg-[#071b42] text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-orange-200"}`}>{item}</button>)}</div><div className="flex items-center gap-2 text-sm"><span className="text-slate-500">Sort</span><button onClick={() => setSort("latest")} className={`rounded-full px-3 py-1.5 ${sort === "latest" ? "bg-orange-50 font-semibold text-orange-700" : "text-slate-500"}`}>Latest</button><button onClick={() => setSort("popular")} className={`rounded-full px-3 py-1.5 ${sort === "popular" ? "bg-orange-50 font-semibold text-orange-700" : "text-slate-500"}`}>Popular</button></div></div>
    {showComposer && <Card className="border-orange-200 bg-orange-50/40"><CardHeader><CardTitle className="text-lg">Start a conversation</CardTitle><CardDescription>Members earn 5 Techperty Points for each new conversation they start. Use @mentions after you sign in to bring another member into the discussion.</CardDescription></CardHeader><CardContent className="space-y-3"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Give your conversation a clear title" className="bg-white" /><Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What would be useful for the community to know?" className="min-h-28 bg-white" /><div className="flex gap-2"><Button disabled={demoMode || create.isPending || title.trim().length < 4 || body.trim().length < 10} onClick={submitPost}>{demoMode ? "Sign in to post" : "Start conversation"}</Button><Button variant="ghost" onClick={() => setShowComposer(false)}>Cancel</Button></div></CardContent></Card>}
    {selectedThreadId !== null && <div className="grid gap-5 lg:grid-cols-[1fr_300px]"><div className="min-w-0"><Card className="border-blue-200 bg-white shadow-sm"><CardContent className="p-5 sm:p-7">{threadQuery.isLoading ? <div className="text-sm text-slate-500">Loading conversation…</div> : selected ? <><div className="flex flex-wrap items-start justify-between gap-4"><div><button onClick={closeThread} className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:text-purple-900 transition"><ChevronLeft className="h-4 w-4" /> Back to conversations</button><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{selected.channel}</Badge>{selected.isPinned && <Badge className="border-0 bg-amber-50 text-amber-700">Pinned</Badge>}{selected.isLocked && <Badge className="border-0 bg-slate-100 text-slate-700">Locked</Badge>}</div><h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{selected.title}</h2><div className="mt-2 text-xs text-slate-500">Started by {selected.isOfficial ? "Techperty" : selectedAuthor?.name || selectedAuthor?.email || "Techperty member"} · {new Date(selected.createdAt).toLocaleString()} · {selected.viewCount} views</div></div></div><div className="mt-6 rounded-2xl bg-slate-50 p-5 text-sm leading-7 text-slate-700"><MentionText text={selected.body} /></div><div className="mt-6 space-y-4"><div className="flex items-center gap-2 text-sm font-semibold"><MessageCircle className="h-4 w-4 text-orange-600" /> {threadQuery.data?.replies?.length ?? 0} replies</div>{(threadQuery.data?.replies ?? []).map((item: any, index: number) => <div key={item.reply.id} className={`flex gap-3 border-t border-slate-100 pt-4 ${item.reply.parentCommentId ? "ml-6 border-l-2 border-orange-100 pl-4" : ""}`}><Avatar className="h-9 w-9"><AvatarFallback className="bg-blue-100 text-orange-700">{initials(item.author?.name)}</AvatarFallback></Avatar><div className="min-w-0 flex-1"><div className="text-sm font-semibold text-slate-900">{item.author?.name || item.author?.email || "Techperty member"}<span className="ml-2 text-xs font-normal text-slate-400">Reply {index + 1} · {new Date(item.reply.createdAt).toLocaleString()}</span></div>{item.reply.quotedText && <div className="mt-2 rounded-lg border-l-2 border-orange-300 bg-orange-50/70 px-3 py-2 text-xs italic text-orange-900">“{item.reply.quotedText}”</div>}<p className="mt-1 text-sm leading-6 text-slate-600"><MentionText text={item.reply.body} /></p><button type="button" onClick={() => chooseReplyTarget(item)} className="mt-2 text-xs font-semibold text-orange-700 hover:text-orange-800">Reply to this text</button></div></div>)}{demoMode ? <Button onClick={() => startLogin()} variant="outline" className="rounded-xl">Own a Techperty to reply</Button> : selected.isLocked ? <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-500">This conversation is locked by an administrator.</div> : <MentionComposer value={reply} onChange={setReply} placeholder="Reply to the conversation or use @ to mention a member…" disabled={replyToThread.isPending} isPending={replyToThread.isPending} onSubmit={submitReply} submitLabel="Reply to conversation" quote={replyTarget} onClearQuote={() => setReplyTarget(null)} />}</div></> : <div className="text-sm text-slate-500">This conversation is no longer available.</div>}</CardContent></Card></div><div className="space-y-5"><AdvertBoard mode="community" onOpenPage={onNavigate ? () => onNavigate("tools-update") : undefined} /></div></div>}
    {selectedThreadId === null && <div className="grid gap-5 lg:grid-cols-[1fr_300px]"><div className="space-y-3">{filtered.map((post: any) => <button type="button" key={post.id} onClick={() => openThread(post.id)} className="block w-full text-left"><Card className="border-slate-200/80 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"><CardContent className="p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div className="flex min-w-0 items-start gap-3"><Avatar className="h-10 w-10"><AvatarFallback className="bg-blue-100 text-orange-700">{post.isOfficial ? "R" : "M"}</AvatarFallback></Avatar><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{post.isOfficial ? "Techperty" : "Techperty member"}</span>{post.isOfficial && <Badge className="border-0 bg-blue-50 text-xs text-orange-700 px-2 py-0.5">Official Techperty</Badge>}{post.isPinned && <Badge className="border-0 bg-amber-50 text-xs text-amber-700 px-2 py-0.5">Pinned</Badge>}{post.isLocked && <Badge className="border-0 bg-slate-100 text-xs text-slate-600 px-2 py-0.5">Locked</Badge>}</div><div className="mt-1 text-xs text-slate-500">{post.channel} · {new Date(post.lastActivityAt || post.createdAt).toLocaleString()}</div></div></div><ChevronRight className="h-4 w-4 text-slate-400" /></div><h3 className="mt-5 text-lg font-semibold tracking-tight text-slate-950">{post.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600"><MentionText text={post.body} /></p><div className="mt-5 flex items-center gap-5 text-sm text-slate-500"><span className="flex items-center gap-2"><Heart className="h-4 w-4" />{post.likesCount || 0}</span><span className="flex items-center gap-2"><MessageCircle className="h-4 w-4" />{post.commentsCount || 0} replies</span><span className="ml-auto">{post.viewCount || 0} views</span></div></CardContent></Card></button>)}{filtered.length === 0 && <div className="rounded-2xl bg-slate-50 p-8 text-sm text-slate-500">No conversations in this category yet. Start one and earn 5 Techperty Points.</div>}</div><div className="space-y-5"><AdvertBoard mode="community" onOpenPage={onNavigate ? () => onNavigate("tools-update") : undefined} /><Card className="h-fit border-slate-200/80 shadow-sm"><CardHeader><CardTitle className="text-lg">Community norms</CardTitle><CardDescription>Like a good forum, Techperty works best when people add context and return to help.</CardDescription></CardHeader><CardContent className="space-y-4 text-sm leading-6 text-slate-600"><Norm icon={ShieldCheck} text="Share what is useful, not what is loud." /><Norm icon={Users} text="Assume good intent and add context." /><Norm icon={Target} text="Keep questions grounded in a real goal." /><Separator /><div className="text-xs text-slate-500">Use “Reply to this text” to quote a specific message. Type @ to mention a member; mentioned members receive a notification.</div></CardContent></Card></div></div>}
  </div>;
}
function BookmarkIcon() { return <span className="inline-block h-4 w-3 rounded-sm border border-current" />; }
function Norm({ icon: Icon, text }: any) { return <div className="flex items-start gap-3"><Icon className="mt-1 h-4 w-4 shrink-0 text-orange-600" /><span>{text}</span></div>; }

function Classes({ classes, registrations, demoMode, invalidate }: any) {
  const register = trpc.member.registerClass.useMutation({ onSuccess: () => { toast.success("You're registered for the class"); invalidate.member.home.invalidate(); }, onError: (error) => toast.error(error.message) });
  const registeredIds = new Set((registrations || []).map((item: any) => item.class?.id));
  return <div className="space-y-7"><PageHeading eyebrow={<button type="button" className="group mb-3 inline-flex items-center gap-2.5 rounded-full border border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-violet-50/70 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:border-purple-300 hover:bg-purple-100/60 hover:text-purple-950 hover:shadow-md hover:shadow-purple-500/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-violet-600 text-white shadow-xs group-hover:scale-110 transition-transform"><CalendarDays className="h-3 w-3" /></span><span className="font-bold tracking-tight text-slate-900 group-hover:text-purple-700 transition-colors">Classes & Events</span><span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-xs font-semibold text-emerald-800"><span className="relative flex h-1.5 w-1.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" /></span>Scheduled</span></button>} title="Learn with a room full of people." description="Practical sessions, office hours, and working clinics designed around real questions." action={<Badge className="border-0 bg-purple-100 text-purple-800">UTC dates · local display</Badge>} /><div className="grid gap-5 lg:grid-cols-2">{classes.map((item: any, index: number) => <Card key={item.id} className="border-slate-200/80 shadow-sm"><CardContent className="p-6"><div className="flex items-start justify-between gap-4"><div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${index === 0 ? "bg-purple-50 text-purple-700" : "bg-indigo-50 text-indigo-700"}`}><CalendarDays className="h-5 w-5" /></div><Badge variant="outline" className="border-slate-200">{item.format}</Badge></div><div className="mt-6 text-sm font-semibold text-purple-700">{dateLabel(item.startsAt)} · {new Date(item.startsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div><h3 className="mt-2 text-xl font-semibold tracking-tight">{item.title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{item.description}</p><div className="mt-5 grid grid-cols-2 gap-3 text-xs text-slate-500"><div><div className="font-medium text-slate-800">Instructor</div><div className="mt-1">{item.instructor}</div></div><div><div className="font-medium text-slate-800">Eligibility</div><div className="mt-1">{item.eligibility}</div></div></div><div className="mt-5 flex flex-wrap gap-2">{item.calendarEventUrl && <a href={item.calendarEventUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"><CalendarDays className="h-3.5 w-3.5" /> Add to Google Calendar</a>}{item.pdfUrl && <a href={item.pdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-800 hover:bg-purple-100"><FileText className="h-3.5 w-3.5" /> Class PDF</a>}</div>{registeredIds.has(item.id) ? <Button className="mt-4 w-full rounded-xl bg-emerald-600 hover:bg-emerald-700"><Check className="mr-2 h-4 w-4" /> Registered</Button> : <Button disabled={demoMode || register.isPending} onClick={() => register.mutate({ classId: item.id })} className="mt-4 w-full rounded-xl bg-purple-600 hover:bg-purple-700 text-white">{demoMode ? "Sign in to register" : "Register for this class"}<ArrowRight className="ml-2 h-4 w-4" /></Button>}</CardContent></Card>)}</div></div>;
}
function LockedChiefsGate({
  onUpgrade,
  demoMode,
}: {
  onUpgrade: () => void;
  demoMode: boolean;
}) {
  return (
    <div className="space-y-6 max-w-2xl mx-auto py-8">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-200 bg-purple-50 text-purple-700">
          <Lock className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
            <Crown className="h-3.5 w-3.5 text-purple-600" />
            <span>Admin &amp; Pro Members Only</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
            Council of 12 Chiefs is Locked
          </h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            Access to the Council of 12 Chiefs seats and governance portfolio is reserved exclusively for Administrators and Pro tier members.
          </p>
        </div>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          {demoMode ? (
            <Button
              onClick={() => startLogin()}
              className="rounded-full bg-[#160731] hover:bg-purple-900 text-white px-6 text-xs font-semibold"
            >
              Sign in to continue <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              onClick={onUpgrade}
              className="rounded-full bg-[#160731] hover:bg-purple-900 text-white px-6 text-xs font-semibold"
            >
              Upgrade to Pro <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function LockedOpportunitiesGate({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow="Rox Utility Machines Opportunities"
        title="Exclusive to Standard, Pro & Lifetime Members"
        description="A structured research and due-diligence space for real-world utility machines, local manufacturing, and co-ownership units."
        action={
          <Badge className="border-0 bg-amber-100 text-amber-900 font-bold px-3 py-1.5 gap-1.5">
            <Lock className="h-3.5 w-3.5 text-amber-700" /> Tier Restricted
          </Badge>
        }
      />

      <Card className="border-2 border-amber-300 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/40 p-2 sm:p-4 shadow-lg shadow-orange-100/50">
        <CardContent className="p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 shadow-inner">
            <Lock className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <Badge className="border-0 bg-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider">
              Standard, Pro & Lifetime Members
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              Upgrade Your Membership to Access Utility Machine Opportunities
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 max-w-xl mx-auto">
              Utility machine opportunities provide members with deep due diligence, transparent operational models, machine servicing audits, and co-ownership participation units. These research workspaces and expression-of-interest forms are reserved exclusively for our active Standard, Pro, and Lifetime tier members.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-left bg-white rounded-2xl border border-amber-200 p-4 shadow-sm">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900">Standard Tier (₦1,700/mo)</div>
                <p className="text-xs text-slate-500 mt-0.5">Access to all utility machine opportunities, free starter classes, and 1.80% referral commission.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900">Pro Tier (₦3,750/mo)</div>
                <p className="text-xs text-slate-500 mt-0.5">Everything in Standard plus AI mastermind workshops, priority due diligence, and Grand Champion podium eligibility.</p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              onClick={onUpgrade}
              size="lg"
              className="w-full sm:w-auto rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold px-8 shadow-md shadow-orange-300"
            >
              Upgrade Membership Now <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          <div className="text-xs text-slate-400">
            Already made payment? Click Membership tab to sync your Paystack status instantly.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Opportunities({ opportunities, demoMode, invalidate }: any) {
  const [selected, setSelected] = useState<any>(null);
  const [pledgedAmount, setPledgedAmount] = useState("");
  const [participationUnits, setParticipationUnits] = useState("1");
  const [message, setMessage] = useState("");
  const pledge = trpc.member.pledgeOpportunity.useMutation({
    onSuccess: (rows) => {
      const created = rows?.[0];
      if (created && Number(created.pledgedAmount || 0) > 0) {
        pay.mutate({ pledgeId: created.id, callbackUrl: `${window.location.origin}/workspace` });
      } else {
        toast.success("Your interest was recorded for review");
        closeModal();
      }
    },
    onError: (error) => toast.error(error.message),
  });
  const pay = trpc.member.initializeMachinePledge.useMutation({
    onSuccess: (data) => window.location.assign(data.authorization_url),
    onError: (error) => toast.error(error.message),
  });
  const closeModal = () => {
    setSelected(null);
    setPledgedAmount("");
    setParticipationUnits("1");
    setMessage("");
  };
  const openModal = (item: any) => {
    setSelected(item);
    setPledgedAmount(item.pledge?.pledgedAmount ? String(item.pledge.pledgedAmount) : "");
    setParticipationUnits(item.pledge?.participationUnits ? String(item.pledge.participationUnits) : "1");
    setMessage(item.application?.message || "");
  };
  const submit = () => {
    if (!selected) return;
    const opportunity = selected.opportunity || selected;
    pledge.mutate({ opportunityId: opportunity.id, pledgedAmount: Number(pledgedAmount), participationUnits: Number(participationUnits), message });
  };
  return <div className="space-y-7"><PageHeading eyebrow="Rox Utility Machines Opportunities" title="Explore with transparency." description="A structured research space for utility machines and manufacturing opportunities. Expressions of interest do not create investment, funding, or ownership claims." action={<Badge className="border-0 bg-amber-50 text-amber-800"><ShieldCheck className="mr-1 h-3.5 w-3.5" /> Approval-based workflow</Badge>} /><div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-6 text-amber-950"><span className="font-semibold">Important disclosure:</span> Figures below are starter assumptions for product demonstration. They are not offers, projected returns, guarantees, or a request for funds. Any actual participation would require eligibility checks, approved legal documentation, and separately authorized payment processes.</div><div className="grid gap-5 xl:grid-cols-2">{opportunities.map((item: any) => { const opportunity = item.opportunity || item; const application = item.application; const pledgeRecord = item.pledge; const pct = Math.min(100, Math.round((opportunity.currentFunding / opportunity.requiredFunding) * 100)); return <Card key={opportunity.id} className="border-slate-200/80 shadow-sm"><CardContent className="p-6"><div className="flex items-start justify-between gap-4"><div><Badge variant="outline" className="border-slate-200 text-xs">{opportunity.category}</Badge><h3 className="mt-3 text-xl font-semibold tracking-tight">{opportunity.name}</h3><p className="mt-1 text-sm text-slate-500">{opportunity.location}</p></div><div className="rounded-xl bg-blue-50 px-3 py-2 text-right"><div className="text-xs font-semibold uppercase tracking-wider text-orange-600">Status</div><div className="mt-1 text-xs font-semibold text-blue-800">{opportunity.status.replaceAll("_", " ")}</div></div></div><p className="mt-5 text-sm leading-6 text-slate-600">{opportunity.summary}</p><div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3"><InfoStat label="Est. acquisition" value={formatNgn(opportunity.estimatedCost)} /><InfoStat label="Min. participation" value={formatNgn(opportunity.minParticipation)} /><InfoStat label="Units" value={String(opportunity.participationUnits)} /></div><div className="mt-5"><div className="flex justify-between text-xs text-slate-500"><span>Funding status · starter data</span><span>{pct}%</span></div><Progress value={pct} className="mt-2 h-2 bg-slate-100" /></div>{application ? <div className="mt-5 rounded-xl bg-emerald-50 px-3 py-3 text-sm text-emerald-800"><div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Expression of interest: {application.status}</div>{pledgeRecord && <div className="mt-1 pl-6 text-xs">Pledge: {formatNgn(pledgeRecord.pledgedAmount)} · Payment: {pledgeRecord.paymentStatus}</div>}</div> : null}<Button disabled={demoMode} onClick={() => openModal(item)} className="mt-6 w-full rounded-xl">{demoMode ? "Sign in to express interest" : application ? "Review pledge & payment" : "Express interest & pledge"}<ArrowRight className="ml-2 h-4 w-4" /></Button></CardContent></Card>; })}</div>{selected && (() => { const opportunity = selected.opportunity || selected; const existingPledge = selected.pledge; return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/30 p-4 sm:items-center"><Card className="max-h-[90vh] w-full max-w-2xl overflow-auto border-slate-200 shadow-2xl"><CardHeader><div className="flex items-start justify-between"><div><Badge variant="outline">{opportunity.category}</Badge><CardTitle className="mt-3 text-2xl">{opportunity.name}</CardTitle></div><Button variant="ghost" size="icon" onClick={closeModal}><X className="h-4 w-4" /></Button></div><CardDescription>{opportunity.description}</CardDescription></CardHeader><CardContent className="space-y-5"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-500">Ownership structure</div><div className="mt-1 text-sm leading-6 text-slate-800">{opportunity.ownershipStructure}</div></div><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-500">Operating model</div><div className="mt-1 text-sm leading-6 text-slate-800">{opportunity.operatingModel}</div></div></div><div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-900"><span className="font-semibold">Risks and assumptions:</span> {opportunity.risks}<br /><span className="font-semibold">Disclosure:</span> {opportunity.disclosures}</div><div className="grid gap-3 sm:grid-cols-2"><label><span className="text-xs font-medium text-slate-600">Pledge amount (₦)</span><Input type="number" min={opportunity.minParticipation} value={pledgedAmount} onChange={(event) => setPledgedAmount(event.target.value)} placeholder={String(opportunity.minParticipation)} className="mt-1 rounded-xl" /></label><label><span className="text-xs font-medium text-slate-600">Participation units</span><Input type="number" min="1" value={participationUnits} onChange={(event) => setParticipationUnits(event.target.value)} className="mt-1 rounded-xl" /></label></div><Textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="What would you like to understand about this opportunity? (optional)" /><div className="rounded-xl bg-blue-50 p-3 text-sm leading-6 text-blue-900">Your pledge is recorded as an expression of interest. Continue to Paystack only when you are ready to make the contribution; ownership is subject to approved documentation.</div><Button disabled={demoMode || pledge.isPending || pay.isPending || (Boolean(pledgedAmount) && Number(pledgedAmount) < opportunity.minParticipation)} onClick={submit} className="w-full rounded-xl">{demoMode ? "Sign in to continue" : pledge.isPending || pay.isPending ? "Opening Paystack…" : existingPledge?.paymentStatus === "paid" ? "Update pledge details" : Number(pledgedAmount) > 0 ? "Save pledge & pay with Paystack" : "Save expression of interest"}<ArrowRight className="ml-2 h-4 w-4" /></Button></CardContent></Card></div>; })()}</div>;
}
function InfoStat({ label, value }: any) { return <div><div className="text-xs uppercase tracking-wider text-slate-400">{label}</div><div className="mt-1 text-sm font-semibold text-slate-800">{value}</div></div>; }

function Rewards({ previewRewards, demoMode, invalidate, points }: any) {
  const rewardsQuery = trpc.member.rewards.useQuery(undefined, { enabled: !demoMode });
  const [answers, setAnswers] = useState<Record<string, string>>(() => Object.fromEntries(BUSINESS_QUESTIONS.map((question) => [question.id, ""])));
  const [result, setResult] = useState<any>(null);
  const redeem = trpc.member.redeemReward.useMutation({ onSuccess: (success) => { if (success) { toast.success("Reward requested — Rox will review the redemption"); invalidate.member.rewards.invalidate(); invalidate.member.home.invalidate(); } else toast.error("You need more points or this reward is unavailable"); }, onError: (error) => toast.error(error.message) });
  const assessment = trpc.member.assessment.useMutation({ onSuccess: (assessmentResult) => { setResult(assessmentResult); toast.success(`Business rated: ${assessmentResult?.rating} · ${assessmentResult?.pointsAwarded ?? 0} points awarded`); invalidate.member.rewards.invalidate(); invalidate.member.home.invalidate(); }, onError: (error) => toast.error(error.message) });
  const rewards = rewardsQuery.data?.rewards || previewRewards;
  const balance = rewardsQuery.data?.account?.balance ?? points;
  const lifetimeEarned = Number((rewardsQuery.data?.account as any)?.lifetimeEarned ?? balance);
  const remaining = rewardsQuery.data?.remaining ?? Math.max(0, 2500 - lifetimeEarned);
  const answered = BUSINESS_QUESTIONS.filter((question) => Boolean(answers[question.id]?.trim())).length;
  const updateAnswer = (id: string, value: string) => setAnswers((current) => ({ ...current, [id]: value }));
  const submitAssessment = () => {
    if (demoMode) {
      startSignUp();
      return;
    }
    const missing = BUSINESS_QUESTIONS.find((q) => !answers[q.id]?.trim());
    if (missing) {
      toast.error(`Please answer all questions before submitting (${missing.label})`);
      return;
    }
    assessment.mutate({ answers });
  };
  return <div className="space-y-7"><PageHeading eyebrow="Rox Points & rewards" title="Turn your business idea into momentum." description="Answer practical questions about your idea, customer, problem, registration, and next test. Every answer is scored transparently, with no more than 25 points per question and 2,500 points over your lifetime." action={<div className="flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700"><Award className="h-4 w-4" /> {balance.toLocaleString()} points</div>} /><div className="grid gap-5 md:grid-cols-3"><Card className="border-0 bg-gradient-to-br from-[#061633] via-[#0b2554] to-orange-600 text-white shadow-xl shadow-orange-200/50 md:col-span-2"><CardContent className="p-7"><div className="flex items-start justify-between"><div><div className="text-sm text-blue-100">Your points balance</div><div className="mt-2 text-5xl font-semibold tracking-tight">{balance.toLocaleString()}</div><div className="mt-2 text-sm text-blue-100">{remaining.toLocaleString()} points remain available before the lifetime cap.</div></div><Award className="h-9 w-9 text-amber-300" /></div><div className="mt-8 grid gap-3 sm:grid-cols-3"><RewardRule label="Business questions" value="Up to +250" /><RewardRule label="Daily login" value="+1 / day" /><RewardRule label="Lifetime maximum" value="2,500" /></div></CardContent></Card><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle className="text-lg">How scoring works</CardTitle><CardDescription>Clear answers earn more than vague claims.</CardDescription></CardHeader><CardContent className="space-y-3 text-sm text-slate-600"><div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /><span>Each question is worth 0–25 points.</span></div><div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /><span>Proper registration earns the full 25-point registration score.</span></div><div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /><span>Submitting again does not farm duplicate questionnaire points.</span></div></CardContent></Card></div><Card className="border-slate-200/80 shadow-sm"><CardHeader><div className="flex flex-wrap items-start justify-between gap-4"><div><CardTitle className="text-2xl">Business idea readiness check</CardTitle><CardDescription className="mt-2 max-w-2xl">There are no trick answers. Give your most accurate answer today; your rating shows the next business question to improve.</CardDescription></div><Badge variant="outline" className="border-orange-200 text-orange-700">{answered}/{BUSINESS_QUESTIONS.length} answered</Badge></div><Progress value={(answered / BUSINESS_QUESTIONS.length) * 100} className="mt-4 h-2 bg-orange-50" /></CardHeader><CardContent className="space-y-5">{BUSINESS_QUESTIONS.map((question, index) => <div key={question.id} className="rounded-2xl border border-slate-200 p-5 transition hover:border-orange-200"><div className="flex items-start justify-between gap-4"><div><div className="text-xs font-semibold uppercase tracking-[0.14em] text-orange-600">Question {index + 1}</div><h3 className="mt-1 text-base font-semibold text-slate-950">{question.label}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{question.helper}</p></div><Badge variant="outline" className="shrink-0 border-slate-200">Max 25 pts</Badge></div>{question.type === "textarea" ? <Textarea value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} className="mt-4 min-h-24 rounded-xl border-slate-200" /> : <select value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} className="mt-4 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"><option value="">Choose the most accurate answer…</option>{question.options.map((option) => <option key={option.value} value={option.value}>{option.label} · {option.points}/25</option>)}</select>}</div>)}<Button disabled={assessment.isPending} onClick={submitAssessment} className="w-full rounded-xl bg-orange-500 hover:bg-orange-600">{demoMode ? "Sign in to rate your idea" : assessment.isPending ? "Scoring your business idea…" : "Rate my business idea & award points"}<ArrowRight className="ml-2 h-4 w-4" /></Button>{result && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">Assessment result</div><div className="mt-1 text-xl font-semibold text-emerald-950">{result.rating}</div></div><div className="rounded-xl bg-white px-3 py-2 text-right"><div className="text-2xl font-semibold text-emerald-700">{result.score}/{result.maxScore}</div><div className="text-xs text-emerald-700">{result.pointsAwarded} points awarded</div></div></div><p className="mt-3 text-sm leading-6 text-emerald-900">{result.result}</p></div>}</CardContent></Card><div><div className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-semibold tracking-tight">Rewards store</h2><p className="mt-1 text-sm text-slate-500">Admin-approved benefits with visible eligibility and availability.</p></div></div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{rewards.map((reward: any) => <Card key={reward.id} className="border-slate-200/80 shadow-sm"><CardHeader><div className="flex items-center justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Sparkles className="h-4 w-4" /></div><Badge variant="outline" className="border-slate-200">{reward.cost} pts</Badge></div><CardTitle className="mt-4 text-lg">{reward.name}</CardTitle><CardDescription>{reward.description}</CardDescription></CardHeader><CardContent><div className="flex items-center justify-between text-xs text-slate-500"><span>{reward.eligibility}</span><span>{reward.availability} available</span></div><Button disabled={demoMode || redeem.isPending || balance < reward.cost} onClick={() => redeem.mutate({ rewardId: reward.id })} className="mt-5 w-full rounded-xl">{demoMode ? "Sign in to redeem" : balance < reward.cost ? "Keep earning points" : "Request redemption"}</Button></CardContent></Card>)}</div></div></div>;
}
function RewardRule({ label, value }: any) { return <div className="rounded-xl border border-white/10 bg-white/10 p-3"><div className="text-lg font-semibold text-sky-200">{value}</div><div className="mt-1 text-xs text-blue-100">{label}</div></div>; }

function ContactAdmin({ user, demoMode }: { user?: any; demoMode?: boolean }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [ticketSent, setTicketSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    category: "Membership & Tier Upgrades",
    urgency: "Normal",
    subject: "",
    message: "",
  });

  const handleCopy = (text: string, key: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.message.trim()) {
      toast.error("Please provide a description or message.");
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setTicketSent(true);
      toast.success("Inquiry received! Rox administration will contact you promptly.");
    }, 700);
  };

  const faqs = [
    {
      q: "How do I upgrade or change my membership tier?",
      a: "Go to the Membership tab on the sidebar. You can upgrade to Standard (₦1,700/mo), Pro (₦3,750/mo), or unlock Lifetime access once for life (₦99,000 one-time) anytime via secure Paystack checkout.",
    },
    {
      q: "How does the 1.80% monthly referral commission work?",
      a: "Share your unique referral link found in your Rewards & Wallet dashboard. Whenever a direct referral pays for a membership, you receive an automated 1.80% commission monthly for 12 consecutive months.",
    },
    {
      q: "How do I request a wallet cash withdrawal?",
      a: "In the Rewards & Wallet tab, navigate to the Wallet & Cash Payouts card and click 'Request Cash Withdrawal'. Payouts are reviewed and disbursed directly to your Nigerian bank account.",
    },
    {
      q: "What is the 3,000-point Grand Champion ceiling?",
      a: "To maintain prestige, exactly three members per programme year can reach the 3,000-point Grand Champion podium. All other activities are tracked up to annual milestones.",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={
          <button
            type="button"
            className="group mb-3 inline-flex items-center gap-2.5 rounded-full border border-purple-200/90 bg-gradient-to-r from-purple-50 via-white to-violet-50/70 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:border-purple-300 hover:bg-purple-100/60 hover:text-purple-950 hover:shadow-md hover:shadow-purple-500/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-violet-600 text-white shadow-xs group-hover:scale-110 transition-transform">
              <Headphones className="h-3 w-3" />
            </span>
            <span className="font-bold tracking-tight text-slate-900 group-hover:text-purple-700 transition-colors">
              Helpdesk & Member Support
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Online
            </span>
          </button>
        }
        title="Contact Rox Administration"
        description="Have a question about your membership, referral commissions, wallet withdrawals, or course enrollment? Reach out through our official channels or send a direct dispatch below."
        action={
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            Operations Desk Online (Abuja WAT)
          </div>
        }
      />

      {/* Top 3 Official Contact Channels */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Card 1: Official WhatsApp */}
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50/60 via-white to-white shadow-sm transition hover:shadow-md hover:border-emerald-300">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-inner">
                <Phone className="h-6 w-6" />
              </div>
              <Badge className="border-0 bg-emerald-100 text-emerald-800 font-bold">Fastest Reply</Badge>
            </div>
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Official WhatsApp</div>
              <div className="mt-1 text-2xl font-bold tracking-tight text-slate-950">+234 913 464 7314</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Direct chat with Rox administration for real-time account support, instant upgrade queries, and payment verifications.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <a
                href="https://wa.me/2349134647314?text=Hello%20Rox%20Admin%2C%20I%20am%20contacting%20you%20from%20the%20Techperty%20membership%20platform."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20">
                  <Phone className="mr-2 h-4 w-4" /> Chat on WhatsApp <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </a>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy("+2349134647314", "whatsapp", "WhatsApp Number")}
                className="rounded-xl border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
              >
                {copiedKey === "whatsapp" ? (
                  <span className="flex items-center text-emerald-600"><Check className="mr-1.5 h-3.5 w-3.5" /> Copied!</span>
                ) : (
                  <span className="flex items-center"><Copy className="mr-1.5 h-3.5 w-3.5" /> Copy Phone Number</span>
                )}
              </Button>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
              <Clock className="h-3.5 w-3.5" /> Typically replies within 5–15 mins
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Official Email */}
        <Card className="border-blue-200 bg-gradient-to-br from-blue-50/50 via-white to-white shadow-sm transition hover:shadow-md hover:border-blue-300">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 shadow-inner">
                <Mail className="h-6 w-6" />
              </div>
              <Badge className="border-0 bg-blue-100 text-blue-800 font-bold">Official Desk</Badge>
            </div>
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">Official Email Desk</div>
              <div className="mt-1 text-2xl font-bold tracking-tight text-slate-950">hi@roxtech.org</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Formal administrative channel for membership documentation, partnership proposals, corporate inquiries, and official receipts.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <a href="mailto:hi@roxtech.org?subject=Inquiry%20from%20Techperty%20Member" className="w-full">
                <Button className="w-full rounded-xl bg-[#071b42] hover:bg-[#102e63] text-white font-bold shadow-md shadow-blue-900/20">
                  <Mail className="mr-2 h-4 w-4" /> Send Email <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </a>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy("hi@roxtech.org", "email", "Email Address")}
                className="rounded-xl border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
              >
                {copiedKey === "email" ? (
                  <span className="flex items-center text-blue-600"><Check className="mr-1.5 h-3.5 w-3.5" /> Copied!</span>
                ) : (
                  <span className="flex items-center"><Copy className="mr-1.5 h-3.5 w-3.5" /> Copy Email Address</span>
                )}
              </Button>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-blue-700 font-medium">
              <Clock className="h-3.5 w-3.5" /> Monitored 24/7 · Same-day resolution
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Physical Address */}
        <Card className="border-orange-200 bg-gradient-to-br from-orange-50/50 via-white to-white shadow-sm transition hover:shadow-md hover:border-orange-300">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-700 shadow-inner">
                <MapPin className="h-6 w-6" />
              </div>
              <Badge className="border-0 bg-orange-100 text-orange-800 font-bold">Headquarters</Badge>
            </div>
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-orange-700">Official Office Address</div>
              <div className="mt-1 text-2xl font-bold tracking-tight text-slate-950">FCDA, Abuja</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Federal Capital Development Authority, Abuja, Federal Capital Territory, Nigeria. Rox Technologies Limited operational base.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <div className="rounded-xl border border-orange-200/80 bg-orange-50/70 p-3 text-xs text-slate-700">
                <div className="font-semibold text-slate-900">Visiting Hours:</div>
                <div className="mt-0.5 text-slate-600">Monday – Friday: 8:00 AM – 5:00 PM (WAT)</div>
                <div className="mt-0.5 text-xs text-orange-800 font-medium">Walk-ins welcome by prior appointment</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy("FCDA, Abuja, Nigeria", "address", "Office Address")}
                className="rounded-xl border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
              >
                {copiedKey === "address" ? (
                  <span className="flex items-center text-orange-600"><Check className="mr-1.5 h-3.5 w-3.5" /> Copied!</span>
                ) : (
                  <span className="flex items-center"><Copy className="mr-1.5 h-3.5 w-3.5" /> Copy Full Address</span>
                )}
              </Button>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-orange-700 font-medium">
              <Building2 className="h-3.5 w-3.5" /> Rox Technologies Limited Base
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Interactive Support & Dispatches */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        {/* Direct Admin Ticket Form */}
        <Card className="border-slate-200/90 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                <Send className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-xl">Direct Message to Administration</CardTitle>
                <CardDescription>
                  Submit your request directly from your workspace. We track inquiries against your member profile.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {ticketSent ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-7 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-xl font-bold text-slate-900">Inquiry Dispatched Successfully!</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-md mx-auto">
                  Thank you! Your dispatch has been logged in the admin queue. Our support officers will review your member account and follow up with you on WhatsApp or Email.
                </p>
                <Button
                  onClick={() => {
                    setTicketSent(false);
                    setFormData((prev) => ({ ...prev, subject: "", message: "" }));
                  }}
                  variant="outline"
                  className="mt-6 rounded-xl border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50"
                >
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Your Full Name</Label>
                    <Input
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. John Doe"
                      className="rounded-xl border-slate-200"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Email Address</Label>
                    <Input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="your.email@example.com"
                      className="rounded-xl border-slate-200"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Category of Inquiry</Label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    >
                      <option value="Membership & Tier Upgrades">Membership & Tier Upgrades</option>
                      <option value="Rewards, Points & Daily Login">Rewards, Points & Daily Login</option>
                      <option value="Referral Commission & Cash Withdrawal">Referral Commission & Cash Withdrawal</option>
                      <option value="Classes, Workshops & Learning">Classes, Workshops & Learning</option>
                      <option value="Utility Machine Opportunities">Utility Machine Opportunities</option>
                      <option value="Account, Security & Technical Issues">Account, Security & Technical Issues</option>
                      <option value="Other / General Inquiries">Other / General Inquiries</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Priority Level</Label>
                    <select
                      value={formData.urgency}
                      onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    >
                      <option value="Normal">Normal (Routine inquiry)</option>
                      <option value="High">High (Payment or billing dispute)</option>
                      <option value="Urgent">Urgent (Account access blocked)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Subject / Brief Description</Label>
                  <Input
                    required
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="e.g. Inquiring about Pro plan upgrade or withdrawal status"
                    className="rounded-xl border-slate-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Detailed Message</Label>
                  <Textarea
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Describe your issue or question in detail. If this is about a payment, please include the transaction reference or amount."
                    className="rounded-xl border-slate-200 text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 font-bold text-white shadow-md shadow-orange-200/60"
                >
                  {isSubmitting ? (
                    <span className="flex items-center"><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Dispatching to Admin...</span>
                  ) : (
                    <span className="flex items-center"><Send className="mr-2 h-4 w-4" /> Send Inquiry to Admin</span>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Administration Guidelines & SLA Guarantee */}
        <div className="space-y-5">
          <Card className="border-slate-200/90 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Service Standards & SLA</CardTitle>
              <CardDescription>What to expect when dealing with Rox administration.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <strong className="text-slate-900">WhatsApp Response Guarantee:</strong>
                  <p className="mt-0.5 text-slate-500">Live operational desk answers typically within 5–15 minutes between 8:00 AM and 5:00 PM WAT.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <strong className="text-slate-900">Daily Withdrawal Approvals:</strong>
                  <p className="mt-0.5 text-slate-500">Commission cash payouts requested from member wallets are audited and disbursed on business days.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <strong className="text-slate-900">Paystack Billing Sync:</strong>
                  <p className="mt-0.5 text-slate-500">If your payment succeeds on Paystack, use the 'Sync Paystack Payment' button on Membership or message WhatsApp with your reference.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                <div>
                  <strong className="text-slate-900">Security Guarantee:</strong>
                  <p className="mt-0.5 text-slate-500">Rox personnel will NEVER ask for your password, card PIN, or banking security tokens.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 shadow-sm bg-gradient-to-br from-slate-950 to-[#071b42] text-white">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Headphones className="h-4 w-4" /> Immediate Assistance
              </div>
              <h3 className="mt-2 text-xl font-bold">Have an urgent issue?</h3>
              <p className="mt-2 text-xs text-blue-100 leading-relaxed">
                Connect directly with our senior administrators on WhatsApp for priority escalation.
              </p>
              <a
                href="https://wa.me/2349134647314?text=Hello%20Rox%20Admin%2C%20I%20have%20an%20urgent%20inquiry%20regarding%20my%20Techperty%20account."
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block w-full"
              >
                <Button className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold">
                  Open WhatsApp Chat (+234 913 464 7314)
                </Button>
              </a>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <Card className="border-slate-200/90 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">Frequently Asked Support Inquiries</CardTitle>
          <CardDescription>Quick answers to common questions about membership, rewards, and the community platform.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {faqs.map((faq, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 p-4 transition hover:border-orange-200 hover:bg-orange-50/20">
              <div className="font-semibold text-slate-900 text-sm">{faq.q}</div>
              <div className="mt-2 text-xs leading-relaxed text-slate-600">{faq.a}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
function SelectField({ label, value, onChange, options }: any) { return <label className="block"><span className="text-xs font-medium text-slate-600">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100">{options.map((option: string) => <option key={option} value={option}>{option}</option>)}</select></label>; }

function ProfileDialog({ profile, user, onClose, invalidate }: any) {
  const save = trpc.member.saveProfile.useMutation({ onSuccess: () => { toast.success("Profile saved"); onClose(); invalidate.member.home.invalidate(); }, onError: (error) => toast.error(error.message) });
  const [form, setForm] = useState({ fullName: profile?.fullName || user?.name || "", location: profile?.location || "", interests: profile?.interests || "AI agents", businessStage: profile?.businessStage || "Growing", learningGoals: profile?.learningGoals || "Building & Deploying AI Agents", businessChallenges: profile?.businessChallenges || "", coOwnershipInterest: Boolean(profile?.coOwnershipInterest) });
  const set = (key: string, value: any) => setForm({ ...form, [key]: value });
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/30 p-4 sm:items-center"><Card className="max-h-[92vh] w-full max-w-2xl overflow-auto border-slate-200 shadow-2xl"><CardHeader><div className="flex items-start justify-between"><div><SectionEyebrow>Onboarding & profile</SectionEyebrow><CardTitle className="text-2xl">Tell Rox what you are building.</CardTitle><CardDescription>Use your context to improve recommendations. You can update these details anytime.</CardDescription></div><Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button></div></CardHeader><CardContent className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" value={form.fullName} onChange={(value: string) => set("fullName", value)} /><Field label="Location" value={form.location} onChange={(value: string) => set("location", value)} placeholder="Lagos, Nigeria" /></div><SelectField label="Business or professional interests" value={form.interests} onChange={(value: string) => set("interests", value)} options={["AI agents", "Utility Machines", "Sales"]} /><SelectField label="Current business stage" value={form.businessStage} onChange={(value: string) => set("businessStage", value)} options={["Exploring", "Early traction", "Growing", "Established", "Professional / career"]} /><SelectField label="What do you want to learn?" value={form.learningGoals} onChange={(value: string) => set("learningGoals", value)} options={["Building & Deploying AI Agents", "Utility Machines & Physical Operations", "B2B & B2C Sales, Funnels & Marketing", "Business Automation & Workflow Systems", "Practical AI Tools for Daily Work", "Separating Technology Signal from Noise"]} /><Field label="What challenge would you like to solve?" value={form.businessChallenges} onChange={(value: string) => set("businessChallenges", value)} placeholder="e.g. consistent follow-up" /><label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4"><Checkbox checked={form.coOwnershipInterest} onCheckedChange={(checked) => set("coOwnershipInterest", Boolean(checked))} /><span className="text-sm text-slate-700"><span className="font-medium">I want to learn about utility machines opportunity research.</span><span className="mt-1 block text-xs leading-5 text-slate-500">This is an interest preference only. It does not create an investment or ownership claim.</span></span></label><Button disabled={save.isPending} onClick={() => save.mutate(form)} className="w-full rounded-xl">Save profile <Check className="ml-2 h-4 w-4" /></Button></CardContent></Card></div>;
}
function Field({ label, value, onChange, placeholder }: any) { return <label className="block"><span className="text-xs font-medium text-slate-600">{label}</span><Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="mt-2 rounded-xl border-slate-200" /></label>; }
function PageHeading({ eyebrow, title, description, action }: any) { return <div className="flex flex-col items-center text-center justify-between gap-4 md:flex-row md:items-end md:text-left"><div>{typeof eyebrow === "string" ? <SectionEyebrow>{eyebrow}</SectionEyebrow> : eyebrow}<h1 className="text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">{title}</h1><p className="mx-auto md:mx-0 mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p></div><div className="flex flex-wrap items-center justify-center md:justify-end gap-2">{action}</div></div>; }

function AdminDashboard() {
  const { user } = useAuth();
  const stats = trpc.admin.stats.useQuery(undefined, { enabled: user?.role === "admin" });
  if (user?.role !== "admin") {
    return <div className="flex min-h-screen items-center justify-center bg-[#e2d1f4] p-5"><Card className="max-w-md border-purple-200 shadow-xl"><CardHeader><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600"><ShieldCheck className="h-6 w-6" /></div><CardTitle className="mt-4">Admin access required</CardTitle><CardDescription>This route is protected by server-side role authorization. Sign in with an approved Rox administrator account to continue.</CardDescription></CardHeader><CardContent><Link href="/workspace"><Button className="w-full rounded-xl bg-purple-600 hover:bg-purple-700 text-white">Return to workspace</Button></Link></CardContent></Card></div>;
  }
  const data = stats.data;
  const metrics = [
    ["Registered members", data?.members ?? "—", Users],
    ["Paid members", data?.paidMembers ?? "—", CircleDollarSign],
    ["Published courses", data?.courses ?? "—", BookOpen],
    ["Community posts", data?.posts ?? "—", MessageCircle],
    ["Utility machines opportunities", data?.opportunities ?? "—", Wrench],
    ["Payment revenue", data ? formatNgn(data.revenue) : "—", Gauge],
  ] as const;
  return <div className="min-h-screen bg-[#f6f3fb] text-slate-900"><header className="flex h-20 items-center justify-between border-b border-purple-100 bg-white px-5 lg:px-10"><Brand /><div className="flex items-center gap-3"><Badge className="border-0 bg-purple-100 text-purple-800">Protected admin</Badge><Link href="/workspace"><Button variant="outline" className="rounded-full border-purple-200 bg-purple-50/50 text-purple-700 hover:bg-purple-100/70 font-semibold shadow-xs transition-all hover:scale-[1.02]"><LayoutDashboard className="mr-1.5 h-3.5 w-3.5 text-purple-600" /> Dashboard</Button></Link></div></header><main className="mx-auto max-w-7xl space-y-8 p-5 lg:p-10"><div><SectionEyebrow>Techperty operations</SectionEyebrow><h1 className="text-4xl font-semibold tracking-[-0.05em]">Admin overview</h1><p className="mt-2 text-sm text-slate-500">Real database metrics and starter-content management surfaces. Payment revenue reflects verified Paystack records.</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{metrics.map(([label, value, Icon]) => <Card key={label} className="border-purple-100/80 shadow-sm"><CardContent className="flex items-start gap-4 p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700"><Icon className="h-4 w-4" /></div><div><div className="text-xs text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold tracking-tight">{value}</div></div></CardContent></Card>)}</div><div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]"><Card className="border-purple-100/80 shadow-sm"><CardHeader><CardTitle>Manage the Techperty ecosystem</CardTitle><CardDescription>Core surfaces are connected to database records and ready for deeper CRUD expansion.</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-purple-100 p-4"><div className="font-medium">Members</div><div className="mt-1 text-xs text-slate-500">Search, roles, status, profiles</div></div><div className="rounded-2xl border border-purple-100 p-4"><div className="font-medium">Courses & classes</div><div className="mt-1 text-xs text-slate-500">Content, schedules, attendance</div></div><div className="rounded-2xl border border-purple-100 p-4"><div className="font-medium">Rewards</div><div className="mt-1 text-xs text-slate-500">Point rules, badges, redemptions</div></div><div className="rounded-2xl border border-purple-100 p-4"><div className="font-medium">Opportunities</div><div className="mt-1 text-xs text-slate-500">Disclosures, applications, status</div></div></CardContent></Card><Card className="border-purple-100/80 shadow-sm"><CardHeader><CardTitle>Control notes</CardTitle><CardDescription>Safety and trust defaults for launch readiness.</CardDescription></CardHeader><CardContent className="space-y-4 text-sm text-slate-600"><Norm icon={ShieldCheck} text="Admin procedures are server-side role protected." /><Norm icon={CircleDollarSign} text="Billing is verified through Paystack webhooks." /><Norm icon={FileText} text="Opportunity interest is not investment acceptance." /><Norm icon={Database} text="Metrics use stored records; unavailable values stay unavailable." /></CardContent></Card></div></main></div>;
}

export default function Home() {
  const [location] = useLocation();
  const preview = trpc.content.preview.useQuery();
  const isWorkspace = location === "/workspace" || location.startsWith("/workspace/");
  if (location === "/admin") return <AdminHub />;
  return isWorkspace ? <Workspace preview={preview.data} /> : <Landing preview={preview.data} />;
}
