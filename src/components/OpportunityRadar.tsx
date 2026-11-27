"use client";

import { useMemo, useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  DollarSign,
  ExternalLink,
  Filter,
  GraduationCap,
  Layers,
  MapPin,
  Megaphone,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Trophy,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";

export interface OpportunityItem {
  id: string | number;
  title: string;
  category: "utility_machines" | "jobs" | "grants" | "internships" | "startup" | "competitions" | "training";
  categoryLabel: string;
  organization: string;
  location: string;
  isRemote?: boolean;
  deadline: string;
  valueOrReward: string;
  summary: string;
  description: string;
  eligibility: string[];
  skills: string[];
  source: string;
  verificationStatus: "platform_verified" | "partner_verified" | "community_vetted";
  applyUrl?: string;
  featured?: boolean;
  // For utility machine co-ownership compatibility
  utilityData?: {
    estimatedCost: number;
    minParticipation: number;
    participationUnits: number;
    currentFunding: number;
    requiredFunding: number;
    ownershipStructure: string;
    operatingModel: string;
    risks: string;
    disclosures: string;
    rawRecord?: any;
  };
}

const SEEDED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "grant_rox_2026",
    title: "Rox Technologies AI & Automation Founder Grant",
    category: "grants",
    categoryLabel: "Grants & Funding",
    organization: "Rox Technologies Ecosystem Desk",
    location: "Lagos / Remote",
    isRemote: true,
    deadline: "Dec 31, 2026",
    valueOrReward: "₦2,500,000 Equity-Free + Cloud Credits",
    summary: "Non-dilutive micro-grants for early-stage African software engineers and business builders automating local commerce.",
    description: "Rox Technologies has allocated funding for active Techperty community members building real-world software, AI automation pipelines, or hardware utility workflows. Grant recipients receive direct equity-free cash support, cloud infrastructure credits, and direct mastermind access.",
    eligibility: [
      "Must be an active Techperty Standard or Pro member",
      "Have a working MVP or demonstrated prototype",
      "Commit to public monthly progress updates in the Techperty forum"
    ],
    skills: ["AI Automation", "Full-Stack Dev", "Business Systems"],
    source: "Rox Technologies Limited",
    verificationStatus: "platform_verified",
    featured: true,
    applyUrl: "https://roxtechnologies.com/grants",
  },
  {
    id: "job_lead_fullstack",
    title: "Senior Full-Stack Engineer (Next.js & Python)",
    category: "jobs",
    categoryLabel: "Jobs & Careers",
    organization: "Apex Systems Partner Lab",
    location: "Lagos (Hybrid)",
    isRemote: false,
    deadline: "Dec 20, 2026",
    valueOrReward: "₦850,000 – ₦1,200,000 / month",
    summary: "Leading Nigerian fintech partner seeking a systems architect to scale distributed payment reconciliation systems.",
    description: "Join our ecosystem partner's engineering team to architect reliable microservices, automated payment settlement workflows, and real-time ledger auditing tools.",
    eligibility: [
      "3+ years experience with Next.js, Node.js, and relational databases",
      "Demonstrated experience with payment systems or event-driven architectures",
      "Passionate about developer productivity and system reliability"
    ],
    skills: ["Next.js", "TypeScript", "PostgreSQL", "System Architecture"],
    source: "Apex Systems Partner Lab",
    verificationStatus: "partner_verified",
    featured: true,
    applyUrl: "https://example.com/apply/apex-eng",
  },
  {
    id: "startup_cloud_credits",
    title: "Cloud Infrastructure Accelerator Perks ($10,000)",
    category: "startup",
    categoryLabel: "Startup & Business",
    organization: "Global Cloud Ecosystem Partner",
    location: "Worldwide (Digital)",
    isRemote: true,
    deadline: "Rolling Admissions",
    valueOrReward: "$10,000 in Compute & Database Credits",
    summary: "Production compute credits, GPU cluster access, and architecture office hours for Techperty founders.",
    description: "Direct partner tier perk providing scaling startup teams with server infrastructure, container registries, managed databases, and enterprise CDN bandwidth.",
    eligibility: [
      "Active Techperty Community Member",
      "Software business or digital product with active users",
      "Under $500k in prior external venture funding"
    ],
    skills: ["Cloud Architecture", "DevOps", "Database Optimization"],
    source: "Cloud Ecosystem Partner",
    verificationStatus: "partner_verified",
    featured: false,
    applyUrl: "https://example.com/perks/cloud-startup",
  },
  {
    id: "comp_ai_challenge",
    title: "Nigeria Digital Economy AI Innovation Challenge",
    category: "competitions",
    categoryLabel: "Training & Competitions",
    organization: "National Tech Initiative",
    location: "Abuja / Virtual",
    isRemote: true,
    deadline: "Jan 15, 2027",
    valueOrReward: "₦5,000,000 Grand Prize + Incubation",
    summary: "National hackathon seeking automated diagnostic and logistics solutions for regional manufacturing clusters.",
    description: "Multi-week structured hackathon and innovation sprint. Teams collaborate to build practical models addressing supply chain bottlenecks, predictive maintenance, and SME financial bookkeeping.",
    eligibility: [
      "Open to teams of 2 to 4 members",
      "Submissions must include runnable code repository and video demo",
      "At least one team member must be an active community builder"
    ],
    skills: ["Machine Learning", "FastAPI", "UI/UX Design"],
    source: "National Tech Initiative",
    verificationStatus: "partner_verified",
    featured: false,
    applyUrl: "https://example.com/competitions/ai-2027",
  },
  {
    id: "intern_data_analyst",
    title: "Junior Data & Operations Analyst Apprenticeship",
    category: "internships",
    categoryLabel: "Internships & Apprenticeships",
    organization: "DataPulse Advisory",
    location: "Lagos / Remote",
    isRemote: true,
    deadline: "Dec 28, 2026",
    valueOrReward: "₦200,000 / month + Mentorship",
    summary: "6-month paid accelerated technical apprenticeship with direct placement pipeline into full-time analytics roles.",
    description: "Designed for ambitious self-taught developers, university students, or recent graduates who want hands-on experience structuring business datasets, SQL reporting, and dashboard design.",
    eligibility: [
      "Foundational proficiency with SQL and Excel or Python",
      "Strong analytical and critical thinking aptitude",
      "Must have completed at least 2 courses in the Techperty Learning Academy"
    ],
    skills: ["SQL", "Data Analytics", "Python", "Dashboarding"],
    source: "DataPulse Advisory",
    verificationStatus: "partner_verified",
    featured: false,
    applyUrl: "https://example.com/internships/datapulse",
  },
];

