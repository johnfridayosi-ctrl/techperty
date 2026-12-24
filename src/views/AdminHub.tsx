"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Compass,
  CreditCard,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  Newspaper,
  Play,
  Plus,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Video,
  Wallet,
  Wrench,
} from "lucide-react";
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import MachineManagement from "./MachineManagement";
import CommunityManagement from "./CommunityManagement";
import ClassManagement from "./ClassManagement";
import AdminRewardsManagement from "./AdminRewardsManagement";
import AdminAnnouncements from "./AdminAnnouncements";
import AdminAdvertManagement from "./AdminAdvertManagement";
import AdminEventManagement from "./AdminEventManagement";
import { AdminCardOrdersManagement } from "./AdminCardOrdersManagement";
import AdminPartnersManagement from "@/components/AdminPartnersManagement";
import AdminOpportunityManagement from "@/components/AdminOpportunityManagement";
import { AdminMasterDashboard } from "@/components/admin/AdminMasterDashboard";
import { AdminMembersManagement } from "@/components/admin/AdminMembersManagement";
import { AdminSupportCentre } from "@/components/admin/AdminSupportCentre";
import { AdminFinanceManagement } from "@/components/admin/AdminFinanceManagement";
import { AdminReportsCenter } from "@/components/admin/AdminReportsCenter";
import { AdminAuditLogs } from "@/components/admin/AdminAuditLogs";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { AdminMentorsManagement } from "@/components/admin/AdminMentorsManagement";
import { AdminCommunityPoolManagement } from "@/components/admin/AdminCommunityPoolManagement";
import { AdminChiefsManagement } from "@/components/admin/AdminChiefsManagement";
import { canAccessModule, ADMIN_ROLES, AdminRoleKey } from "@/lib/admin-constants";
import { RecaptchaWidget, RECAPTCHA_SITE_KEY } from "@/components/RecaptchaWidget";

export const ADMIN_NAV_SECTIONS = [
  {
    title: "Executive Control",
    items: [
      { id: "overview", label: "Master Dashboard", icon: LayoutDashboard, moduleId: "overview" },
      { id: "members", label: "Members Directory", icon: Users, moduleId: "members" },
      { id: "chiefs", label: "Council of 12 Chiefs", icon: Crown, moduleId: "chiefs_council" },
    ],
  },
  {
    title: "Treasury & Finance",
    items: [
      { id: "financial-records", label: "Financial Records", icon: CircleDollarSign, moduleId: "financial_records" },
      { id: "wallet-ledger", label: "Wallet Ledger", icon: Wallet, moduleId: "wallet_ledger" },
      { id: "community-pool", label: "Community Pool (12%/15%)", icon: TrendingUp, moduleId: "community_pool" },
      { id: "payments", label: "Membership Plans", icon: CreditCard, moduleId: "plans" },
    ],
  },
  {
    title: "Rewards & Marketplace",
    items: [
      { id: "rewards", label: "Rewards & Commissions", icon: Award, moduleId: "rewards" },
      { id: "card-orders", label: "Card Orders (₦2,080)", icon: CreditCard, moduleId: "rewards" },
      { id: "adverts", label: "Advert Board (21)", icon: Sparkles, moduleId: "rewards" },
    ],
  },
  {
    title: "Ecosystem & Radar",
    items: [
      { id: "opportunities", label: "Opportunity Radar", icon: Compass, moduleId: "opportunities" },
      { id: "partners", label: "Partners & Benefits", icon: Building2, moduleId: "partners" },
      { id: "machines", label: "Productive Asset Projects", icon: Wrench, moduleId: "asset_projects" },
    ],
  },
  {
    title: "Learning Academy",
    items: [
      { id: "courses", label: "Academy Courses", icon: BookOpen, moduleId: "academy" },
      { id: "mentors", label: "Faculty & Mentors", icon: Users, moduleId: "mentors" },
      { id: "classes", label: "Classes & Events", icon: CalendarDays, moduleId: "events" },
      { id: "events-board", label: "Events Board (10)", icon: ImageIcon, moduleId: "events" },
    ],
  },
  {
    title: "Community & Support",
    items: [
      { id: "support", label: "Support Centre (12 Categories)", icon: LifeBuoy, moduleId: "support" },
      { id: "community", label: "Community Threads", icon: MessageCircle, moduleId: "community" },
      { id: "announcements", label: "News & Notifications", icon: Newspaper, moduleId: "notifications" },
    ],
  },
  {
    title: "Intelligence & Governance",
    items: [
      { id: "analytics", label: "Reports & Analytics", icon: BarChart3, moduleId: "analytics" },
      { id: "audit-logs", label: "Immutable Audit Logs", icon: ShieldAlert, moduleId: "audit_logs" },
      { id: "settings", label: "System Settings", icon: Settings, moduleId: "settings" },
    ],
  },
] as const;

export type Tab =
  | "overview"
  | "members"
  | "chiefs"
  | "financial-records"
  | "wallet-ledger"
  | "community-pool"
  | "payments"
  | "rewards"
  | "card-orders"
  | "adverts"
  | "opportunities"
  | "partners"
  | "machines"
  | "courses"
  | "mentors"
  | "classes"
  | "events-board"
  | "support"
  | "community"
  | "announcements"
  | "analytics"
  | "audit-logs"
  | "settings";

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm border border-slate-200/90 overflow-hidden">
        <img
          src="/rox-tech-logo.png"
          alt="Rox Tech Matrix Logo"
          className="h-full w-full object-contain"
        />
      </div>
      <div>
        <div className="font-bold text-xs uppercase tracking-[0.16em] text-slate-950">
          ROX TECH
        </div>
        <div className="text-xs font-bold tracking-wider text-[#0091ff] uppercase">
          CONTROL CENTRE
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1.5 rounded-xl border-slate-200"
      />
    </label>
  );
}

