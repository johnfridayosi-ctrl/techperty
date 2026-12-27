"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  Bell,
  BellRing,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Cpu,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Filter,
  Globe,
  GraduationCap,
  Handshake,
  Laptop,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Paperclip,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Trophy,
  Upload,
  User,
  Wrench,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import {
  OPPORTUNITY_CATEGORIES,
  APPLICATION_TRACKING_STAGES,
  SEEDED_OPPORTUNITIES,
  type OpportunityItem,
  type OpportunityCategoryId,
  type ApplicationTrackingStatus,
  type OpportunityTrackerRecord,
  type ApplicationDocument,
} from "@/lib/opportunity-constants";
import AdminOpportunityManagement from "@/components/AdminOpportunityManagement";
import { CommunityPoolPanel } from "@/components/CommunityPoolPanel";
import { ToolsUpdatePage } from "@/components/AdvertBoard";

interface OpportunityRadarProps {
  opportunities?: any[];
  user?: any;
  demoMode?: boolean;
  invalidate?: any;
}

export function OpportunityRadar({
  opportunities = [],
  user,
  demoMode = false,
  invalidate,
}: OpportunityRadarProps) {
  // Navigation & View Tabs
  const [activeTab, setActiveTab] = useState<"all" | "pool" | "saved" | "tracker" | "tools">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("pool") === "1" || params.get("reference")?.startsWith("rox_pool_")) {
        return "pool";
      }
      if (params.get("tools") === "1") {
        return "tools";
      }
    }
    return "all";
  });

  // Community Pool Live Open/Frozen Status (frozen by default until opened by Admin)
  const [isPoolOpen, setIsPoolOpen] = useState(false);

  // Search & Filtering States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [selectedDeadline, setSelectedDeadline] = useState<string>("all");

  // Opportunity Detail & Share Modals
  const [selectedOpp, setSelectedOpp] = useState<OpportunityItem | null>(null);
  const [shareOpp, setShareOpp] = useState<OpportunityItem | null>(null);

  // Application Tracking & Document Upload States
  const [trackers, setTrackers] = useState<Record<string, OpportunityTrackerRecord>>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loadingTrackers, setLoadingTrackers] = useState(false);
  const [updatingTracker, setUpdatingTracker] = useState(false);

  // Internal Application Modal / Drawer States
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<ApplicationDocument[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Self-Reported Outcome Edit Modal State
  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);
  const [trackingNotes, setTrackingNotes] = useState("");
  const [selectedOutcomeStatus, setSelectedOutcomeStatus] = useState<ApplicationTrackingStatus>("under_review");
  const [selfReportedOutcomeText, setSelfReportedOutcomeText] = useState("Under Review");
  const [reminderDateInput, setReminderDateInput] = useState("");

  // Utility Machine Co-ownership States (Backwards compatibility)
  const [pledgedAmount, setPledgedAmount] = useState("");
  const [participationUnits, setParticipationUnits] = useState("1");
  const [pledgeMessage, setPledgeMessage] = useState("");

  // Opportunity Manager Desk & Dynamic DB Opportunities
  const isManager = Boolean(
    user?.role === "admin" ||
    user?.role === "super_admin" ||
    user?.role === "opportunity_manager" ||
    user?.isOpportunityManager
  );
  const [showManagerConsole, setShowManagerConsole] = useState(false);
  const [dbOpportunities, setDbOpportunities] = useState<OpportunityItem[]>([]);

  // Load Opportunities from MySQL Database
  const loadDbOpportunities = async () => {
    try {
      const res = await fetch("/api/opportunities?action=public_list");
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.opportunities) && data.opportunities.length > 0) {
          setDbOpportunities(data.opportunities);
        }
      }
    } catch (e) {
      console.warn("Failed to fetch opportunities from API:", e);
    }
  };

  // Load User Trackers & Saved Items from API and LocalStorage
  const loadTrackingData = async () => {
    try {
      setLoadingTrackers(true);
      const res = await fetch("/api/opportunities");
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.trackers)) {
          const map: Record<string, OpportunityTrackerRecord> = {};
          const saved: string[] = [];
          data.trackers.forEach((t: OpportunityTrackerRecord) => {
            map[t.opportunityId] = t;
            if (t.status === "saved" || t.status !== "discovered") {
              saved.push(t.opportunityId);
            }
          });
          setTrackers(map);
          setSavedIds((prev) => Array.from(new Set([...prev, ...saved])));
        }
      }
    } catch (e) {
      console.warn("Failed to fetch trackers from API:", e);
    } finally {
      setLoadingTrackers(false);
    }
  };

  useEffect(() => {
    // 1. Initial local storage load
    try {
      const saved = localStorage.getItem("techperty_saved_opportunities");
      if (saved) setSavedIds(JSON.parse(saved));
    } catch (e) { }

    // 2. Fetch authenticated trackers & published database opportunities
    loadTrackingData();
    loadDbOpportunities();

    const loadPoolStatus = async () => {
      try {
        const res = await fetch("/api/community-pool");
        const data = await res.json().catch(() => null);
        if (res.ok && data?.success) {
          setIsPoolOpen(Boolean(data.isPoolOpen));
        }
      } catch {}
    };
    loadPoolStatus();

    const onPoolUpdated = () => loadPoolStatus();
    window.addEventListener("community-pool-updated", onPoolUpdated);
    return () => window.removeEventListener("community-pool-updated", onPoolUpdated);
  }, []);

  // Prevent background scroll when any modal is open
  useEffect(() => {
    if (selectedOpp || shareOpp || applyModalOpen || outcomeModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedOpp, shareOpp, applyModalOpen, outcomeModalOpen]);

  // Merge Database Utility Opportunities with 14 Seeded Category Opportunities
  const allOpportunities = useMemo(() => {
    const utilityOpps: OpportunityItem[] = (opportunities || []).map((raw: any) => {
      const opp = raw.opportunity || raw;
      return {
        id: `util_${opp.id}`,
        title: opp.name,
        category: "equipment_opportunities",
        categoryLabel: "Equipment opportunities",
        organization: "Rox Technologies Industrial Hub",
        location: opp.location || "Lagos, Nigeria",
        isRemote: false,
        deadline: "Active Campaign",
        closingDate: "2027-12-31",
        publicationDate: "Nov 01, 2026",
        financialValue: `Est. ₦${new Intl.NumberFormat("en-NG").format(opp.estimatedCost || 0)} Total Asset Pool`,
        applicationFee: "Free / None",
        summary: opp.summary || "Structured utility machinery co-ownership and light industrial equipment opportunity.",
        description: opp.description || opp.summary,
        eligibility: [
          "Standard or Pro tier verified membership",
          "Completion of community diagnostic baseline",
          `Minimum participation unit: ₦${new Intl.NumberFormat("en-NG").format(opp.minParticipation || 0)}`,
        ],
        requiredQualifications: [
          "Interest in local equipment co-ownership and automated operations",
          "Commitment to participating in quarterly asset reviews",
        ],
        requiredDocuments: [
          "Valid Government ID (NIN, Driver's License or International Passport)",
          "Executed Machine Co-Ownership Expression of Interest Form",
        ],
        applicationInstructions: "Submit your expression of interest through the Opportunity Radar and pledge your participation units to secure unit allocation.",
        officialUrl: "https://techperty.roxtech.org/workspace?tab=opportunities",
        contactDetails: "industrial@roxtech.org · +234 913 464 7314",
        skills: ["Manufacturing", "Hardware Logistics", "Asset Co-Ownership"],
        source: "Rox Technologies Manufacturing Initiative",
        verificationStatus: "platform_verified",
        applyType: "both",
        featured: true,
        utilityData: {
          estimatedCost: opp.estimatedCost || 0,
          minParticipation: opp.minParticipation || 0,
          participationUnits: opp.participationUnits || 1,
          currentFunding: opp.currentFunding || 0,
          requiredFunding: opp.requiredFunding || opp.estimatedCost || 1,
          ownershipStructure: opp.ownershipStructure || "Co-ownership trust administered by Rox Technologies Limited",
          operatingModel: opp.operatingModel || "Centralized maintenance and operator dispatch",
          risks: opp.risks || "Operational wear, power grid dependencies, client invoice terms",
          disclosures: opp.disclosures || "Expressions of interest do not constitute equity securities or deposit banking.",
          rawRecord: raw,
        },
      };
    });

    const activeList = dbOpportunities.length > 0 ? dbOpportunities : SEEDED_OPPORTUNITIES;
    return [...utilityOpps, ...activeList];
  }, [opportunities, dbOpportunities]);

  // Bookmark / Save Toggle Handler
  const toggleSave = async (oppId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const idStr = String(oppId);
    const isCurrentlySaved = savedIds.includes(idStr);
    const updated = isCurrentlySaved ? savedIds.filter((id) => id !== idStr) : [...savedIds, idStr];

    setSavedIds(updated);
    try {
      localStorage.setItem("techperty_saved_opportunities", JSON.stringify(updated));
    } catch (err) { }

    if (!isCurrentlySaved) {
      toast.success("Opportunity saved to your radar bookmarks!");
    } else {
      toast.info("Removed from saved opportunities.");
    }

    // Persist to API
    try {
      await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_bookmark",
          opportunityId: idStr,
        }),
      });
      loadTrackingData();
    } catch (err) { }
  };

  // Filtered Opportunities List
  const filtered = useMemo(() => {
    const now = new Date();
    return allOpportunities.filter((item) => {
      const oppId = String(item.id);
      const tracker = trackers[oppId];

      // Tab Filtering
      if (activeTab === "saved" && !savedIds.includes(oppId)) {
        return false;
      }
      if (activeTab === "tracker" && (!tracker || tracker.status === "discovered")) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesOrg = item.organization.toLowerCase().includes(query);
        const matchesDesc = item.description.toLowerCase().includes(query);
        const matchesLocation = item.location.toLowerCase().includes(query);
        const matchesSkills = item.skills.some((s) => s.toLowerCase().includes(query));
        const matchesQualifications = item.requiredQualifications.some((q) => q.toLowerCase().includes(query));
        if (!matchesTitle && !matchesOrg && !matchesDesc && !matchesLocation && !matchesSkills && !matchesQualifications) {
          return false;
        }
      }

      // Category Filter
      if (selectedCategory !== "all") {
        if (item.category !== selectedCategory) return false;
      }

      // Location Filter
      if (selectedLocation !== "all") {
        const loc = item.location.toLowerCase();
        if (selectedLocation === "remote" && !item.isRemote) return false;
        if (selectedLocation === "lagos" && !loc.includes("lagos")) return false;
        if (selectedLocation === "abuja" && !loc.includes("abuja")) return false;
        if (selectedLocation === "international" && (!loc.includes("uk") && !loc.includes("global") && !loc.includes("worldwide") && !loc.includes("rwanda"))) return false;
      }

      // Deadline Filter
      if (selectedDeadline !== "all") {
        if (item.closingDate) {
          const closing = new Date(item.closingDate);
          const diffDays = Math.ceil((closing.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (selectedDeadline === "urgent" && (diffDays < 0 || diffDays > 7)) return false;
          if (selectedDeadline === "this_month" && (diffDays < 0 || diffDays > 30)) return false;
        }
      }

      return true;
    });
  }, [allOpportunities, activeTab, savedIds, trackers, searchQuery, selectedCategory, selectedLocation, selectedDeadline]);

  // Stage Advancement Handler
  const handleUpdateStage = async (oppId: string, newStage: ApplicationTrackingStatus, outcomeText?: string) => {
    setUpdatingTracker(true);
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_status",
          opportunityId: oppId,
          status: newStage,
          selfReportedOutcome: outcomeText || (newStage === "successful" ? "Offer Extended" : newStage === "unsuccessful" ? "Not Selected" : "In Review"),
        }),
      });

      if (res.ok) {
        toast.success(`Application stage updated to ${newStage.replace(/_/g, " ").toUpperCase()}`);
        await loadTrackingData();
      } else {
        toast.error("Failed to update status. Please try again.");
      }
    } catch (err: any) {
      toast.error(err.message || "Error updating application stage.");
    } finally {
      setUpdatingTracker(false);
    }
  };

  // Secure Document Upload Simulation / Handler
  const handleDocumentSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedOpp) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit. Please upload a smaller PDF or document.");
      return;
    }

    setUploadingDoc(true);
    try {
      const docItem: ApplicationDocument = {
        id: `doc_${Date.now()}`,
        name: file.name,
        fileUrl: URL.createObjectURL(file),
        fileType: file.type || "application/pdf",
        fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        uploadedAt: new Date().toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" }),
      };

      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload_document",
          opportunityId: String(selectedOpp.id),
          document: docItem,
        }),
      });

      if (res.ok) {
        toast.success(`${file.name} uploaded securely.`);
        await loadTrackingData();
        setUploadedFiles((prev) => [...prev, docItem]);
      } else {
        toast.error("Failed to record document upload.");
      }
    } catch (err: any) {
      toast.error("Document upload failed.");
    } finally {
      setUploadingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Document Removal Handler
  const handleRemoveDocument = async (oppId: string, docId: string) => {
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "remove_document",
          opportunityId: oppId,
          documentId: docId,
        }),
      });
      if (res.ok) {
        toast.info("Document removed.");
        await loadTrackingData();
        setUploadedFiles((prev) => prev.filter((d) => d.id !== docId));
      }
    } catch (err) { }
  };

  // Deadline Reminder Handler
  const handleSetReminder = async (opp: OpportunityItem) => {
    const reminderDate = opp.closingDate ? new Date(opp.closingDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    reminderDate.setDate(reminderDate.getDate() - 2); // 2 days before closing

    try {
      await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_status",
          opportunityId: String(opp.id),
          status: trackers[String(opp.id)]?.status || "saved",
          reminderDate: reminderDate.toISOString(),
        }),
      });
      toast.success(`Deadline reminder scheduled for ${reminderDate.toLocaleDateString("en-NG", { month: "short", day: "numeric" })}!`);
      await loadTrackingData();
    } catch (err) {
      toast.error("Could not schedule reminder.");
    }
  };

  // Share Link Handler
  const handleCopyShareLink = (opp: OpportunityItem) => {
    const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/workspace?tab=opportunities&id=${opp.id}` : "";
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      toast.success("Opportunity link copied to clipboard!");
    }
  };

  const handleShareWhatsApp = (opp: OpportunityItem) => {
    const text = encodeURIComponent(`Check out this verified opportunity on Rox Tech Opportunity Radar: *${opp.title}* (${opp.financialValue}) - Apply by ${opp.deadline}: ${window.location.origin}/workspace?tab=opportunities&id=${opp.id}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handleShareTwitter = (opp: OpportunityItem) => {
    const text = encodeURIComponent(`Exciting verified opportunity on @RoxTechHQ Opportunity Radar: ${opp.title} (${opp.organization}) - ${opp.financialValue}`);
    const url = encodeURIComponent(`${window.location.origin}/workspace?tab=opportunities&id=${opp.id}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank");
  };

  const currentTracker = selectedOpp ? trackers[String(selectedOpp.id)] : null;

  return (
    <div className="space-y-8 pb-12">
      {/* Official Rox Tech Brand Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/90 bg-gradient-to-br from-[#1a0c33] via-[#241147] to-[#120726] p-6 sm:p-9 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute right-1/3 -bottom-24 h-64 w-64 rounded-full bg-purple-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold backdrop-blur-md">
              {/* Official Rox Tech 3x3 Hexagon Matrix Logo Container */}
              <div className="flex h-5 w-5 items-center justify-center rounded-md bg-white p-0.5 shadow-xs">
                <Image src="/rox-tech-logo.png" alt="Rox Tech" width={16} height={16} className="object-contain" />
              </div>
              <span className="font-extrabold tracking-wide text-cyan-300">ROX TECH</span>
              <span className="text-white/40">|</span>
              <span className="text-purple-200">Opportunity Radar Engine</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
              Personalised Opportunity & Capital Discovery
            </h1>

            <p className="max-w-2xl text-xs sm:text-sm text-purple-200/90 leading-relaxed">
              Curated intelligence on high-value founder grants, tech jobs, contracts, tenders, scholarships, and equipment co-ownership across Africa and global hubs.
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 bg-white/10 p-1.5 rounded-2xl border border-white/15 backdrop-blur-md shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === "all" ? "bg-white text-purple-950 shadow-md" : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore All ({allOpportunities.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("pool")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === "pool"
                ? "bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-md"
                : "bg-amber-400/20 text-amber-200 border border-amber-300/30 hover:bg-amber-400/30 hover:text-white"
                }`}
            >
              {isPoolOpen ? <DollarSign className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span>Community Pool (12% / 15%)</span>
              {!isPoolOpen && (
                <span className="ml-0.5 rounded-md bg-slate-950/35 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                  Frozen
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === "saved" ? "bg-white text-purple-950 shadow-md" : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Saved ({savedIds.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tracker")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === "tracker" ? "bg-cyan-400 text-slate-950 shadow-md" : "text-cyan-200 hover:text-white hover:bg-white/5"
                }`}
            >
              <FileCheck className="h-3.5 w-3.5" />
              <span>My Application Tracker</span>
              {Object.keys(trackers).length > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-slate-900/40 text-xs font-bold rounded-full text-white">
                  {Object.keys(trackers).length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tools")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === "tools" ? "bg-white text-purple-950 shadow-md" : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tools Update</span>
            </button>

            {isManager && (
              <button
                type="button"
                onClick={() => setShowManagerConsole(!showManagerConsole)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${showManagerConsole
                  ? "bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-md ring-2 ring-emerald-300"
                  : "bg-gradient-to-r from-sky-400 to-cyan-400 text-slate-950 hover:brightness-110 shadow-md"
                  }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-slate-950" />
                <span>{showManagerConsole ? "Exit Manager Desk" : "Opportunity Manager Desk"}</span>
                <span className="ml-1 px-2 py-0.5 bg-slate-950/20 text-xs rounded-full uppercase font-mono font-bold">
                  Manager
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Full Manager Console */}
      {showManagerConsole && isManager && (
        <div className="rounded-3xl border-2 border-sky-400/80 bg-white p-4 sm:p-6 shadow-xl animate-in fade-in duration-200">
          <AdminOpportunityManagement
            user={user}
            onClose={() => {
              setShowManagerConsole(false);
              loadDbOpportunities();
            }}
          />
        </div>
      )}

      {/* Community Investment Pool Spotlight Banner (shown on Explore All tab) */}
      {activeTab === "all" && (
        <div
          className={`rounded-3xl border p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
            isPoolOpen
              ? "border-amber-300/80 bg-gradient-to-r from-amber-50 via-white to-purple-50"
              : "border-slate-200 bg-gradient-to-r from-slate-50 via-white to-amber-50/40"
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={
                  isPoolOpen
                    ? "bg-amber-500 text-slate-950 font-bold text-xs px-2.5 py-0.5"
                    : "bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs px-2.5 py-0.5"
                }
              >
                {isPoolOpen ? "Community Pool · Paystack Live" : "Community Pool · Frozen by Admin"}
              </Badge>
              <Badge variant="outline" className="border-purple-200 text-purple-800 text-xs font-semibold">
                ₦100 – ₦200,000,000
              </Badge>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-950">
              Earn 12% (9 Months) or 15% (12 Months) in the Community Pool
            </h2>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              {isPoolOpen
                ? "Contribute any amount from ₦100 up to ₦200 million via Paystack for a 9-month (12% profit) or 12-month (15% profit) cycle."
                : "The Community Pool is temporarily frozen while preparing the next cycle. Contributions will reopen once unlocked by an administrator."}
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setActiveTab("pool")}
            className={`rounded-xl font-bold text-xs px-5 h-10 shrink-0 shadow-sm cursor-pointer ${
              isPoolOpen
                ? "bg-gradient-to-r from-purple-700 to-indigo-700 hover:brightness-110 text-white"
                : "bg-slate-800 hover:bg-slate-900 text-white"
            }`}
          >
            {isPoolOpen ? "Contribute to Community Pool" : "View Pool Status"}
            {isPoolOpen ? <ArrowRight className="ml-2 h-4 w-4" /> : <Lock className="ml-2 h-3.5 w-3.5" />}
          </Button>
        </div>
      )}

      {/* Main Search & Multi-Filter Toolbar */}
      {activeTab !== "pool" && activeTab !== "tools" && (
        <div className="rounded-2xl border border-purple-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across 14 categories, titles, organizations, skills (e.g. AI, Python, Grant, Contract, Kigali)..."
                className="pl-10 h-11 rounded-xl border-purple-100 focus:border-purple-300 text-xs sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              {/* Location Filter */}
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="h-11 rounded-xl border border-purple-100 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-purple-400 cursor-pointer"
              >
                <option value="all">All Locations</option>
                <option value="remote">Remote / Worldwide</option>
                <option value="lagos">Lagos, Nigeria</option>
                <option value="abuja">Abuja, Nigeria</option>
                <option value="international">International Hubs</option>
              </select>

              {/* Deadline Filter */}
              <select
                value={selectedDeadline}
                onChange={(e) => setSelectedDeadline(e.target.value)}
                className="h-11 rounded-xl border border-purple-100 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-purple-400 cursor-pointer"
              >
                <option value="all">All Deadlines</option>
                <option value="urgent">Closing Soon (&lt; 7 Days)</option>
                <option value="this_month">Closing This Month</option>
              </select>

              {(searchQuery || selectedCategory !== "all" || selectedLocation !== "all" || selectedDeadline !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                    setSelectedLocation("all");
                    setSelectedDeadline("all");
                  }}
                  className="h-11 rounded-xl text-xs text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>

          {/* 14 Categories Filter Horizontal Scrollable Ribbon */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-purple-200">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer shrink-0 ${selectedCategory === "all"
                  ? "bg-purple-700 text-white shadow-xs"
                  : "bg-purple-50/60 border border-purple-100 text-slate-600 hover:bg-purple-100/60 hover:text-purple-900"
                  }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>All ({allOpportunities.length})</span>
              </button>

              {OPPORTUNITY_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const count = allOpportunities.filter((o) => o.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer shrink-0 ${isSelected
                      ? "bg-purple-700 text-white shadow-xs font-bold"
                      : "bg-slate-50 border border-slate-200/80 text-slate-700 hover:bg-purple-50 hover:text-purple-900 hover:border-purple-200"
                      }`}
                  >
                    <span>{cat.label}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Opportunities Grid, Community Pool, Tools Update, or Application Tracker Pipeline */}
      {activeTab === "tools" ? (
        <ToolsUpdatePage embedded />
      ) : activeTab === "pool" ? (
        <CommunityPoolPanel user={user} demoMode={demoMode} />
      ) : activeTab === "tracker" ? (
        /* Dedicated Application Tracking Pipeline View */
        <div className="space-y-6">
          <div className="rounded-2xl border border-cyan-200/80 bg-cyan-50/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-cyan-700" />
                <span>My Opportunity Applications Pipeline</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Track your active applications through the 7-stage lifecycle. Update self-reported progress and view verified outcomes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Pipeline Stages:</span>
              <span className="text-xs font-bold text-cyan-800 bg-white border border-cyan-200 px-2.5 py-1 rounded-lg">
                Discovered → Saved → Started → Submitted → Under Review → Outcome
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-purple-200 bg-white p-12 text-center space-y-3">
              <Compass className="mx-auto h-12 w-12 text-purple-300 animate-pulse" />
              <h3 className="text-base font-bold text-slate-900">No active applications tracked yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Explore the Opportunity Radar, save an opportunity, or start an application to populate your personal tracking pipeline.
              </p>
              <Button onClick={() => setActiveTab("all")} className="rounded-xl bg-purple-700 text-white text-xs">
                Browse Opportunities
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((opp) => {
                const oppId = String(opp.id);
                const tracker = trackers[oppId];
                const currentStage = tracker?.status || "discovered";
                const stageInfo = APPLICATION_TRACKING_STAGES.find((s) => s.id === currentStage);

                return (
                  <Card key={opp.id} className="border-purple-200/90 bg-white shadow-xs hover:border-purple-300 transition flex flex-col justify-between">
                    <CardContent className="p-6 space-y-4">
                      {/* Top Badges */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <Badge className="bg-purple-100 text-purple-900 border-purple-200 text-xs font-semibold px-2 py-0.5 uppercase">
                            {opp.categoryLabel}
                          </Badge>
                          <h3 className="text-base font-bold text-slate-950 line-clamp-1">{opp.title}</h3>
                          <div className="text-xs text-slate-500 font-medium">{opp.organization}</div>
                        </div>

                        {/* Outcome Verification Marker */}
                        {tracker?.isVerifiedOutcome ? (
                          <div className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-1 text-xs font-bold text-emerald-800 shrink-0">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Verified Outcome</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-800 shrink-0">
                            <span>Self-Reported</span>
                          </div>
                        )}
                      </div>

                      {/* 7-Stage Visual Stepper */}
                      <div className="space-y-1.5 pt-2">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-600">Current Stage:</span>
                          <span className="text-purple-700">{stageInfo?.label || currentStage}</span>
                        </div>
                        <div className="grid grid-cols-7 gap-1 h-2 rounded-full overflow-hidden bg-slate-100">
                          {APPLICATION_TRACKING_STAGES.map((s, idx) => {
                            const isPastOrCurrent = (stageInfo?.stepNumber || 1) >= s.stepNumber;
                            const isCurrent = s.id === currentStage;
                            return (
                              <div
                                key={s.id}
                                title={`${s.label}: ${s.description}`}
                                className={`h-full transition-all ${isCurrent
                                  ? s.id === "successful"
                                    ? "bg-emerald-500"
                                    : s.id === "unsuccessful"
                                      ? "bg-rose-500"
                                      : "bg-purple-600"
                                  : isPastOrCurrent
                                    ? "bg-purple-300"
                                    : "bg-slate-200"
                                  }`}
                              />
                            );
                          })}
                        </div>
                      </div>

                      {/* Self-Reported Outcome & Notes Box */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-xs uppercase font-bold text-slate-500">Self-Reported Outcome</span>
                          <span className={`font-bold text-xs ${tracker?.status === "successful" ? "text-emerald-700" : tracker?.status === "unsuccessful" ? "text-rose-700" : "text-purple-900"}`}>
                            {tracker?.selfReportedOutcome || "Under Review"}
                          </span>
                        </div>
                        {tracker?.notes && (
                          <p className="text-xs text-slate-600 italic line-clamp-2">
                            "{tracker.notes}"
                          </p>
                        )}
                        {tracker?.documents && tracker.documents.length > 0 && (
                          <div className="flex items-center gap-1.5 pt-1 text-xs text-purple-700 font-medium">
                            <Paperclip className="h-3 w-3" />
                            <span>{tracker.documents.length} document(s) uploaded</span>
                          </div>
                        )}
                      </div>

                      {/* Action Bar for Tracking */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedOpp(opp);
                            setOutcomeModalOpen(true);
                            setSelectedOutcomeStatus(tracker?.status || "under_review");
                            setSelfReportedOutcomeText(tracker?.selfReportedOutcome || "Under Review");
                            setTrackingNotes(tracker?.notes || "");
                          }}
                          className="rounded-xl text-xs border-purple-200 text-purple-800 hover:bg-purple-50"
                        >
                          Update Outcome / Notes
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => setSelectedOpp(opp)}
                          className="rounded-xl bg-purple-700 text-white text-xs hover:bg-purple-800"
                        >
                          View Full Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Regular Opportunities Grid View */
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong>{filtered.length}</strong> verified opportunities
            </span>
            {activeTab === "saved" && <span>Bookmarked collection ({savedIds.length})</span>}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-purple-200 bg-white p-12 text-center space-y-3">
              <Compass className="mx-auto h-12 w-12 text-purple-300 animate-pulse" />
              <h3 className="text-base font-bold text-slate-900">No opportunities match your criteria</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try clearing your search query or selecting a different category from the ribbon above.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setSelectedLocation("all");
                  setSelectedDeadline("all");
                }}
                className="rounded-xl border-purple-200"
              >
                Reset All Filters
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filtered.map((opp) => {
                const oppId = String(opp.id);
                const isSaved = savedIds.includes(oppId);
                const tracker = trackers[oppId];
                const isUtility = opp.category === "equipment_opportunities" && opp.utilityData;

                return (
                  <Card
                    key={opp.id}
                    onClick={() => setSelectedOpp(opp)}
                    className="group relative border-slate-200/90 bg-white shadow-xs transition-all hover:border-purple-300 hover:shadow-md cursor-pointer flex flex-col justify-between"
                  >
                    <CardContent className="p-6 space-y-4">
                      {/* Top Badges & Organization */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-900 text-xs font-semibold px-2 py-0.5 uppercase">
                              {opp.categoryLabel}
                            </Badge>

                            {/* Verification Badge */}
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                              <ShieldCheck className="h-3 w-3 text-emerald-600" />
                              {opp.verificationStatus === "platform_verified"
                                ? "Platform Verified"
                                : opp.verificationStatus === "partner_verified"
                                  ? "Partner Verified"
                                  : "Community Vetted"}
                            </span>

                            {opp.applicationFee && (
                              <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                Fee: {opp.applicationFee}
                              </span>
                            )}
                          </div>

                          <h3 className="text-base font-extrabold text-slate-950 group-hover:text-purple-800 transition-colors leading-snug line-clamp-2">
                            {opp.title}
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                            <span className="flex items-center gap-1 font-semibold text-slate-700">
                              <Building2 className="h-3.5 w-3.5 text-slate-400" /> {opp.organization}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-purple-600" /> {opp.location}
                            </span>
                          </div>
                        </div>

                        {/* Top-Right Quick Actions: Save & Share */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShareOpp(opp);
                            }}
                            className="rounded-lg p-2 text-slate-400 hover:bg-purple-50 hover:text-purple-700 transition"
                            title="Share opportunity"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => toggleSave(oppId, e)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-purple-50 hover:text-purple-700 transition"
                            title={isSaved ? "Remove from saved" : "Save opportunity"}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-4 w-4 text-purple-600 fill-current" />
                            ) : (
                              <Bookmark className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Description Summary */}
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {opp.description}
                      </p>

                      {/* Financial Value & Deadline Box */}
                      <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                        <div>
                          <span className="text-xs uppercase font-bold text-purple-900/80 block">
                            Financial Value / Grant / Remuneration
                          </span>
                          <span className="text-sm font-black text-slate-950">
                            {opp.financialValue}
                          </span>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="text-xs uppercase text-slate-500 block font-semibold">Closing Deadline</span>
                          <span className="font-bold text-slate-800 flex items-center gap-1 sm:justify-end">
                            <Clock className="h-3 w-3 text-purple-600" /> {opp.deadline}
                          </span>
                        </div>
                      </div>

                      {/* Required Qualifications & Documents Preview */}
                      <div className="space-y-1.5 text-xs">
                        <div className="text-xs font-bold text-slate-700">Required Qualifications:</div>
                        <ul className="space-y-1">
                          {opp.requiredQualifications.slice(0, 2).map((q, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-600">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{q}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Tracking Status Pill (if member has tracked this) */}
                      {tracker && (
                        <div className="rounded-lg bg-cyan-50 border border-cyan-200/80 px-3 py-1.5 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 text-cyan-900 font-bold">
                            <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
                            <span>Status: {tracker.status.replace(/_/g, " ").toUpperCase()}</span>
                          </div>
                          {tracker.isVerifiedOutcome ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <Check className="h-3 w-3" /> Verified
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">{tracker.selfReportedOutcome}</span>
                          )}
                        </div>
                      )}

                      {/* Card Footer */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-xs text-slate-500">Published: {opp.publicationDate}</span>
                        <span className="font-bold text-purple-700 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                          Review & Apply <ChevronRight className="h-4 w-4" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Comprehensive Opportunity Detail & Action Modal */}
      {selectedOpp && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedOpp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col max-h-[90vh] w-full max-w-2xl rounded-t-[28px] sm:rounded-3xl border border-purple-200 bg-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-purple-100 bg-white/95 px-5 py-4 sm:px-6 backdrop-blur-md shrink-0">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-900 text-xs font-semibold px-2 py-0.5 uppercase">
                    {selectedOpp.categoryLabel}
                  </Badge>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    {selectedOpp.verificationStatus === "platform_verified"
                      ? "Platform Verified"
                      : selectedOpp.verificationStatus === "partner_verified"
                        ? "Partner Verified"
                        : "Community Vetted"}
                  </span>
                </div>
                <h2 className="text-lg sm:text-2xl font-black text-slate-950 leading-snug">
                  {selectedOpp.title}
                </h2>
                <div className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-800">{selectedOpp.organization}</span>
                  <span>•</span>
                  <span>{selectedOpp.location}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Modal Content */}
            <div className="overflow-y-auto px-5 py-5 sm:px-6 space-y-6 flex-1 text-xs sm:text-sm text-slate-700">
              {/* Financial Value & Deadlines Banner */}
              <div className="rounded-2xl border border-purple-100 bg-gradient-to-r from-purple-50/70 via-white to-purple-50/70 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-xs uppercase font-bold text-purple-900 block">Financial Value</span>
                  <span className="text-sm font-black text-slate-950 block">{selectedOpp.financialValue}</span>
                </div>
                <div>
                  <span className="text-xs uppercase text-slate-500 font-semibold block">Application Fee</span>
                  <span className="text-xs font-bold text-slate-800 block">{selectedOpp.applicationFee}</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-xs uppercase text-slate-500 font-semibold block">Closing Deadline</span>
                  <span className="text-xs font-bold text-purple-900 flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {selectedOpp.deadline}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-950 uppercase tracking-wider">Opportunity Description</h4>
                <p className="leading-relaxed text-slate-600 text-xs sm:text-sm">{selectedOpp.description}</p>
              </div>

              {/* Eligibility Criteria */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-950 uppercase tracking-wider">Eligibility Criteria</h4>
                <ul className="space-y-1.5">
                  {selectedOpp.eligibility.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Required Qualifications */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-950 uppercase tracking-wider">Required Qualifications</h4>
                <ul className="space-y-1.5">
                  {selectedOpp.requiredQualifications.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-cyan-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Required Documents */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-950 uppercase tracking-wider">Required Documents</h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedOpp.requiredDocuments.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700">
                      <FileText className="h-4 w-4 text-purple-600 shrink-0" />
                      <span>{doc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Application Instructions & Contact Details */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 block mb-1">Application Instructions:</span>
                  <p className="text-slate-600 leading-relaxed">{selectedOpp.applicationInstructions}</p>
                </div>
                <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Contact Desk: {selectedOpp.contactDetails}</span>
                  <span className="text-slate-400">Published: {selectedOpp.publicationDate}</span>
                </div>
              </div>

              {/* Interactive 7-Stage Application Tracker Section in Modal */}
              <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                      <FileCheck className="h-4 w-4 text-purple-700" />
                      <span>Personal Application Tracker</span>
                    </h4>
                    <p className="text-xs text-purple-800">
                      Update your stage and self-reported outcomes as your application progresses.
                    </p>
                  </div>
                  {currentTracker?.isVerifiedOutcome && (
                    <Badge className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 border-emerald-300 text-xs font-semibold px-2 py-0.5">
                      <CheckCircle2 className="h-3 w-3" /> Verified by Admin Desk
                    </Badge>
                  )}
                </div>

                {/* Stage Progression Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {APPLICATION_TRACKING_STAGES.map((s) => {
                    const isCurrent = (currentTracker?.status || "discovered") === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={updatingTracker}
                        onClick={() => handleUpdateStage(String(selectedOpp.id), s.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${isCurrent
                          ? "bg-purple-700 text-white border-purple-800 shadow-sm font-bold"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-purple-100/50 hover:border-purple-300"
                          }`}
                      >
                        <div className="text-xs opacity-75 font-semibold">Stage {s.stepNumber}</div>
                        <div className="text-xs font-bold leading-tight">{s.label}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Document Upload & Attachment Section */}
                <div className="space-y-2 pt-2 border-t border-purple-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Application Documents:</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleDocumentSelected}
                      className="hidden"
                      accept=".pdf,.docx,.doc,.png,.jpg"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={uploadingDoc}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-8 rounded-xl border-purple-200 text-purple-800 text-xs"
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      {uploadingDoc ? "Attaching..." : "Attach Document"}
                    </Button>
                  </div>

                  {currentTracker?.documents && currentTracker.documents.length > 0 ? (
                    <div className="space-y-1.5">
                      {currentTracker.documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 text-xs">
                          <div className="flex items-center gap-2 truncate">
                            <Paperclip className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                            <span className="font-semibold text-slate-800 truncate">{doc.name}</span>
                            <span className="text-xs text-slate-400">({doc.fileSize})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument(String(selectedOpp.id), doc.id)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">No documents attached yet. Click "Attach Document" to store CV, proposal, or certificates.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="sticky bottom-0 z-10 border-t border-purple-100 bg-white/95 px-5 py-3.5 sm:px-6 backdrop-blur-md flex flex-wrap sm:flex-nowrap gap-2.5 shrink-0">
              <Button
                onClick={() => {
                  if (selectedOpp.officialUrl) {
                    window.open(selectedOpp.officialUrl, "_blank");
                  }
                  handleUpdateStage(String(selectedOpp.id), "application_started");
                }}
                className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold h-11 text-xs sm:text-sm cursor-pointer shadow-md"
              >
                <span>Apply on Official Portal</span>
                <ExternalLink className="ml-1.5 h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                onClick={() => handleSetReminder(selectedOpp)}
                className="rounded-xl border-purple-200 text-slate-700 hover:bg-purple-50 h-11 text-xs"
              >
                <Bell className="h-3.5 w-3.5 mr-1 text-purple-600" />
                <span>Set Deadline Reminder</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => toggleSave(String(selectedOpp.id))}
                className="rounded-xl border-purple-200 text-slate-700 hover:bg-purple-50 h-11 text-xs"
              >
                {savedIds.includes(String(selectedOpp.id)) ? "Remove Bookmark" : "Save Opportunity"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Share Opportunity Dialog */}
      {shareOpp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShareOpp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-purple-700" />
                <h3 className="text-base font-bold text-slate-950">Share Opportunity</h3>
              </div>
              <button
                type="button"
                onClick={() => setShareOpp(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Share <strong>{shareOpp.title}</strong> with fellow Techperty builders, partners, or colleagues:
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Button
                onClick={() => handleShareWhatsApp(shareOpp)}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-10"
              >
                <MessageCircle className="h-4 w-4 mr-1.5" />
                <span>WhatsApp</span>
              </Button>

              <Button
                onClick={() => handleShareTwitter(shareOpp)}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs h-10"
              >
                <span>Twitter / X</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => handleCopyShareLink(shareOpp)}
                className="col-span-2 rounded-xl border-purple-200 text-purple-900 hover:bg-purple-50 font-semibold text-xs h-10"
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                <span>Copy Shareable Link</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Self-Reported Outcome & Notes Modal */}
      {outcomeModalOpen && selectedOpp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setOutcomeModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-purple-700" />
                <h3 className="text-base font-bold text-slate-950">Update Application Outcome</h3>
              </div>
              <button
                type="button"
                onClick={() => setOutcomeModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Record your self-reported interview outcome, progress notes, and feedback for <strong>{selectedOpp.title}</strong>:
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Application Stage</label>
                <select
                  value={selectedOutcomeStatus}
                  onChange={(e) => setSelectedOutcomeStatus(e.target.value as ApplicationTrackingStatus)}
                  className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3 font-semibold text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none"
                >
                  {APPLICATION_TRACKING_STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({s.description})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Self-Reported Outcome Summary</label>
                <Input
                  value={selfReportedOutcomeText}
                  onChange={(e) => setSelfReportedOutcomeText(e.target.value)}
                  placeholder="e.g. Offer Extended, Completed Interview 2, Waitlisted, etc."
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Personal Notes & Reflections</label>
                <Textarea
                  value={trackingNotes}
                  onChange={(e) => setTrackingNotes(e.target.value)}
                  placeholder="Note down interviewer questions, feedback received, salary discussions, or next steps..."
                  rows={3}
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setOutcomeModalOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  await handleUpdateStage(String(selectedOpp.id), selectedOutcomeStatus, selfReportedOutcomeText);
                  setOutcomeModalOpen(false);
                }}
                className="rounded-xl bg-purple-700 text-white font-bold text-xs"
              >
                Save Outcome & Notes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