interface OpportunityRadarProps {
  opportunities?: any[];
  demoMode?: boolean;
  invalidate?: any;
}

export function OpportunityRadar({
  opportunities = [],
  demoMode = false,
  invalidate,
}: OpportunityRadarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "saved">("all");
  const [selectedOpp, setSelectedOpp] = useState<OpportunityItem | null>(null);

  // Utility Machine Pledge State
  const [pledgedAmount, setPledgedAmount] = useState("");
  const [participationUnits, setParticipationUnits] = useState("1");
  const [pledgeMessage, setPledgeMessage] = useState("");

  // Load saved opportunities from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("techperty_saved_opportunities");
      if (saved) setSavedIds(JSON.parse(saved));
    } catch (e) {}
  }, []);

  // Prevent background scroll and mobile page overlap when modal is open
  useEffect(() => {
    if (selectedOpp) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedOpp]);

  const toggleSave = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSavedIds((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem("techperty_saved_opportunities", JSON.stringify(updated));
      } catch (err) {}
      if (!prev.includes(id)) {
        toast.success("Opportunity saved to your radar bookmarks!");
      } else {
        toast.info("Removed from saved opportunities.");
      }
      return updated;
    });
  };

  // Convert raw DB utility machines into unified OpportunityItem array
  const allOpportunities = useMemo(() => {
    const utilityOpps: OpportunityItem[] = (opportunities || []).map((raw: any) => {
      const opp = raw.opportunity || raw;
      const application = raw.application;
      const pledge = raw.pledge;

      return {
        id: `util_${opp.id}`,
        title: opp.name,
        category: "utility_machines",
        categoryLabel: "Utility Machines",
        organization: "Rox Technologies Industrial Hub",
        location: opp.location || "Lagos, Nigeria",
        isRemote: false,
        deadline: "Active Campaign",
        valueOrReward: `Est. ₦${new Intl.NumberFormat("en-NG").format(opp.estimatedCost || 0)} Total`,
        summary: opp.summary || "Structured utility machinery co-ownership and light industrial equipment opportunity.",
        description: opp.description || opp.summary,
        eligibility: [
          "Standard or Pro tier verified membership",
          "Completion of community diagnostic baseline",
          `Minimum participation unit: ₦${new Intl.NumberFormat("en-NG").format(opp.minParticipation || 0)}`
        ],
        skills: ["Manufacturing", "Hardware Logistics", "Asset Co-Ownership"],
        source: "Rox Technologies Manufacturing Initiative",
        verificationStatus: "platform_verified",
        featured: true,
        utilityData: {
          estimatedCost: opp.estimatedCost || 0,
          minParticipation: opp.minParticipation || 0,
          participationUnits: opp.participationUnits || 1,
          currentFunding: opp.currentFunding || 0,
          requiredFunding: opp.requiredFunding || opp.estimatedCost || 1,
          ownershipStructure: opp.ownershipStructure || "Co-ownership agreement administered by Rox Technologies",
          operatingModel: opp.operatingModel || "Centralized maintenance and operator dispatch",
          risks: opp.risks || "Operational wear, power grid dependencies, client invoice terms",
          disclosures: opp.disclosures || "Expressions of interest do not constitute equity securities or deposit banking.",
          rawRecord: raw,
        },
      };
    });

    return [...utilityOpps, ...SEEDED_OPPORTUNITIES];
  }, [opportunities]);

  // Filtered opportunities
  const filtered = useMemo(() => {
    return allOpportunities.filter((item) => {
      // Tab filter
      if (activeTab === "saved" && !savedIds.includes(String(item.id))) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesOrg = item.organization.toLowerCase().includes(query);
        const matchesSummary = item.summary.toLowerCase().includes(query);
        const matchesSkills = item.skills.some((s) => s.toLowerCase().includes(query));
        if (!matchesTitle && !matchesOrg && !matchesSummary && !matchesSkills) return false;
      }

      // Category filter
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }

      // Location filter
      if (selectedLocation !== "all") {
        if (selectedLocation === "remote" && !item.isRemote) return false;
        if (selectedLocation === "lagos" && !item.location.toLowerCase().includes("lagos")) return false;
        if (selectedLocation === "abuja" && !item.location.toLowerCase().includes("abuja")) return false;
      }

      return true;
    });
  }, [allOpportunities, activeTab, savedIds, searchQuery, selectedCategory, selectedLocation]);

  // Recommended opportunities (featured or high match)
  const recommended = useMemo(() => {
    return allOpportunities.filter((item) => item.featured).slice(0, 3);
  }, [allOpportunities]);

  // Pledge mutations
  const pledgeMutation = trpc.member.pledgeOpportunity.useMutation({
    onSuccess: (rows: any) => {
      const created = rows?.[0];
      if (created && Number(created.pledgedAmount || 0) > 0) {
        payMutation.mutate({
          pledgeId: created.id,
          callbackUrl: `${window.location.origin}/workspace`,
        });
      } else {
        toast.success("Your expression of interest was recorded for review by the community desk.");
        setSelectedOpp(null);
        if (invalidate?.member?.home) invalidate.member.home.invalidate();
      }
    },
    onError: (error) => toast.error(`Pledge error: ${error.message}`),
  });

  const payMutation = trpc.member.initializeMachinePledge.useMutation({
    onSuccess: (data) => window.location.assign(data.authorization_url),
    onError: (error) => toast.error(error.message),
  });

  const handleOpenOpp = (opp: OpportunityItem) => {
    setSelectedOpp(opp);
    if (opp.utilityData) {
      const existing = opp.utilityData.rawRecord?.pledge;
      setPledgedAmount(existing?.pledgedAmount ? String(existing.pledgedAmount) : String(opp.utilityData.minParticipation));
      setParticipationUnits(existing?.participationUnits ? String(existing.participationUnits) : "1");
      setPledgeMessage(opp.utilityData.rawRecord?.application?.message || "");
    }
  };

  const handlePledgeSubmit = () => {
    if (!selectedOpp || !selectedOpp.utilityData) return;
    const rawOpp = selectedOpp.utilityData.rawRecord?.opportunity || selectedOpp.utilityData.rawRecord;
    pledgeMutation.mutate({
      opportunityId: rawOpp.id,
      pledgedAmount: Number(pledgedAmount),
      participationUnits: Number(participationUnits),
      message: pledgeMessage,
    });
  };

  const categoryChips = [
    { id: "all", label: "All Opportunities" },
    { id: "utility_machines", label: "Utility Machines", icon: Wrench },
    { id: "grants", label: "Grants & Funding", icon: DollarSign },
    { id: "jobs", label: "Jobs & Careers", icon: Briefcase },
    { id: "internships", label: "Internships", icon: GraduationCap },
    { id: "startup", label: "Startup Perks", icon: Building2 },
    { id: "competitions", label: "Competitions", icon: Trophy },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-cyan-400/10 via-purple-500/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900">
              <Compass className="h-3.5 w-3.5 text-purple-600" />
              <span>Techperty Opportunity Radar</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Personalised Opportunity Discovery Engine
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Direct access to verified founder grants, tech roles, apprenticeships, startup compute credits, and manufacturing utility machine co-ownership.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={activeTab === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("all")}
              className={`rounded-xl text-xs font-semibold ${
                activeTab === "all"
                  ? "bg-purple-700 hover:bg-purple-800 text-white"
                  : "border-purple-200 text-slate-700 hover:bg-purple-50"
              }`}
            >
              All ({allOpportunities.length})
            </Button>
            <Button
              variant={activeTab === "saved" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("saved")}
              className={`rounded-xl text-xs font-semibold ${
                activeTab === "saved"
                  ? "bg-purple-700 hover:bg-purple-800 text-white"
                  : "border-purple-200 text-slate-700 hover:bg-purple-50"
              }`}
            >
              <Bookmark className="mr-1.5 h-3.5 w-3.5" />
              Saved ({savedIds.length})
            </Button>
          </div>
        </div>
      </div>

      {/* Recommended For You Ribbon */}
      {activeTab === "all" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              Recommended for You · High Match Opportunities
            </h2>
            <span className="text-xs text-purple-700 font-medium">Curated for active builders</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {recommended.map((opp) => (
              <div
                key={opp.id}
                onClick={() => handleOpenOpp(opp)}
                className="group relative flex flex-col justify-between rounded-2xl border border-purple-200/90 bg-gradient-to-br from-white via-purple-50/20 to-purple-50/50 p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md hover:border-purple-300 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="border-purple-200 bg-white text-purple-800 text-[11px] font-semibold">
                      {opp.categoryLabel}
                    </Badge>
                    <button
                      type="button"
                      onClick={(e) => toggleSave(String(opp.id), e)}
                      className="text-slate-400 hover:text-purple-600 transition"
                    >
                      {savedIds.includes(String(opp.id)) ? (
                        <BookmarkCheck className="h-4 w-4 text-purple-600 fill-current" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-950 group-hover:text-purple-800 transition-colors line-clamp-2">
                    {opp.title}
                  </h3>
                  <div className="mt-1 text-xs text-slate-500 font-medium flex items-center gap-1.5">
                    <Building2 className="h-3 w-3" /> {opp.organization}
                  </div>

                  <div className="mt-3 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-lg px-2.5 py-1 w-fit">
                    {opp.valueOrReward}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-purple-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-purple-600" /> {opp.location}
                  </span>
                  <span className="font-semibold text-purple-700 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                    View <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roles, grants, scholarships, co-ownership, skills (e.g., Python, AI, Next.js)..."
              className="pl-10 rounded-xl border-purple-100 focus:border-purple-300"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="h-10 rounded-xl border border-purple-100 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-purple-400"
            >
              <option value="all">All Locations</option>
              <option value="remote">Remote / Digital</option>
              <option value="lagos">Lagos, Nigeria</option>
              <option value="abuja">Abuja, Nigeria</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categoryChips.map((chip) => {
            const Icon = chip.icon;
            const isSelected = selectedCategory === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelectedCategory(chip.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-purple-700 text-white shadow-xs"
                    : "border border-purple-100/90 bg-purple-50/40 text-slate-600 hover:bg-purple-100/60 hover:text-purple-900"
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Opportunities Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Showing <strong>{filtered.length}</strong> opportunities</span>
          {activeTab === "saved" && <span>Saved items collection</span>}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-purple-200 bg-white p-12 text-center space-y-3">
            <Compass className="mx-auto h-12 w-12 text-purple-300 animate-pulse" />
            <h3 className="text-base font-bold text-slate-900">No opportunities found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              We couldn't find matches for this filter. Try clearing your search query or switching categories.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedLocation("all");
              }}
              className="rounded-xl border-purple-200"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((opp) => {
              const isSaved = savedIds.includes(String(opp.id));
              const isUtility = opp.category === "utility_machines";
              const pct = isUtility && opp.utilityData
                ? Math.min(100, Math.round((opp.utilityData.currentFunding / opp.utilityData.requiredFunding) * 100))
                : 0;

              return (
                <Card
                  key={opp.id}
                  onClick={() => handleOpenOpp(opp)}
                  className="group relative border-slate-200/80 bg-white shadow-xs transition-all hover:border-purple-300 hover:shadow-md cursor-pointer flex flex-col justify-between"
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-800 text-[11px] font-semibold">
                            {opp.categoryLabel}
                          </Badge>

                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/70 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            <ShieldCheck className="h-3 w-3 text-emerald-600" />
                            {opp.verificationStatus === "platform_verified"
                              ? "Platform Verified"
                              : "Partner Verified"}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-lg font-bold text-slate-950 group-hover:text-purple-800 transition-colors">
                          {opp.title}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" /> {opp.organization}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-purple-600" /> {opp.location}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleSave(String(opp.id), e)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-purple-50 hover:text-purple-700 transition"
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-5 w-5 text-purple-600 fill-current" />
                        ) : (
                          <Bookmark className="h-5 w-5" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                      {opp.summary}
                    </p>

                    {/* Reward / Funding Box */}
                    <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] uppercase text-purple-700/80 font-bold block">
                          {isUtility ? "Campaign Target" : "Value / Compensation"}
                        </span>
                        <span className="font-extrabold text-slate-950 text-sm">
                          {opp.valueOrReward}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase text-slate-400 block">Deadline</span>
                        <span className="font-medium text-slate-700">{opp.deadline}</span>
                      </div>
                    </div>

                    {/* Utility Machine Progress bar if applicable */}
                    {isUtility && opp.utilityData && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                          <span>Participation Units Funded</span>
                          <span>{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5 bg-slate-100" />
                      </div>
                    )}

                    {/* Skill Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {opp.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs">
                      <span className="text-[11px] text-slate-400">
                        Source: {opp.source}
                      </span>
                      <span className="font-bold text-purple-700 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                        {isUtility ? "Review Details & Pledge" : "View Application Details"}
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Opportunity Detail & Pledge Modal */}
      {selectedOpp && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedOpp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col max-h-[88vh] sm:max-h-[90vh] w-full max-w-2xl rounded-t-[28px] sm:rounded-3xl border border-purple-200 bg-white shadow-2xl overflow-hidden"
          >
            {/* Mobile Drag Indicator */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-white">
              <div className="h-1.5 w-12 rounded-full bg-slate-200" />
            </div>

            {/* Sticky Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-purple-100 bg-white/95 px-5 py-4 sm:px-6 backdrop-blur-md shrink-0">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-800 text-[11px] font-semibold">
                    {selectedOpp.categoryLabel}
                  </Badge>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    {selectedOpp.verificationStatus === "platform_verified" ? "Platform Verified" : "Partner Verified"}
                  </span>
                </div>
                <h2 className="mt-1.5 text-lg sm:text-2xl font-bold text-slate-950 leading-snug break-words">
                  {selectedOpp.title}
                </h2>
                <div className="mt-1 text-xs text-slate-500 font-medium flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-700">{selectedOpp.organization}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-purple-600 shrink-0" /> {selectedOpp.location}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                aria-label="Close opportunity modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div className="overflow-y-auto px-5 py-5 sm:px-6 space-y-5 flex-1">
              {/* Description & Overview */}
              <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-950 text-xs uppercase tracking-wider mb-1.5">
                    Opportunity Summary
                  </h4>
                  <p>{selectedOpp.description}</p>
                </div>

                {/* Compensation / Value Box */}
                <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-purple-800 block">
                      {selectedOpp.category === "utility_machines" ? "Estimated Asset Value" : "Value / Payout"}
                    </span>
                    <span className="text-lg font-extrabold text-slate-950">
                      {selectedOpp.valueOrReward}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] uppercase text-slate-500 block">Deadline</span>
                    <span className="font-semibold text-slate-900">{selectedOpp.deadline}</span>
                  </div>
                </div>

                {/* Eligibility Criteria */}
                <div>
                  <h4 className="font-bold text-slate-950 text-xs uppercase tracking-wider mb-2">
                    Eligibility & Verification Requirements
                  </h4>
                  <ul className="space-y-2">
                    {selectedOpp.eligibility.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Utility Machines Specific Interactive Pledge Form */}
                {selectedOpp.category === "utility_machines" && selectedOpp.utilityData && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 space-y-4">
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                        <Wrench className="h-4 w-4 text-amber-600" />
                        Co-Ownership Research & Expression of Interest
                      </h4>
                      <p className="text-[11px] text-amber-800 leading-relaxed">
                        {selectedOpp.utilityData.disclosures}
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Pledge Amount (₦)
                        </label>
                        <Input
                          type="number"
                          min={selectedOpp.utilityData.minParticipation}
                          value={pledgedAmount}
                          onChange={(e) => setPledgedAmount(e.target.value)}
                          placeholder={String(selectedOpp.utilityData.minParticipation)}
                          className="rounded-xl border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Participation Units
                        </label>
                        <Input
                          type="number"
                          min="1"
                          value={participationUnits}
                          onChange={(e) => setParticipationUnits(e.target.value)}
                          className="rounded-xl border-slate-300 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                        Message or Inquiry for Hub Desk (optional)
                      </label>
                      <Textarea
                        value={pledgeMessage}
                        onChange={(e) => setPledgeMessage(e.target.value)}
                        placeholder="What would you like to understand about this machinery opportunity?"
                        className="rounded-xl border-slate-300 bg-white min-h-[70px]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="sticky bottom-0 z-10 border-t border-purple-100 bg-white/95 px-5 py-3 sm:px-6 backdrop-blur-md flex flex-col sm:flex-row gap-2.5 shrink-0">
              {selectedOpp.category === "utility_machines" ? (
                <Button
                  disabled={demoMode || pledgeMutation.isPending || payMutation.isPending}
                  onClick={handlePledgeSubmit}
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold"
                >
                  {demoMode
                    ? "Sign in to express interest"
                    : pledgeMutation.isPending || payMutation.isPending
                    ? "Processing with Paystack..."
                    : Number(pledgedAmount) > 0
                    ? "Confirm Pledge & Pay with Paystack"
                    : "Save Expression of Interest"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    if (selectedOpp.applyUrl) {
                      window.open(selectedOpp.applyUrl, "_blank");
                    } else {
                      toast.success("Application instructions sent to your email!");
                    }
                  }}
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold"
                >
                  Apply on Official Portal <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              )}

              <Button
                variant="outline"
                onClick={() => toggleSave(String(selectedOpp.id))}
                className="rounded-xl border-purple-200"
              >
                {savedIds.includes(String(selectedOpp.id)) ? "Remove Bookmark" : "Save Opportunity"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