function AdminAuthScreen({
  user,
  onLoggedIn,
}: {
  user: any;
  onLoggedIn: () => void;
}) {
  const { logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaReset, setRecaptchaReset] = useState(0);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (!email.trim() || !password) {
        setError("Admin email and password are required.");
        setIsSubmitting(false);
        return;
      }
      if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
        setError("Please complete the reCAPTCHA verification.");
        setIsSubmitting(false);
        return;
      }
      const apiRes = await fetch("/api/auth", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password, recaptchaToken }),
      });
      const res = await apiRes.json().catch(() => ({ success: false, error: "Network error occurred." }));
      if (!res.success) {
        const err = res.error || "";
        setError(
          err.includes("Server Components render")
            ? "Invalid admin credentials. Please verify your email and password."
            : err || "Login failed. Please check your admin credentials."
        );
        setRecaptchaReset((n) => n + 1);
        setIsSubmitting(false);
        return;
      }
      const loggedUser = res.user || res;
      const isOwner = loggedUser.email === "johnosifriday@gmail.com" || loggedUser.email === "johnfridayosi@gmail.com";
      const isManagerOrAdmin =
        isOwner ||
        loggedUser.role === "admin" ||
        loggedUser.role === "super_admin" ||
        loggedUser.role === "opportunity_manager" ||
        Boolean(loggedUser.isOpportunityManager) ||
        Boolean(loggedUser.adminRole && loggedUser.adminRole !== "member");

      if (!isManagerOrAdmin) {
        setError("This account is not authorized as an administrator. Please sign in with an administrative account.");
        setIsSubmitting(false);
        return;
      }
      const token = res.token || res.openId || loggedUser.openId;
      if (typeof window !== "undefined" && token) {
        document.cookie = `app_session_id=${encodeURIComponent(token)}; path=/; max-age=31536000; SameSite=Lax`;
        localStorage.setItem("app_session_id", token);
        localStorage.setItem("techperty_user", JSON.stringify(loggedUser));
      }
      toast.success(`Welcome back, Admin ${loggedUser.name || loggedUser.email}!`);
      onLoggedIn();
      window.location.reload();
    } catch (err: any) {
      const msg = err?.message || "";
      setError(
        msg.includes("Server Components render")
          ? "Invalid admin credentials. Please verify your email and password."
          : msg || "Login failed. Please check your admin credentials."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e2d1f4] p-5">
      <Card className="w-full max-w-lg border-purple-200 shadow-2xl">
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between">
            <Brand />
            <Badge className="border-0 bg-purple-100 text-purple-800">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Admin Portal
            </Badge>
          </div>
          <div>
            <CardTitle className="text-2xl font-semibold tracking-tight text-slate-900">
              {user ? "Admin Access Required" : "Admin Sign In"}
            </CardTitle>
            <CardDescription className="mt-1.5 text-sm text-slate-500">
              {user ? (
                <>
                  You are currently signed in as{" "}
                  <strong className="text-slate-900">{user.email || user.name}</strong> with role{" "}
                  <span className="rounded bg-slate-200 px-1 py-0.5 font-mono text-xs text-slate-800">
                    {user.role}
                  </span>
                  . Sign in with your administrator account stored in MySQL to continue.
                </>
              ) : (
                "Sign in with your Techperty administrator credentials to manage the ecosystem."
              )}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Admin Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@techperty.org"
                  className="rounded-xl border-slate-200 pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Admin Password</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="rounded-xl border-slate-200 pl-9 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <RecaptchaWidget onVerify={setRecaptchaToken} resetSignal={recaptchaReset} />

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 font-medium text-white shadow-lg shadow-purple-200 hover:from-purple-700 hover:to-violet-700"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying Admin...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" /> Sign In as Admin
                </span>
              )}
            </Button>
          </form>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            {user && (
              <Button
                variant="outline"
                onClick={handleSignOut}
                className="flex-1 rounded-xl text-xs text-slate-600"
              >
                <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign out current user
              </Button>
            )}
            <Link href="/workspace" className="flex-1">
              <Button variant="outline" className="w-full rounded-xl text-xs">
                Return to workspace
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminHub() {
  const { user, loading, logout } = useAuth();
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p) return p as Tab;
    }
    return "overview";
  });
  const [selectedMachine, setSelectedMachine] = useState<number | null>(null);
  const isOwner = user?.email === "johnosifriday@gmail.com" || user?.email === "johnfridayosi@gmail.com";
  const userAdminRole = (user?.adminRole || (user?.role === "admin" ? "super_admin" : user?.role) || "member") as AdminRoleKey;
  const isAuthorizedAdmin =
    isOwner ||
    user?.role === "admin" ||
    user?.role === "super_admin" ||
    user?.role === "opportunity_manager" ||
    Boolean((user as any)?.isOpportunityManager) ||
    Boolean(user?.adminRole && user.adminRole !== "member");
  const management = trpc.admin.management.useQuery(undefined, { enabled: Boolean(isAuthorizedAdmin) });
  const utils = trpc.useUtils();

  // Navigate to tab and synchronize with browser history
  const navigateToTab = (newTab: Tab, replace = false) => {
    if (newTab === tab && !selectedMachine) return;
    if (selectedMachine !== null) {
      setSelectedMachine(null);
    }

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (newTab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", newTab);
      }

      if (replace) {
        window.history.replaceState({ tab: newTab, isInitial: false }, "", url.toString());
      } else {
        window.history.pushState({ tab: newTab, isInitial: false }, "", url.toString());
      }
    }

    setTab(newTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Device Back & Forward Navigation handlers
  const handleDeviceBack = () => {
    if (selectedMachine !== null) {
      setSelectedMachine(null);
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    } else {
      navigateToTab("overview");
    }
  };

  const handleDeviceForward = () => {
    if (typeof window !== "undefined") {
      window.history.forward();
    }
  };

  // Browser History & Popstate integration (Handles device back/forward buttons, swipe gestures)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const currentParams = new URLSearchParams(window.location.search);
    const initialTab = (currentParams.get("tab") as Tab) || "overview";

    if (!window.history.state || typeof window.history.state.tab !== "string") {
      window.history.replaceState({ tab: initialTab, isInitial: true }, "", window.location.href);
    }

    const handlePopState = (event: PopStateEvent) => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetTab = (event.state?.tab || searchParams.get("tab") || "overview") as Tab;
      if (selectedMachine !== null) {
        setSelectedMachine(null);
      }
      setTab(targetTab);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [selectedMachine]);

  const createCourse = trpc.admin.createCourse.useMutation({
    onSuccess: () => {
      toast.success("Course created");
      utils.admin.management.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const updateCourse = trpc.admin.updateCourse.useMutation({
    onSuccess: () => {
      toast.success("Course updated");
      utils.admin.management.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const createOpportunity = trpc.admin.createOpportunity.useMutation({
    onSuccess: () => {
      toast.success("Machine opportunity created");
      utils.admin.management.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const updateOpportunity = trpc.admin.updateOpportunity.useMutation({
    onSuccess: () => {
      toast.success("Machine opportunity updated");
      utils.admin.management.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const updatePlan = trpc.admin.updatePlan.useMutation({
    onSuccess: () => {
      toast.success("Membership plan updated");
      utils.admin.management.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const [course, setCourse] = useState({
    slug: "",
    title: "",
    category: "",
    description: "",
    level: "Beginner",
    durationMinutes: "45",
    lessonsCount: "3",
    videoUrl: "",
    thumbnailUrl: "",
  });

  const [machine, setMachine] = useState({
    name: "",
    category: "Utility machines",
    location: "",
    summary: "",
    description: "",
    estimatedCost: "0",
    requiredFunding: "0",
    minParticipation: "0",
    participationUnits: "1",
    ownershipStructure: "",
    operatingModel: "",
    risks: "",
    disclosures: "",
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#e2d1f4]">
        <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
      </div>
    );
  }

  // If unauthenticated or not an admin / opportunity manager, render the dedicated Admin Auth Screen
  if (!user || !isAuthorizedAdmin) {
    return (
      <AdminAuthScreen
        user={user}
        onLoggedIn={() => {
          utils.auth.me.invalidate();
        }}
      />
    );
  }

  const data = management.data;

  // Granular Navigation Sections with RBAC filter
  const authorizedNavSections = ADMIN_NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => canAccessModule(userAdminRole, item.moduleId as any, isOwner)),
  })).filter((section) => section.items.length > 0);

  // Map each tab to its underlying module ID
  const TAB_MODULE_MAP: Record<Tab, any> = {
    overview: "overview",
    members: "members",
    chiefs: "chiefs_council",
    "financial-records": "financial_records",
    "wallet-ledger": "wallet_ledger",
    "community-pool": "community_pool",
    payments: "plans",
    rewards: "rewards",
    "card-orders": "rewards",
    adverts: "rewards",
    opportunities: "opportunities",
    partners: "partners",
    machines: "asset_projects",
    courses: "academy",
    mentors: "mentors",
    classes: "events",
    "events-board": "events",
    support: "support",
    community: "community",
    announcements: "notifications",
    analytics: "analytics",
    "audit-logs": "audit_logs",
    settings: "settings",
  };

  const currentModuleId = TAB_MODULE_MAP[tab] || "overview";
  const hasAccessToCurrentTab = canAccessModule(userAdminRole, currentModuleId, isOwner);

  if (selectedMachine !== null) {
    return (
      <div className="min-h-screen bg-[#e2d1f4] text-slate-900">
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-purple-100 bg-white px-5 py-4 lg:px-10">
          <div className="flex items-center gap-3 sm:gap-4">
            <Brand />
            {/* Device Back & Forward Navigation Controls */}
            <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 border border-slate-200/80 shadow-2xs">
              <button
                type="button"
                onClick={handleDeviceBack}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer shadow-2xs active:scale-95"
                title="Navigate Back on Device (Browser Back)"
                aria-label="Navigate Back"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleDeviceForward}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer shadow-2xs active:scale-95"
                title="Navigate Forward on Device (Browser Forward)"
                aria-label="Navigate Forward"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedMachine(null)}
              className="rounded-xl border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold"
            >
              <ChevronLeft className="mr-1 h-3.5 w-3.5" /> Back to Machine Opportunities
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="border-0 bg-blue-50 text-blue-800 font-semibold text-xs border border-blue-200">
              Admin: {user.name || user.email}
            </Badge>
            <Link href="/workspace">
              <Button variant="outline" className="rounded-full border-purple-200 bg-purple-50/50 text-purple-700 hover:bg-purple-100/70 font-semibold shadow-xs transition-all hover:scale-[1.02]">
                <LayoutDashboard className="mr-1.5 h-3.5 w-3.5 text-purple-600" /> Member Workspace
              </Button>
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-5 lg:p-10">
          <MachineManagement
            opportunityId={selectedMachine}
            onBack={() => setSelectedMachine(null)}
          />
        </main>
      </div>
    );
  }

  const submitCourse = () =>
    createCourse.mutate({
      ...course,
      durationMinutes: Number(course.durationMinutes),
      lessonsCount: Number(course.lessonsCount),
      published: true,
    });

  const submitMachine = () =>
    createOpportunity.mutate({
      ...machine,
      estimatedCost: Number(machine.estimatedCost),
      requiredFunding: Number(machine.requiredFunding),
      minParticipation: Number(machine.minParticipation),
      participationUnits: Number(machine.participationUnits),
      status: "open_for_applications",
    });

  return (
    <div className="min-h-screen bg-[#e2d1f4] text-slate-900">
      <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-purple-100 bg-white px-5 py-4 lg:px-10">
        <div className="flex items-center gap-3 sm:gap-4">
          <Brand />

          {/* Device Hardware & Browser Back/Forward Navigation Controls */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 border border-slate-200/80 shadow-2xs">
            <button
              type="button"
              onClick={handleDeviceBack}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer shadow-2xs active:scale-95"
              title="Navigate Back on Device (Browser Back)"
              aria-label="Navigate Back"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleDeviceForward}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer shadow-2xs active:scale-95"
              title="Navigate Forward on Device (Browser Forward)"
              aria-label="Navigate Forward"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <span className="text-slate-300">/</span>
            <span className="capitalize text-slate-800 font-bold bg-slate-100 px-2.5 py-0.5 rounded-md">
              {tab.replace(/-/g, " ")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge className="border-0 bg-blue-50 text-blue-800 font-semibold text-xs py-1 px-3 border border-blue-200">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
            {isOwner ? "Super Administrator (Owner)" : `${userAdminRole.replace(/_/g, " ").toUpperCase()}`}: {user.name || user.email}
          </Badge>
          <Link href="/workspace">
            <Button variant="outline" className="rounded-full border-purple-200 bg-purple-50/50 text-purple-700 hover:bg-purple-100/70 font-semibold shadow-xs transition-all hover:scale-[1.02]">
              <LayoutDashboard className="mr-1.5 h-3.5 w-3.5 text-purple-600" /> Member Workspace
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await logout();
              window.location.reload();
            }}
            className="rounded-full text-slate-600 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 p-5 lg:grid-cols-[250px_1fr] lg:p-10">
        <aside className="space-y-4">
          <div className="mb-3">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">
              Rox Operations
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Admin Control</h1>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Role: <span className="font-semibold text-slate-800 capitalize">{userAdminRole.replace(/_/g, " ")}</span>
            </p>
          </div>

          <div className="space-y-3">
            {authorizedNavSections.map((section) => (
              <div key={section.title} className="space-y-1">
                <div className="px-2 pt-2 pb-0.5 text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
                  {section.title}
                </div>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateToTab(item.id as Tab)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                        tab === item.id
                          ? "bg-[#071b42] text-white shadow-md shadow-blue-950/20 font-semibold"
                          : "text-slate-600 hover:bg-white hover:text-slate-950"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        <main className="space-y-6">
          {!hasAccessToCurrentTab ? (
            <Card className="border-rose-200 bg-rose-50/40 p-8 text-center shadow-xs">
              <ShieldAlert className="mx-auto h-12 w-12 text-rose-600 mb-3" />
              <h3 className="text-lg font-bold text-slate-900">Restricted Administrative Area</h3>
              <p className="mt-1 text-xs text-slate-600 max-w-md mx-auto">
                Your assigned role ({userAdminRole.replace(/_/g, " ").toUpperCase()}) does not possess granular permissions to access the "{currentModuleId.replace(/_/g, " ")}" module.
              </p>
              <div className="mt-4">
                <Button onClick={() => navigateToTab("overview")} className="rounded-xl bg-[#071b42] text-white text-xs">
                  Return to Master Dashboard
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {tab === "overview" && <AdminMasterDashboard onNavigateTab={(t: string) => navigateToTab(t as Tab)} currentUser={user} />}

              {tab === "members" && <AdminMembersManagement currentUser={user} />}

              {tab === "chiefs" && <AdminChiefsManagement />}

              {tab === "financial-records" && <AdminFinanceManagement userRole={userAdminRole} isOwner={isOwner} />}

              {tab === "wallet-ledger" && <AdminFinanceManagement userRole={userAdminRole} isOwner={isOwner} />}

              {tab === "community-pool" && <AdminCommunityPoolManagement />}

              {tab === "payments" && <Payments data={data} updatePlan={updatePlan} />}

              {tab === "rewards" && <AdminRewardsManagement />}

              {tab === "card-orders" && <AdminCardOrdersManagement />}

              {tab === "adverts" && <AdminAdvertManagement />}

              {tab === "events-board" && <AdminEventManagement />}

              {tab === "opportunities" && <AdminOpportunityManagement user={user} />}

              {tab === "partners" && <AdminPartnersManagement />}

              {tab === "mentors" && <AdminMentorsManagement />}

              {tab === "support" && <AdminSupportCentre currentUser={user} />}

              {tab === "community" && <CommunityManagement threads={data?.community ?? []} />}

              {tab === "announcements" && <AdminAnnouncements />}

              {tab === "analytics" && <AdminReportsCenter />}

              {tab === "audit-logs" && <AdminAuditLogs />}

              {tab === "settings" && <AdminSettings />}

              {tab === "classes" && (
                <ClassManagement
                  classes={data?.classes ?? []}
                  onChanged={() => utils.admin.management.invalidate()}
                />
              )}

              {tab === "courses" && (
                <section className="space-y-6">
                  <Header
                    title="Courses"
                    description="Create, publish, and maintain learning paths visible to members."
                    icon={BookOpen}
                  />
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Plus className="h-4 w-4" /> Create course
                      </CardTitle>
                      <CardDescription>
                        New courses are published immediately and can be unpublished from the list below.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                      <Field
                        label="Slug"
                        value={course.slug}
                        onChange={(value) => setCourse({ ...course, slug: value })}
                        placeholder="ai-for-operators"
                      />
                      <Field
                        label="Title"
                        value={course.title}
                        onChange={(value) => setCourse({ ...course, title: value })}
                        placeholder="AI for Operators"
                      />
                      <Field
                        label="Category"
                        value={course.category}
                        onChange={(value) => setCourse({ ...course, category: value })}
                        placeholder="Practical AI"
                      />
                      <Field
                        label="Level"
                        value={course.level}
                        onChange={(value) => setCourse({ ...course, level: value })}
                        placeholder="Beginner"
                      />
                      <Field
                        label="Duration (minutes)"
                        value={course.durationMinutes}
                        onChange={(value) => setCourse({ ...course, durationMinutes: value })}
                      />
                      <Field
                        label="Lessons"
                        value={course.lessonsCount}
                        onChange={(value) => setCourse({ ...course, lessonsCount: value })}
                      />
                      <Field
                        label="Video link (YouTube, Vimeo, or direct video)"
                        value={course.videoUrl}
                        onChange={(value) => setCourse({ ...course, videoUrl: value })}
                        placeholder="https://www.youtube.com/watch?v=..."
                      />
                      <Field
                        label="Thumbnail override (optional)"
                        value={course.thumbnailUrl}
                        onChange={(value) => setCourse({ ...course, thumbnailUrl: value })}
                        placeholder="Leave blank to auto-use the YouTube thumbnail"
                      />
                      <label className="md:col-span-2">
                        <span className="text-xs font-medium text-slate-600">Description</span>
                        <Textarea
                          value={course.description}
                          onChange={(event) => setCourse({ ...course, description: event.target.value })}
                          className="mt-1.5 rounded-xl border-slate-200"
                        />
                      </label>
                      <Button
                        onClick={submitCourse}
                        disabled={createCourse.isPending}
                        className="w-fit rounded-xl bg-orange-500 hover:bg-orange-600"
                      >
                        <Save className="mr-2 h-4 w-4" />
                        Create course
                      </Button>
                    </CardContent>
                  </Card>
                  <div className="grid gap-4">
                    {(data?.courses ?? []).map((item) => (
                      <CourseMediaRow key={item.id} item={item} updateCourse={updateCourse} />
                    ))}
                  </div>
                </section>
              )}

              {tab === "machines" && (
                <section className="space-y-6">
                  <Header
                    title="Utility machines opportunities"
                    description="Manage machine opportunities, disclosures, assumptions, and application status."
                    icon={Wrench}
                  />
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Plus className="h-4 w-4" /> Add machine opportunity
                      </CardTitle>
                      <CardDescription>
                        Every listing keeps the non-binding expression-of-interest and disclosure language visible to members.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                      <Field
                        label="Name"
                        value={machine.name}
                        onChange={(value) => setMachine({ ...machine, name: value })}
                        placeholder="Lagos water purification unit"
                      />
                      <Field
                        label="Category"
                        value={machine.category}
                        onChange={(value) => setMachine({ ...machine, category: value })}
                      />
                      <Field
                        label="Location"
                        value={machine.location}
                        onChange={(value) => setMachine({ ...machine, location: value })}
                        placeholder="Lagos, Nigeria"
                      />
                      <Field
                        label="Estimated cost (₦)"
                        value={machine.estimatedCost}
                        onChange={(value) => setMachine({ ...machine, estimatedCost: value })}
                      />
                      <Field
                        label="Required funding (₦)"
                        value={machine.requiredFunding}
                        onChange={(value) => setMachine({ ...machine, requiredFunding: value })}
                      />
                      <Field
                        label="Minimum participation (₦)"
                        value={machine.minParticipation}
                        onChange={(value) => setMachine({ ...machine, minParticipation: value })}
                      />
                      <Field
                        label="Units"
                        value={machine.participationUnits}
                        onChange={(value) => setMachine({ ...machine, participationUnits: value })}
                      />
                      <Field
                        label="Summary"
                        value={machine.summary}
                        onChange={(value) => setMachine({ ...machine, summary: value })}
                      />
                      <label className="md:col-span-2">
                        <span className="text-xs font-medium text-slate-600">Description</span>
                        <Textarea
                          value={machine.description}
                          onChange={(event) => setMachine({ ...machine, description: event.target.value })}
                          className="mt-1.5 rounded-xl border-slate-200"
                        />
                      </label>
                      <Field
                        label="Ownership structure"
                        value={machine.ownershipStructure}
                        onChange={(value) => setMachine({ ...machine, ownershipStructure: value })}
                      />
                      <Field
                        label="Operating model"
                        value={machine.operatingModel}
                        onChange={(value) => setMachine({ ...machine, operatingModel: value })}
                      />
                      <Field
                        label="Risks"
                        value={machine.risks}
                        onChange={(value) => setMachine({ ...machine, risks: value })}
                      />
                      <Field
                        label="Disclosures"
                        value={machine.disclosures}
                        onChange={(value) => setMachine({ ...machine, disclosures: value })}
                      />
                      <Button
                        onClick={submitMachine}
                        disabled={createOpportunity.isPending}
                        className="w-fit rounded-xl bg-orange-500 hover:bg-orange-600"
                      >
                        <Save className="mr-2 h-4 w-4" />
                        Create opportunity
                      </Button>
                    </CardContent>
                  </Card>
                  <div className="grid gap-4">
                    {(data?.opportunities ?? []).map((item) => (
                      <Card key={item.id}>
                        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                          <div>
                            <div className="font-semibold">{item.name}</div>
                            <div className="mt-1 text-sm text-slate-500">
                              {item.location} · {item.status.replaceAll("_", " ")}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{item.category}</Badge>
                            <Button
                              variant="outline"
                              className="rounded-xl"
                              onClick={() =>
                                updateOpportunity.mutate({
                                  id: item.id,
                                  data: {
                                    status:
                                      item.status === "open_for_applications"
                                        ? "paused"
                                        : "open_for_applications",
                                  },
                                })
                              }
                            >
                              {item.status === "open_for_applications" ? "Pause" : "Open"}
                            </Button>
                            <Button
                              onClick={() => setSelectedMachine(item.id)}
                              className="rounded-xl bg-[#071b42] text-white hover:bg-[#0b2554]"
                            >
                              Manage group
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function LessonEditorRow({
  lesson,
  updateLesson,
  deleteLesson,
}: {
  lesson: any;
  updateLesson: any;
  deleteLesson: any;
}) {
  const [title, setTitle] = useState(lesson.title || "");
  const [videoUrl, setVideoUrl] = useState(lesson.videoUrl || "");
  const [durationMinutes, setDurationMinutes] = useState(lesson.durationMinutes || 15);
  const [isSaved, setIsSaved] = useState(true);

  const handleSave = () => {
    updateLesson.mutate(
      {
        id: lesson.id,
        data: {
          title,
          videoUrl: videoUrl || null,
          durationMinutes: Number(durationMinutes),
        },
      },
      {
        onSuccess: () => {
          setIsSaved(true);
          toast.success(`Lesson "${title}" saved`);
        },
      }
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5 transition hover:bg-slate-50">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-100 text-orange-700 font-bold text-xs">
            {lesson.orderIndex || 1}
          </span>
          <span>Topic {lesson.orderIndex || 1}</span>
          {lesson.videoUrl ? (
            <Badge className="border-0 bg-red-50 text-red-700 font-medium text-xs py-0.5 px-2 inline-flex items-center gap-1">
              <Play className="h-2.5 w-2.5 fill-current" /> YouTube Video Active
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs text-slate-500 font-medium py-0.5 px-2">
              No custom video (uses course video)
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {videoUrl && (
            <a
              href={videoUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-orange-600 hover:text-orange-700 inline-flex items-center gap-1 mr-2"
              title="Test YouTube video URL"
            >
              <ExternalLink className="h-3 w-3" /> Test
            </a>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (confirm(`Delete lesson "${lesson.title}"?`)) {
                deleteLesson.mutate({ id: lesson.id });
              }
            }}
            disabled={deleteLesson.isPending}
            className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1.5fr_2fr_90px_auto] items-end">
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-0.5">Topic Title</label>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setIsSaved(false);
            }}
            placeholder="e.g. 1. Introduction to practical tools"
            className="h-8 rounded-lg bg-white text-xs border-slate-200"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-0.5">
            YouTube Video URL (plays on topic click)
          </label>
          <Input
            value={videoUrl}
            onChange={(e) => {
              setVideoUrl(e.target.value);
              setIsSaved(false);
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            className="h-8 rounded-lg bg-white text-xs border-slate-200 font-mono"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-0.5">Mins</label>
          <Input
            type="number"
            value={durationMinutes}
            onChange={(e) => {
              setDurationMinutes(Number(e.target.value));
              setIsSaved(false);
            }}
            className="h-8 rounded-lg bg-white text-xs border-slate-200"
          />
        </div>
        <div>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isSaved || updateLesson.isPending}
            className={`h-8 px-3 text-xs rounded-lg ${
              isSaved
                ? "bg-slate-100 text-slate-400 hover:bg-slate-100"
                : "bg-orange-600 hover:bg-orange-700 text-white shadow-sm"
            }`}
          >
            <Save className="h-3 w-3 mr-1" />
            {isSaved ? "Saved" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function CourseMediaRow({ item, updateCourse }: { item: any; updateCourse: any }) {
  const [videoUrl, setVideoUrl] = useState(item.videoUrl || "");
  const [thumbnailUrl, setThumbnailUrl] = useState(item.thumbnailUrl || "");
  const [showLessons, setShowLessons] = useState(false);
  const [showNewLesson, setShowNewLesson] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newDuration, setNewDuration] = useState("15");

  const utils = trpc.useUtils();

  const updateLesson = trpc.admin.updateLesson.useMutation({
    onSuccess: () => {
      utils.admin.management.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteLesson = trpc.admin.deleteLesson.useMutation({
    onSuccess: () => {
      toast.success("Lesson topic removed");
      utils.admin.management.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const createLesson = trpc.admin.createLesson.useMutation({
    onSuccess: () => {
      toast.success("Lesson topic added!");
      setNewTitle("");
      setNewVideoUrl("");
      setShowNewLesson(false);
      utils.admin.management.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("Please enter a lesson topic title");
      return;
    }
    const nextOrder = (item.lessons?.length || 0) + 1;
    createLesson.mutate({
      courseId: item.id,
      title: newTitle.trim(),
      videoUrl: newVideoUrl.trim() || null,
      durationMinutes: Number(newDuration) || 15,
      orderIndex: nextOrder,
    });
  };

  return (
    <Card className="border-slate-200/80 shadow-sm">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="font-semibold text-slate-900">{item.title}</div>
              {item.videoUrl && (
                <Badge className="border-0 bg-sky-50 text-sky-700">
                  <Video className="mr-1 h-3 w-3" /> Course Video
                </Badge>
              )}
            </div>
            <div className="mt-1 text-sm text-slate-500">
              {item.category} · {item.durationMinutes} min · {item.lessons?.length || item.lessonsCount} lesson topics
            </div>
          </div>
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() =>
              updateCourse.mutate({ id: item.id, data: { published: !item.published } })
            }
          >
            {item.published ? "Unpublish" : "Publish"}
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-700">Course YouTube Video link</span>
              {videoUrl && (
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-orange-600 hover:text-orange-700 inline-flex items-center gap-1 font-medium"
                >
                  <ExternalLink className="h-3 w-3" /> Test Video
                </a>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="rounded-xl font-mono text-xs"
              />
              <Button
                size="sm"
                onClick={() =>
                  updateCourse.mutate({
                    id: item.id,
                    data: { videoUrl: videoUrl || null, thumbnailUrl: thumbnailUrl || null },
                  })
                }
                disabled={updateCourse.isPending}
                className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs shrink-0"
              >
                <Save className="h-3.5 w-3.5 mr-1" /> Save
              </Button>
            </div>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-700 block mb-1">Thumbnail URL</span>
            <Input
              value={thumbnailUrl}
              onChange={(event) => setThumbnailUrl(event.target.value)}
              onBlur={() =>
                updateCourse.mutate({
                  id: item.id,
                  data: { videoUrl: videoUrl || null, thumbnailUrl: thumbnailUrl || null },
                })
              }
              placeholder="Optional; YouTube thumbnails are automatic"
              className="rounded-xl text-xs"
            />
          </div>
        </div>

        {/* Lesson Topics & YouTube Videos Management */}
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Individual Lesson Topics ({item.lessons?.length || 0})
              </span>
              <span className="text-xs text-slate-500">
                (Optional fine-grained links)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowLessons(!showLessons)}
                className="text-xs h-7 rounded-lg text-slate-600"
              >
                {showLessons ? "Hide Subtopics" : "Manage Subtopics"}
              </Button>
              {showLessons && (
                <Button
                  size="sm"
                  onClick={() => setShowNewLesson(true)}
                  className="text-xs h-7 rounded-lg bg-orange-500 hover:bg-orange-600 text-white"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Topic
                </Button>
              )}
            </div>
          </div>

          {showLessons && (
            <div className="space-y-2.5">
              {showNewLesson && (
                <form
                  onSubmit={handleAddLesson}
                  className="rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/40 p-3.5 space-y-2.5"
                >
                  <div className="text-xs font-semibold text-orange-950 flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5 text-orange-600" />
                    New Lesson Topic
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[1.5fr_2fr_90px_auto] items-end">
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1">
                        Topic Title *
                      </label>
                      <Input
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. 5. Advanced Automation Workflows"
                        className="h-8 rounded-lg bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1">
                        YouTube Video URL
                      </label>
                      <Input
                        value={newVideoUrl}
                        onChange={(e) => setNewVideoUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="h-8 rounded-lg bg-white text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1">
                        Duration (mins)
                      </label>
                      <Input
                        type="number"
                        value={newDuration}
                        onChange={(e) => setNewDuration(e.target.value)}
                        className="h-8 rounded-lg bg-white text-xs"
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={createLesson.isPending}
                        className="h-8 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs"
                      >
                        {createLesson.isPending ? "Adding..." : "Add"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowNewLesson(false)}
                        className="h-8 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              {item.lessons && item.lessons.length > 0 ? (
                item.lessons.map((lesson: any) => (
                  <LessonEditorRow
                    key={lesson.id}
                    lesson={lesson}
                    updateLesson={updateLesson}
                    deleteLesson={deleteLesson}
                  />
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  No lesson topics created yet. Click "+ Add Topic" to add the first lesson with a YouTube URL.
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Header({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: typeof BookOpen;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-700">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
          Admin management
        </div>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function Overview({ data, setTab }: { data: any; setTab: (tab: Tab) => void }) {
  const items = [
    {
      label: "Verified partners",
      value: "Directory",
      tab: "partners" as Tab,
    },
    {
      label: "Community news & blog",
      value: "Blogsite",
      tab: "announcements" as Tab,
    },
    {
      label: "Advert Board (21)",
      value: "21 Slots",
      tab: "adverts" as Tab,
    },
    {
      label: "Published courses",
      value: data?.courses?.filter((item: any) => item.published).length ?? "—",
      tab: "courses" as Tab,
    },
    {
      label: "Classes & events",
      value: data?.classes?.length ?? "—",
      tab: "classes" as Tab,
    },
    {
      label: "Machine opportunities",
      value: data?.opportunities?.length ?? "—",
      tab: "machines" as Tab,
    },
    {
      label: "Membership plans",
      value: data?.plans?.filter((item: any) => item.active).length ?? "—",
      tab: "payments" as Tab,
    },
    {
      label: "Community threads",
      value: data?.community?.length ?? "—",
      tab: "community" as Tab,
    },
    {
      label: "Recorded payments",
      value: data?.payments?.length ?? "—",
      tab: "payments" as Tab,
    },
  ];

  return (
    <section className="space-y-6">
      <Header
        title="One access, five operating lanes"
        description="Manage learning, classes, machine opportunity research, community, and membership payments without leaving the protected admin hub."
        icon={LayoutDashboard}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <button key={item.label} onClick={() => setTab(item.tab)} className="text-left">
            <Card className="h-full border-slate-200/80 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="p-5">
                <div className="text-sm text-slate-500">{item.label}</div>
                <div className="mt-2 text-3xl font-semibold">{item.value}</div>
                <div className="mt-3 text-xs font-medium text-orange-600">Open management →</div>
              </CardContent>
            </Card>
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Paystack connection</CardTitle>
            <CardDescription>
              Checkout is wired for hosted Paystack initialization and signed webhook verification.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Payment records remain idempotent by reference.
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Webhooks require Paystack HMAC-SHA512 signatures.
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-orange-600" /> Live checkout is enabled with the server-side Paystack secret.
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Control notes</CardTitle>
            <CardDescription>Guardrails retained from the existing product.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <div className="flex gap-2">
              <FileText className="mt-0.5 h-4 w-4 text-orange-600" />
              Machine opportunities remain expressions of interest, not investment acceptance.
            </div>
            <div className="flex gap-2">
              <CircleDollarSign className="mt-0.5 h-4 w-4 text-orange-600" />
              Live payments are recorded after verified Paystack webhooks.
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function Payments({ data, updatePlan }: { data: any; updatePlan: any }) {
  const runRenewals = trpc.admin.runRenewals.useMutation({
    onSuccess: (res: any) => {
      toast.success(
        `Renewal check completed: ${res.renewed} renewed, ${res.upcomingNotified} advance notices sent, ${res.expiredWithoutCard} expired.`
      );
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <section className="space-y-6">
      <Header
        title="Paystack payments"
        description="Manage membership plan pricing and review webhook-confirmed live payment records."
        icon={CircleDollarSign}
      />
      <Card className="border-orange-200 bg-orange-50/30 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <CardTitle className="text-base text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-orange-600" />
              Automated Recurring Billing & Invoicing Engine
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-1">
              Checks expiring memberships, charges saved cards via Paystack, advances renewal dates, and emails invoices.
            </CardDescription>
          </div>
          <Button
            onClick={() => runRenewals.mutate({})}
            disabled={runRenewals.isPending}
            className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white shadow-md shadow-orange-200 text-xs shrink-0"
          >
            {runRenewals.isPending ? "Processing Renewals..." : "Run Renewal Engine Now"}
          </Button>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Membership plans</CardTitle>
          <CardDescription>
            Edit prices or pause a plan. Amounts are Nigerian naira and stored as whole NGN.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {(data?.plans ?? []).map((plan: any) => (
            <div
              key={plan.id}
              className="grid gap-3 rounded-2xl border border-slate-200 p-4 md:grid-cols-[1.2fr_1fr_140px_140px_auto] md:items-center"
            >
              <div>
                <div className="font-semibold flex items-center gap-2">
                  <span>{plan.name}</span>
                  <MembershipTierBadge tier={plan.slug || plan.name} />
                </div>
                <div className="text-xs text-slate-500">{plan.subtitle}</div>
              </div>
              <Input
                defaultValue={plan.subtitle}
                aria-label={`${plan.name} subtitle`}
                className="rounded-xl"
                onBlur={(event) => (event.currentTarget.dataset.value = event.currentTarget.value)}
              />
              <Input
                defaultValue={plan.priceMonthly}
                aria-label={`${plan.name} monthly price`}
                type="number"
                className="rounded-xl"
                onBlur={(event) =>
                  updatePlan.mutate({
                    id: plan.id,
                    data: { priceMonthly: Number(event.currentTarget.value) },
                  })
                }
              />
              <Input
                defaultValue={plan.priceAnnual}
                aria-label={`${plan.name} annual price`}
                type="number"
                className="rounded-xl"
                onBlur={(event) =>
                  updatePlan.mutate({
                    id: plan.id,
                    data: { priceAnnual: Number(event.currentTarget.value) },
                  })
                }
              />
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => updatePlan.mutate({ id: plan.id, data: { active: !plan.active } })}
              >
                {plan.active ? "Pause plan" : "Activate"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Recent payment records</CardTitle>
          <CardDescription>
            Webhook-confirmed Paystack records appear here after successful checkout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data?.payments?.length ? (
            <div className="space-y-3">
              {data.payments.map((row: any) => (
                <div
                  key={row.payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="font-medium flex items-center gap-2">
                      <span>{row.user?.email ?? `User #${row.payment.userId}`}</span>
                      <MembershipTierBadge tier={row.plan?.slug || row.user?.membershipTier || row.plan?.name} />
                    </div>
                    <div className="text-xs text-slate-500">
                      {row.plan?.name ?? "Membership"} · {row.payment.provider}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">
                      ₦{new Intl.NumberFormat("en-NG").format(row.payment.amount)}
                    </div>
                    <Badge variant="outline" className={row.payment.status === "success" ? "border-emerald-300 text-emerald-700 bg-emerald-50" : ""}>
                      {row.payment.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              No payment records yet.
            </div>
          )}
        </CardContent>
      </Card>
      <a
        href="https://dashboard.paystack.com"
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 text-sm font-medium text-orange-600 hover:text-orange-700"
      >
        Open Paystack Dashboard <ExternalLink className="h-4 w-4" />
      </a>
    </section>
  );
}

export default AdminHub;
