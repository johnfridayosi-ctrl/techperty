"use client";

import { useState, useEffect, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  AlertCircle,
  Archive,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  Download,
  Edit,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Filter,
  GraduationCap,
  Globe,
  Handshake,
  Laptop,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import {
  OPPORTUNITY_CATEGORIES,
  APPLICATION_TRACKING_STAGES,
  type OpportunityCategory,
  type OpportunityItem,
  type ApplicationTrackingStatus,
  type ApplicationDocument,
} from "@/lib/opportunity-constants";
import {
  getAdminOpportunitiesList,
  adminCreateOpportunity,
  adminUpdateOpportunity,
  adminDeleteOpportunity,
  adminToggleOpportunityFeatured,
  adminToggleOpportunityStatus,
  getAdminOpportunityApplications,
  adminVerifyOpportunityOutcome,
  adminUpdateApplicationStage,
  getOpportunityManagers,
  searchUsersForManagerRole,
  toggleOpportunityManagerRole,
} from "@/actions/opportunities";

interface AdminOpportunityManagementProps {
  user?: any;
  onClose?: () => void;
}

export default function AdminOpportunityManagement({
  user,
  onClose,
}: AdminOpportunityManagementProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"opportunities" | "applications" | "post" | "managers">("opportunities");

  // Opportunities State
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loadingOpps, setLoadingOpps] = useState(true);

  // Filters for Opportunities
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Applications State
  const [applications, setApplications] = useState<any[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState("");
  const [appOppFilter, setAppOppFilter] = useState("all");
  const [appStageFilter, setAppStageFilter] = useState("all");
  const [appVerifiedOnly, setAppVerifiedOnly] = useState(false);

  // Verification Review Modal State
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [verifyOutcomeNotes, setVerifyOutcomeNotes] = useState("");
  const [verifyReviewerName, setVerifyReviewerName] = useState(user?.name || user?.email || "Opportunity Manager");
  const [verifyIsApproving, setIsApproving] = useState(true);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [modalStageSelect, setModalStageSelect] = useState<ApplicationTrackingStatus>("under_review");

  // Create / Edit Opportunity Form State
  const [editingOppId, setEditingOppId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formOrg, setFormOrg] = useState("");
  const [formCategory, setFormCategory] = useState<string>("employment");
  const [formLocation, setFormLocation] = useState("Lagos, Nigeria");
  const [formIsRemote, setFormIsRemote] = useState(false);
  const [formFinancialValue, setFormFinancialValue] = useState("");
  const [formApplicationFee, setFormApplicationFee] = useState("Free");
  const [formDeadline, setFormDeadline] = useState("");
  const [formClosingDate, setFormClosingDate] = useState("");
  const [formOfficialUrl, setFormOfficialUrl] = useState("");
  const [formContactDetails, setFormContactDetails] = useState("");
  const [formVerificationStatus, setFormVerificationStatus] = useState<"platform_verified" | "partner_verified" | "community_vetted">("platform_verified");
  const [formApplyType, setFormApplyType] = useState<"internal" | "external" | "both">("both");
  const [formFeatured, setFormFeatured] = useState(false);
  const [formStatus, setFormStatus] = useState<"active" | "draft" | "archived">("active");
  const [formDescription, setFormDescription] = useState("");
  const [formInstructions, setFormInstructions] = useState("");

  // Dynamic Array Builders for Form
  const [eligibilityList, setEligibilityList] = useState<string[]>([]);
  const [newEligibilityItem, setNewEligibilityItem] = useState("");

  const [qualificationsList, setQualificationsList] = useState<string[]>([]);
  const [newQualificationItem, setNewQualificationItem] = useState("");

  const [requiredDocsList, setRequiredDocsList] = useState<string[]>([]);
  const [newDocItem, setNewDocItem] = useState("");

  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [newSkillItem, setNewSkillItem] = useState("");

  const [submittingOpp, setSubmittingOpp] = useState(false);

  // Opportunity Managers Desk State (Admin Only)
  const [managersList, setManagersList] = useState<any[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchingMembers, setSearchingMembers] = useState(false);

  const isAdmin =
    user?.role === "admin" ||
    user?.role === "super_admin" ||
    user?.adminRole === "super_admin";

  // Helper for resilient REST API calls
  const callOppApi = async (endpoint: string, options?: RequestInit, serverActionFallback?: () => Promise<any>) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("app_session_id") : null;
      const res = await fetch(endpoint, {
        credentials: "include",
        ...options,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options?.headers || {}),
        },
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        return data;
      }
      if (data && data.error) return data;
      if (serverActionFallback) {
        return await serverActionFallback();
      }
      return { success: false, error: data?.error || `HTTP ${res.status}: Failed to process request` };
    } catch (fetchErr) {
      if (serverActionFallback) {
        try {
          return await serverActionFallback();
        } catch (actionErr: any) {
          return { success: false, error: actionErr?.message || "Action failed." };
        }
      }
      return { success: false, error: "Network error occurred." };
    }
  };

  // Load Opportunities List
  const loadOpportunities = async () => {
    setLoadingOpps(true);
    try {
      const res = await callOppApi("/api/opportunities?action=admin_list", { cache: "no-store" }, getAdminOpportunitiesList);
      if (res.success && res.opportunities) {
        setOpportunities(res.opportunities);
        setStats(res.stats);
      }
    } catch (e) {
      console.error("Failed to load opportunities:", e);
    } finally {
      setLoadingOpps(false);
    }
  };

  // Load Applications List
  const loadApplications = async () => {
    setLoadingApps(true);
    try {
      let url = `/api/opportunities?action=admin_applications`;
      if (appOppFilter !== "all") url += `&opportunityId=${encodeURIComponent(appOppFilter)}`;
      if (appStageFilter !== "all") url += `&status=${encodeURIComponent(appStageFilter)}`;
      if (appVerifiedOnly) url += `&verifiedOnly=true`;

      const res = await callOppApi(url, { cache: "no-store" }, () =>
        getAdminOpportunityApplications({
          opportunityId: appOppFilter !== "all" ? appOppFilter : undefined,
          status: appStageFilter !== "all" ? appStageFilter : undefined,
          verifiedOnly: appVerifiedOnly,
        })
      );
      if (res.success && res.applications) {
        setApplications(res.applications);
      }
    } catch (e) {
      console.error("Failed to load applications:", e);
    } finally {
      setLoadingApps(false);
    }
  };

  // Load Managers
  const loadManagers = async () => {
    if (!isAdmin) return;
    setLoadingManagers(true);
    try {
      const res = await callOppApi("/api/opportunities?action=list_managers", { cache: "no-store" }, getOpportunityManagers);
      if (res.success && res.managers) {
        setManagersList(res.managers);
      }
    } catch (e) {
      console.error("Failed to load managers:", e);
    } finally {
      setLoadingManagers(false);
    }
  };

  useEffect(() => {
    loadOpportunities();
  }, []);

  useEffect(() => {
    if (activeTab === "applications") {
      loadApplications();
    }
    if (activeTab === "managers") {
      loadManagers();
    }
  }, [activeTab, appOppFilter, appStageFilter, appVerifiedOnly]);

  // Search Members for Manager Role
  useEffect(() => {
    if (!memberSearchQuery || memberSearchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingMembers(true);
      try {
        const res = await callOppApi(
          `/api/opportunities?action=search_members&query=${encodeURIComponent(memberSearchQuery)}`,
          { cache: "no-store" },
          () => searchUsersForManagerRole(memberSearchQuery)
        );
        if (res.success) {
          setSearchResults(res.users || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setSearchingMembers(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [memberSearchQuery]);

  // Filtered Opportunities
  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      const matchesSearch =
        searchQuery === "" ||
        opp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        opp.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
        opp.location.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat = categoryFilter === "all" || opp.category === categoryFilter;
      const matchesStatus = statusFilter === "all" || opp.status === statusFilter;

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [opportunities, searchQuery, categoryFilter, statusFilter]);

  // Filtered Applications
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchesSearch =
        appSearchQuery === "" ||
        app.applicantName.toLowerCase().includes(appSearchQuery.toLowerCase()) ||
        app.applicantEmail.toLowerCase().includes(appSearchQuery.toLowerCase()) ||
        app.opportunityTitle.toLowerCase().includes(appSearchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [applications, appSearchQuery]);

  // Handle Form Reset
  const resetForm = () => {
    setEditingOppId(null);
    setFormTitle("");
    setFormOrg("");
    setFormCategory("employment");
    setFormLocation("Lagos, Nigeria");
    setFormIsRemote(false);
    setFormFinancialValue("");
    setFormApplicationFee("Free");
    setFormDeadline("");
    setFormClosingDate("");
    setFormOfficialUrl("");
    setFormContactDetails("");
    setFormVerificationStatus("platform_verified");
    setFormApplyType("both");
    setFormFeatured(false);
    setFormStatus("active");
    setFormDescription("");
    setFormInstructions("");
    setEligibilityList([]);
    setQualificationsList([]);
    setRequiredDocsList([]);
    setSkillsList([]);
  };

  // Populate Form for Editing
  const startEditOpp = (opp: any) => {
    setEditingOppId(opp.id);
    setFormTitle(opp.title || "");
    setFormOrg(opp.organization || "");
    setFormCategory(opp.category || "employment");
    setFormLocation(opp.location || "");
    setFormIsRemote(Boolean(opp.isRemote));
    setFormFinancialValue(opp.financialValue || "");
    setFormApplicationFee(opp.applicationFee || "");
    setFormDeadline(opp.deadline || "");
    setFormClosingDate(opp.closingDate || "");
    setFormOfficialUrl(opp.officialUrl || "");
    setFormContactDetails(opp.contactDetails || "");
    setFormVerificationStatus(opp.verificationStatus || "platform_verified");
    setFormApplyType(opp.applyType || "both");
    setFormFeatured(Boolean(opp.featured));
    setFormStatus(opp.status || "active");
    setFormDescription(opp.description || "");
    setFormInstructions(opp.applicationInstructions || "");
    setEligibilityList(Array.isArray(opp.eligibility) ? opp.eligibility : []);
    setQualificationsList(Array.isArray(opp.requiredQualifications) ? opp.requiredQualifications : []);
    setRequiredDocsList(Array.isArray(opp.requiredDocuments) ? opp.requiredDocuments : []);
    setSkillsList(Array.isArray(opp.skills) ? opp.skills : []);
    setActiveTab("post");
  };

  // Submit Create / Edit Opportunity
  const handleSubmitOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formOrg.trim()) {
      toast.error("Title and organization are required.");
      return;
    }

    setSubmittingOpp(true);
    try {
      const payload = {
        title: formTitle,
        description: formDescription,
        organization: formOrg,
        category: formCategory,
        location: formLocation,
        isRemote: formIsRemote,
        eligibility: eligibilityList,
        requiredQualifications: qualificationsList,
        financialValue: formFinancialValue,
        applicationFee: formApplicationFee,
        deadline: formDeadline || "Open Enrollment",
        closingDate: formClosingDate || formDeadline || "2027-12-31",
        requiredDocuments: requiredDocsList,
        applicationInstructions: formInstructions,
        officialUrl: formOfficialUrl,
        contactDetails: formContactDetails,
        verificationStatus: formVerificationStatus,
        applyType: formApplyType,
        featured: formFeatured,
        skills: skillsList,
        status: formStatus,
      };

      let res: any;
      if (editingOppId) {
        res = await callOppApi(
          "/api/opportunities",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "update_opp", id: editingOppId, ...payload }),
          },
          () => adminUpdateOpportunity(editingOppId, payload)
        );
      } else {
        res = await callOppApi(
          "/api/opportunities",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "create_opp", ...payload }),
          },
          () => adminCreateOpportunity(payload)
        );
      }

      if (res && res.success) {
        toast.success(res.message || "Opportunity saved successfully!");
        resetForm();
        setActiveTab("opportunities");
        loadOpportunities();
      } else {
        const errText = res?.error || "Failed to save opportunity.";
        toast.error(
          errText.includes("Server Components render")
            ? "Opportunity save failed. Please verify required fields and try again."
            : errText
        );
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected error occurred.");
    } finally {
      setSubmittingOpp(false);
    }
  };

  // Toggle Featured
  const handleToggleFeatured = async (id: string, currentFeatured: boolean) => {
    try {
      const res = await callOppApi(
        "/api/opportunities",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_featured", id, featured: !currentFeatured }),
        },
        () => adminToggleOpportunityFeatured(id, !currentFeatured)
      );
      if (res.success) {
        toast.success(res.message);
        loadOpportunities();
      } else {
        toast.error(res.error || "Failed to toggle featured status.");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Toggle Status
  const handleToggleStatus = async (id: string, newStatus: "active" | "draft" | "archived" | "closed") => {
    try {
      const res = await callOppApi(
        "/api/opportunities",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_status", id, status: newStatus }),
        },
        () => adminToggleOpportunityStatus(id, newStatus)
      );
      if (res.success) {
        toast.success(res.message);
        loadOpportunities();
      } else {
        toast.error(res.error || "Failed to update status.");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Delete Opportunity
  const handleDeleteOpp = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${title}"?`)) return;
    try {
      const res = await callOppApi(
        "/api/opportunities",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete_opp", id }),
        },
        () => adminDeleteOpportunity(id)
      );
      if (res.success) {
        toast.success(res.message);
        loadOpportunities();
      } else {
        toast.error(res.error || "Failed to delete opportunity.");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Open Verification Review Modal
  const openVerificationModal = (app: any) => {
    setSelectedApp(app);
    setVerifyOutcomeNotes(app.notes || "");
    setVerifyReviewerName(user?.name || user?.email || "Opportunity Manager");
    setIsApproving(true);
    setModalStageSelect(app.status);
  };

  // Submit Outcome Verification
  const handleConfirmVerification = async () => {
    if (!selectedApp) return;
    setSubmittingVerification(true);
    try {
      const res = await callOppApi(
        "/api/opportunities",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "verify_outcome",
            trackerId: selectedApp.id,
            isVerified: verifyIsApproving,
            verifiedBy: verifyReviewerName,
            notes: verifyOutcomeNotes,
          }),
        },
        () =>
          adminVerifyOpportunityOutcome({
            trackerId: selectedApp.id,
            isVerified: verifyIsApproving,
            verifiedBy: verifyReviewerName,
            notes: verifyOutcomeNotes,
          })
      );

      if (modalStageSelect !== selectedApp.status) {
        await callOppApi(
          "/api/opportunities",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "update_stage",
              trackerId: selectedApp.id,
              status: modalStageSelect,
              notes: verifyOutcomeNotes,
              selfReportedOutcome: verifyIsApproving ? "Verified Successful" : selectedApp.selfReportedOutcome,
            }),
          },
          () =>
            adminUpdateApplicationStage({
              trackerId: selectedApp.id,
              status: modalStageSelect,
              notes: verifyOutcomeNotes,
              selfReportedOutcome: verifyIsApproving ? "Verified Successful" : selectedApp.selfReportedOutcome,
            })
        );
      }

      if (res.success) {
        toast.success(res.message);
        setSelectedApp(null);
        loadApplications();
        loadOpportunities();
      } else {
        toast.error(res.error || "Failed to process verification.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Verification submission failed.");
    } finally {
      setSubmittingVerification(false);
    }
  };

  // Toggle Manager Privilege
  const handleToggleManagerRole = async (userId: number, currentIsManager: boolean) => {
    try {
      const res = await callOppApi(
        "/api/opportunities",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_manager_role", userId, isManager: !currentIsManager }),
        },
        () => toggleOpportunityManagerRole(userId, !currentIsManager)
      );
      if (res.success) {
        toast.success(res.message);
        loadManagers();
        if (memberSearchQuery) {
          const updated = searchResults.map((u) => (u.id === userId ? { ...u, isOpportunityManager: !currentIsManager } : u));
          setSearchResults(updated);
        }
      } else {
        toast.error(res.error || "Failed to update manager privilege.");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Rox Tech Branded Management Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-sm border border-slate-200/90 overflow-hidden">
            <div className="absolute inset-0 bg-cyan-400/10 blur-xs animate-pulse pointer-events-none" />
            <img
              src="/rox-tech-logo.png"
              alt="Rox Tech Official Logo"
              className="h-full w-full object-contain relative z-10"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold tracking-wider text-cyan-700 uppercase">
                Rox Technologies
              </span>
              <Badge className="bg-sky-50 text-sky-700 border-sky-200 text-xs font-mono px-2 py-0.5">
                {isAdmin ? "Super Admin Desk" : "Opportunity Manager Desk"}
              </Badge>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Opportunity Radar Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Publish campaigns, review member documents, verify outcomes, and manage opportunity coordinators.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadOpportunities();
              if (activeTab === "applications") loadApplications();
              if (activeTab === "managers") loadManagers();
            }}
            className="rounded-xl border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh
          </Button>
          {onClose && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
            >
              <X className="mr-1.5 h-3.5 w-3.5" /> Close Manager
            </Button>
          )}
        </div>
      </div>

      {/* Aggregate Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-medium">Published</span>
              <Compass className="h-4 w-4 text-sky-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900">{stats?.totalPublished ?? opportunities.length}</div>
            <p className="text-xs text-slate-500 mt-0.5">Across 14 categories</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-medium">Active Radar</span>
              <Sparkles className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-600">
              {stats?.activeCount ?? opportunities.filter((o) => o.status === "active").length}
            </div>
            <p className="text-xs text-emerald-600/80 mt-0.5">Open for application</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-medium">Featured</span>
              <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600">
              {stats?.featuredCount ?? opportunities.filter((o) => o.featured).length}
            </div>
            <p className="text-xs text-amber-600/80 mt-0.5">Pinned radar highlights</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-medium">Applications</span>
              <FileText className="h-4 w-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-purple-600">{stats?.totalApplications ?? 0}</div>
            <p className="text-xs text-purple-600/80 mt-0.5">Tracked by members</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white shadow-xs col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-medium">Verified Badges</span>
              <CheckCircle2 className="h-4 w-4 text-teal-500" />
            </div>
            <div className="text-2xl font-bold text-teal-600">{stats?.verifiedOutcomes ?? 0}</div>
            <p className="text-xs text-teal-600/80 mt-0.5">Verified Outcomes</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Manager Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab("opportunities")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all ${
            activeTab === "opportunities"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          Published Opportunities
          <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 font-mono text-xs">
            {opportunities.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("applications")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all ${
            activeTab === "applications"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
          }`}
        >
          <FileCheck className="h-3.5 w-3.5" />
          Applications & Verification Desk
          {applications.length > 0 && (
            <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 font-mono text-xs">
              {applications.length}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            resetForm();
            setActiveTab("post");
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all ${
            activeTab === "post"
              ? "bg-sky-600 text-white shadow-xs"
              : "bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200/80"
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          {editingOppId ? "Edit Opportunity" : "Post New Opportunity"}
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab("managers")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all ml-auto ${
              activeTab === "managers"
                ? "bg-purple-900 text-white shadow-xs"
                : "bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200/80"
            }`}
          >
            <Shield className="h-3.5 w-3.5 text-purple-600" />
            Opportunity Managers
            <span className="ml-1 rounded-full bg-purple-200/60 text-purple-900 px-2 py-0.5 font-mono text-xs">
              {managersList.length}
            </span>
          </button>
        )}
      </div>

      {/* TAB 1: ALL PUBLISHED OPPORTUNITIES */}
      {activeTab === "opportunities" && (
        <div className="space-y-4">
          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by title, organization, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9.5 rounded-xl border-slate-200 text-xs bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-sky-500"
              >
                <option value="all">All 14 Categories</option>
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-sky-500"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          {/* Opportunities Table / Card Grid */}
          {loadingOpps ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-200">
              <RefreshCw className="h-6 w-6 animate-spin text-sky-600 mb-2" />
              <p className="text-xs text-slate-500">Loading opportunities from database...</p>
            </div>
          ) : filteredOpportunities.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-dashed border-slate-300 text-center">
              <Compass className="h-8 w-8 text-slate-400 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">No opportunities match your filter</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Try clearing your search query or post a new opportunity to the radar.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                  setStatusFilter("all");
                }}
                className="mt-3 rounded-xl bg-slate-900 text-xs"
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredOpportunities.map((opp) => {
                const catObj = OPPORTUNITY_CATEGORIES.find((c) => c.id === opp.category);
                return (
                  <div
                    key={opp.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs transition-all"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={`${catObj?.badgeColor || "bg-slate-100 text-slate-700"} text-xs px-2 py-0.5`}>
                          {opp.categoryLabel || opp.category}
                        </Badge>
                        {opp.featured && (
                          <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs px-2 py-0.5 flex items-center gap-1">
                            <Star className="h-2.5 w-2.5 fill-amber-700 text-amber-700" /> Featured
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className={
                            opp.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs px-2 py-0.5"
                              : opp.status === "draft"
                              ? "bg-amber-50 text-amber-700 border-amber-200 text-xs px-2 py-0.5"
                              : "bg-slate-100 text-slate-600 text-xs px-2 py-0.5"
                          }
                        >
                          {opp.status?.toUpperCase() || "ACTIVE"}
                        </Badge>
                        <Badge className="bg-cyan-50 text-cyan-800 border-cyan-200 text-xs px-2 py-0.5">
                          {opp.verificationStatus || "platform_verified"}
                        </Badge>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 truncate">{opp.title}</h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{opp.organization}</span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {opp.location} {opp.isRemote && "(Remote Available)"}
                        </span>
                        {opp.financialValue && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-700 font-medium">{opp.financialValue}</span>
                          </>
                        )}
                        <span>·</span>
                        <span className="flex items-center gap-1 text-rose-600 font-medium">
                          <Clock className="h-3 w-3 text-rose-500" />
                          Deadline: {opp.deadline}
                        </span>
                      </div>

                      {/* Application Analytics Pill */}
                      {opp.stats && (
                        <div className="flex items-center gap-2 pt-1 text-xs text-slate-500">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                            {opp.stats.totalApplications} total tracking
                          </span>
                          <span>·</span>
                          <span className="text-purple-700">{opp.stats.submittedCount} submitted</span>
                          <span>·</span>
                          <span className="text-cyan-700">{opp.stats.reviewCount} under review</span>
                          <span>·</span>
                          <span className="text-emerald-700 font-medium">{opp.stats.successfulCount} successful</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-teal-700 font-bold">
                            {opp.stats.verifiedCount} verified <Check className="h-3 w-3" />
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action Controls */}
                    <div className="flex items-center gap-1.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleFeatured(opp.id, Boolean(opp.featured))}
                        className={`rounded-xl h-8 px-2.5 text-xs ${
                          opp.featured ? "text-amber-600 border-amber-300 bg-amber-50" : "text-slate-600"
                        }`}
                        title={opp.featured ? "Unpin featured" : "Pin as featured"}
                      >
                        <Star className={`h-3.5 w-3.5 ${opp.featured ? "fill-amber-500" : ""}`} />
                      </Button>

                      <select
                        value={opp.status || "active"}
                        onChange={(e) => handleToggleStatus(opp.id, e.target.value as any)}
                        className="rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 h-8 focus:outline-hidden"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                        <option value="closed">Closed</option>
                      </select>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEditOpp(opp)}
                        className="rounded-xl h-8 px-3 text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
                      >
                        <Edit className="h-3 w-3 mr-1" /> Edit
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteOpp(opp.id, opp.title)}
                        className="rounded-xl h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPLICATIONS & VERIFICATION DESK */}
      {activeTab === "applications" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search applicant name, email, or opportunity..."
                value={appSearchQuery}
                onChange={(e) => setAppSearchQuery(e.target.value)}
                className="pl-9.5 rounded-xl border-slate-200 text-xs bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={appStageFilter}
                onChange={(e) => setAppStageFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
              >
                <option value="all">All Pipeline Stages</option>
                {APPLICATION_TRACKING_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    Stage {s.stepNumber}: {s.label}
                  </option>
                ))}
              </select>

              <Button
                variant={appVerifiedOnly ? "default" : "outline"}
                size="sm"
                onClick={() => setAppVerifiedOnly(!appVerifiedOnly)}
                className={`rounded-xl text-xs ${appVerifiedOnly ? "bg-teal-700 text-white" : "border-slate-200 text-slate-700"}`}
              >
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                {appVerifiedOnly ? "Showing Verified Only" : "Show Verified Only"}
              </Button>
            </div>
          </div>

          {loadingApps ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-200">
              <RefreshCw className="h-6 w-6 animate-spin text-sky-600 mb-2" />
              <p className="text-xs text-slate-500">Loading applicant tracking records...</p>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-dashed border-slate-300 text-center">
              <FileCheck className="h-8 w-8 text-slate-400 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">No applications match your filter</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Applications submitted by members through the radar will appear here for verification.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-xs tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Applicant Member</th>
                    <th className="py-3 px-4">Opportunity</th>
                    <th className="py-3 px-4">Stage / Lifecycle</th>
                    <th className="py-3 px-4">Self-Reported Outcome</th>
                    <th className="py-3 px-4">Documents</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApplications.map((app) => {
                    const stageObj = APPLICATION_TRACKING_STAGES.find((s) => s.id === app.status);
                    return (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-slate-900">
                          <div>{app.applicantName}</div>
                          <div className="text-xs text-slate-500 font-normal">{app.applicantEmail}</div>
                          <span className="inline-block mt-0.5 rounded bg-slate-100 px-1.5 py-0.2 text-xs font-mono font-semibold uppercase text-slate-700">
                            {app.applicantTier}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-[200px]">
                          <div className="font-medium text-slate-900 truncate">{app.opportunityTitle}</div>
                          <div className="text-xs text-slate-500">{app.opportunityOrg}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <Badge className={`${stageObj?.color || "bg-slate-100 text-slate-700"} text-xs px-2 py-0.5`}>
                            {stageObj?.label || app.status}
                          </Badge>
                        </td>

                        <td className="py-3.5 px-4 font-medium text-slate-800">
                          <span className="flex items-center gap-1.5">
                            {app.selfReportedOutcome}
                          </span>
                          {app.notes && (
                            <p className="text-xs text-slate-500 italic mt-0.5 max-w-[150px] truncate">
                              "{app.notes}"
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {app.documents && app.documents.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {app.documents.map((doc: ApplicationDocument) => (
                                <a
                                  key={doc.id}
                                  href={doc.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded bg-sky-50 px-2 py-0.5 text-xs text-sky-700 hover:bg-sky-100 border border-sky-200"
                                >
                                  <FileText className="h-3 w-3" />
                                  <span className="truncate max-w-[80px]">{doc.name}</span>
                                </a>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">No docs attached</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {app.isVerifiedOutcome ? (
                            <div>
                              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs px-2 py-0.5 flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" /> Verified
                              </Badge>
                              {app.verifiedBy && (
                                <div className="text-xs text-slate-500 mt-0.5">by {app.verifiedBy}</div>
                              )}
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-200 text-xs px-2 py-0.5">
                              Self-Reported
                            </Badge>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openVerificationModal(app)}
                            className="rounded-xl h-8 px-2.5 text-xs text-sky-700 border-sky-200 bg-sky-50/50 hover:bg-sky-100"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                            Review & Verify
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: POST / EDIT OPPORTUNITY FORM (ALL 17 PROPERTIES) */}
      {activeTab === "post" && (
        <form onSubmit={handleSubmitOpportunity} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingOppId ? "Edit Opportunity Campaign" : "Post New Opportunity to Radar"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every opportunity contains all 17 required platform properties, dynamic criteria builders, and verification tags.
              </p>
            </div>

            {/* Section 1: Basic Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">
                  Opportunity Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Google for Startups Accelerator: AI First Cohort"
                  className="rounded-xl border-slate-200 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Offering Organisation <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formOrg}
                  onChange={(e) => setFormOrg(e.target.value)}
                  placeholder="e.g. Google Developers & Rox Tech Foundation"
                  className="rounded-xl border-slate-200 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Opportunity Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
                  required
                >
                  {OPPORTUNITY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({c.description.slice(0, 45)}...)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Primary Location</label>
                <Input
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="e.g. Lagos, Nigeria / Remote"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={formIsRemote}
                    onChange={(e) => setFormIsRemote(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 h-4 w-4"
                  />
                  <span className="text-xs font-medium text-slate-700">Remote / Hybrid Eligible</span>
                </label>
              </div>
            </div>

            {/* Section 2: Financials & Deadlines */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Financial Value (Where Available)</label>
                <Input
                  value={formFinancialValue}
                  onChange={(e) => setFormFinancialValue(e.target.value)}
                  placeholder="e.g. $100,000 Equity-Free or ₦18,500,000"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Application Fee</label>
                <Input
                  value={formApplicationFee}
                  onChange={(e) => setFormApplicationFee(e.target.value)}
                  placeholder="e.g. Free / None"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Application Deadline (Text)</label>
                <Input
                  value={formDeadline}
                  onChange={(e) => setFormDeadline(e.target.value)}
                  placeholder="e.g. Dec 31, 2026 or Rolling"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Closing Date (Calendar)</label>
                <Input
                  type="date"
                  value={formClosingDate}
                  onChange={(e) => setFormClosingDate(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>
            </div>

            {/* Section 3: Verification & Submission Type */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Platform Verification Level</label>
                <select
                  value={formVerificationStatus}
                  onChange={(e) => setFormVerificationStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
                >
                  <option value="platform_verified">Platform Verified (Admin Checked)</option>
                  <option value="partner_verified">Partner Verified (Official Sponsor)</option>
                  <option value="community_vetted">Community Vetted (Peer Reviewed)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Application Channel</label>
                <select
                  value={formApplyType}
                  onChange={(e) => setFormApplyType(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
                >
                  <option value="both">Both (Internal Radar & External Portal)</option>
                  <option value="internal">Internal Radar Only</option>
                  <option value="external">External Portal Only</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
                >
                  <option value="active">Active (Visible to Members)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            {/* Section 4: URLs & Contacts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Official Portal URL</label>
                <Input
                  value={formOfficialUrl}
                  onChange={(e) => setFormOfficialUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Contact Details (Email / Phone / Desk)</label>
                <Input
                  value={formContactDetails}
                  onChange={(e) => setFormContactDetails(e.target.value)}
                  placeholder="e.g. opportunities@roxtech.org · +234 913 464 7314"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>
            </div>

            {/* Section 5: Descriptions & Instructions */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Comprehensive Opportunity Description</label>
                <Textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={4}
                  placeholder="Detail the scope, grant package, mentorship, timelines, and impact..."
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Application Instructions</label>
                <Textarea
                  value={formInstructions}
                  onChange={(e) => setFormInstructions(e.target.value)}
                  rows={2}
                  placeholder="Step-by-step guidance on how members should apply, attach files, or cite their Rox ID..."
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>
            </div>

            {/* Section 6: Dynamic Tag Lists (Eligibility, Qualifications, Documents, Skills) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              {/* Eligibility Criteria Builder */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Eligibility Criteria Checklist</span>
                  <span className="text-xs text-slate-500">{eligibilityList.length} criteria added</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newEligibilityItem}
                    onChange={(e) => setNewEligibilityItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newEligibilityItem.trim()) {
                          setEligibilityList([...eligibilityList, newEligibilityItem.trim()]);
                          setNewEligibilityItem("");
                        }
                      }
                    }}
                    placeholder="e.g. Registered Rox Tech member"
                    className="rounded-xl border-slate-200 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (newEligibilityItem.trim()) {
                        setEligibilityList([...eligibilityList, newEligibilityItem.trim()]);
                        setNewEligibilityItem("");
                      }
                    }}
                    className="rounded-xl text-xs bg-slate-900"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {eligibilityList.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => setEligibilityList(eligibilityList.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Required Qualifications Builder */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Required Qualifications</span>
                  <span className="text-xs text-slate-500">{qualificationsList.length} qualifications</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newQualificationItem}
                    onChange={(e) => setNewQualificationItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newQualificationItem.trim()) {
                          setQualificationsList([...qualificationsList, newQualificationItem.trim()]);
                          setNewQualificationItem("");
                        }
                      }
                    }}
                    placeholder="e.g. Minimum 2 years software experience"
                    className="rounded-xl border-slate-200 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (newQualificationItem.trim()) {
                        setQualificationsList([...qualificationsList, newQualificationItem.trim()]);
                        setNewQualificationItem("");
                      }
                    }}
                    className="rounded-xl text-xs bg-slate-900"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {qualificationsList.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs text-indigo-800"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => setQualificationsList(qualificationsList.filter((_, i) => i !== idx))}
                        className="text-indigo-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Required Documents Builder */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Required Application Documents</span>
                  <span className="text-xs text-slate-500">{requiredDocsList.length} documents</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newDocItem}
                    onChange={(e) => setNewDocItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newDocItem.trim()) {
                          setRequiredDocsList([...requiredDocsList, newDocItem.trim()]);
                          setNewDocItem("");
                        }
                      }
                    }}
                    placeholder="e.g. Executive Summary Pitch Deck (PDF)"
                    className="rounded-xl border-slate-200 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (newDocItem.trim()) {
                        setRequiredDocsList([...requiredDocsList, newDocItem.trim()]);
                        setNewDocItem("");
                      }
                    }}
                    className="rounded-xl text-xs bg-slate-900"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {requiredDocsList.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2 py-1 text-xs text-purple-800"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => setRequiredDocsList(requiredDocsList.filter((_, i) => i !== idx))}
                        className="text-purple-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Relevant Skills Tags */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Skills & Keywords</span>
                  <span className="text-xs text-slate-500">{skillsList.length} tags</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newSkillItem}
                    onChange={(e) => setNewSkillItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newSkillItem.trim()) {
                          setSkillsList([...skillsList, newSkillItem.trim()]);
                          setNewSkillItem("");
                        }
                      }
                    }}
                    placeholder="e.g. Artificial Intelligence, Cloud"
                    className="rounded-xl border-slate-200 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (newSkillItem.trim()) {
                        setSkillsList([...skillsList, newSkillItem.trim()]);
                        setNewSkillItem("");
                      }
                    }}
                    className="rounded-xl text-xs bg-slate-900"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skillsList.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-xs text-sky-800"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => setSkillsList(skillsList.filter((_, i) => i !== idx))}
                        className="text-sky-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Featured Checkbox & Submit Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formFeatured}
                  onChange={(e) => setFormFeatured(e.target.checked)}
                  className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 h-4 w-4"
                />
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  Pin to Top as Featured Radar Highlight
                </span>
              </label>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  className="rounded-xl text-xs border-slate-200 text-slate-700"
                >
                  Reset Form
                </Button>
                <Button
                  type="submit"
                  disabled={submittingOpp}
                  className="rounded-xl text-xs bg-sky-600 hover:bg-sky-700 text-white font-semibold px-5"
                >
                  {submittingOpp ? (
                    <>
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Saving...
                    </>
                  ) : editingOppId ? (
                    "Save & Update Opportunity →"
                  ) : (
                    "Publish Opportunity to Radar →"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: OPPORTUNITY MANAGERS DESK (ADMIN ONLY) */}
      {isAdmin && activeTab === "managers" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-purple-600" />
                Designated Opportunity Managers
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Opportunity Managers possess full authority to publish radar campaigns, edit requirements, audit member applications, and issue official verified outcome badges.
              </p>
            </div>

            {/* Current Managers Grid */}
            {loadingManagers ? (
              <div className="flex items-center justify-center p-8">
                <RefreshCw className="h-5 w-5 animate-spin text-purple-600" />
              </div>
            ) : managersList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                No dedicated opportunity managers assigned yet. Use the search below to designate one.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {managersList.map((mgr) => (
                  <div
                    key={mgr.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-xs text-slate-900 truncate">{mgr.name}</span>
                        <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-xs px-2 py-0.5">
                          {mgr.role === "admin" ? "Admin" : "Opp Manager"}
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-500 truncate">{mgr.email}</div>
                      <div className="text-xs text-slate-500 mt-0.5 uppercase font-mono">{mgr.tier} tier</div>
                    </div>

                    {mgr.role !== "admin" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleManagerRole(mgr.id, true)}
                        className="rounded-lg h-7 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Designate New Manager Search */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <UserPlus className="h-4 w-4 text-purple-600" />
                Assign Member as Opportunity Manager
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Search any registered member by name or email to grant them Opportunity Manager permissions.
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Type member name or email to search..."
                value={memberSearchQuery}
                onChange={(e) => setMemberSearchQuery(e.target.value)}
                className="pl-9.5 rounded-xl border-slate-200 text-xs"
              />
            </div>

            {searchingMembers && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Searching members in MySQL...
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {searchResults.map((usr) => (
                  <div key={usr.id} className="flex items-center justify-between p-3 bg-white hover:bg-slate-50">
                    <div>
                      <div className="font-semibold text-xs text-slate-900">{usr.name}</div>
                      <div className="text-xs text-slate-500">{usr.email}</div>
                      <span className="text-xs font-mono font-semibold uppercase bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        {usr.tier}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleToggleManagerRole(usr.id, usr.isOpportunityManager)}
                      className={`rounded-xl text-xs h-7 px-3 ${
                        usr.isOpportunityManager
                          ? "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
                          : "bg-purple-900 text-white hover:bg-purple-800"
                      }`}
                    >
                      {usr.isOpportunityManager ? "Revoke Access" : "Designate Manager"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: APPLICATION REVIEW & OUTCOME VERIFICATION DESK */}
      {selectedApp && (
        <Dialog open={Boolean(selectedApp)} onOpenChange={() => setSelectedApp(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Badge className="bg-sky-100 text-sky-800 border-sky-200 text-xs px-2 py-0.5">
                  Application Verification Desk
                </Badge>
                {selectedApp.isVerifiedOutcome && (
                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-xs px-2 py-0.5 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Verified Outcome
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-xl font-bold text-slate-900 mt-1">
                Audit & Verify: {selectedApp.applicantName}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {selectedApp.applicantEmail} · Target: <strong className="text-slate-800">{selectedApp.opportunityTitle}</strong>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              {/* Applicant & Opportunity Info */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-xs text-slate-500 font-semibold uppercase">Category</span>
                  <div className="font-medium text-slate-800">{selectedApp.opportunityCategory}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 font-semibold uppercase">Membership Tier</span>
                  <div className="font-medium text-slate-800 uppercase font-mono">{selectedApp.applicantTier}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 font-semibold uppercase">Self-Reported Outcome</span>
                  <div className="font-medium text-amber-800">{selectedApp.selfReportedOutcome}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 font-semibold uppercase">Current Stage</span>
                  <div className="font-medium text-purple-800 uppercase">{selectedApp.status}</div>
                </div>
              </div>

              {/* Uploaded Documents Inspection */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-800 flex items-center justify-between">
                  <span>Attached Application Documents ({selectedApp.documents?.length || 0})</span>
                </span>
                {selectedApp.documents && selectedApp.documents.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedApp.documents.map((doc: ApplicationDocument) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-sky-600 shrink-0" />
                          <div className="truncate">
                            <span className="font-medium text-slate-800 block truncate">{doc.name}</span>
                            <span className="text-xs text-slate-400">{doc.fileSize} · Uploaded {doc.uploadedAt}</span>
                          </div>
                        </div>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                        >
                          <Eye className="h-3 w-3" /> View / Download
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No files attached by member.</p>
                )}
              </div>

              {/* Applicant Personal Notes */}
              {selectedApp.notes && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900">
                  <span className="font-semibold text-xs uppercase text-amber-700 block mb-0.5">
                    Applicant's Self-Reported Notes:
                  </span>
                  <p className="text-xs italic">"{selectedApp.notes}"</p>
                </div>
              )}

              {/* Stage Adjustment Dropdown */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-800">
                  Application Lifecycle Stage
                </label>
                <select
                  value={modalStageSelect}
                  onChange={(e) => setModalStageSelect(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-hidden"
                >
                  {APPLICATION_TRACKING_STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      Stage {s.stepNumber}: {s.label} ({s.description})
                    </option>
                  ))}
                </select>
              </div>

              {/* Official Outcome Verification Decision */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="verifyDecision"
                      checked={verifyIsApproving}
                      onChange={() => setIsApproving(true)}
                      className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                    />
                    <span className="flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Issue Official Verified Outcome
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="verifyDecision"
                      checked={!verifyIsApproving}
                      onChange={() => setIsApproving(false)}
                      className="text-slate-600 focus:ring-slate-500 h-4 w-4"
                    />
                    <span className="text-slate-600">Revoke Verification</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Reviewer Officer Name</label>
                    <Input
                      value={verifyReviewerName}
                      onChange={(e) => setVerifyReviewerName(e.target.value)}
                      placeholder="Opportunity Manager Desk"
                      className="rounded-xl border-slate-200 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Official Verification Notes</label>
                    <Input
                      value={verifyOutcomeNotes}
                      onChange={(e) => setVerifyOutcomeNotes(e.target.value)}
                      placeholder="e.g. Confirmed acceptance letter with partner."
                      className="rounded-xl border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedApp(null)}
                className="rounded-xl border-slate-200 text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmVerification}
                disabled={submittingVerification}
                className={`rounded-xl text-xs font-semibold px-5 ${
                  verifyIsApproving ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-slate-900 text-white"
                }`}
              >
                {submittingVerification ? (
                  <>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Saving...
                  </>
                ) : verifyIsApproving ? (
                  "Confirm & Issue Verified Outcome"
                ) : (
                  "Update Application Record"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
