"use client";

import { useState, useMemo } from "react";
import {
  Check,
  CheckCircle2,
  AlertCircle,
  Copy,
  Edit3,
  Globe,
  GraduationCap,
  Briefcase,
  Building,
  Mail,
  Phone,
  Sparkles,
  User,
  ShieldCheck,
  Calendar,
  X,
  Plus,
  Camera,
  Layers,
  ArrowRight,
  TrendingUp,
  Award,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MembershipTierBadge, getTierDetails } from "@/components/MembershipTierBadge";
import { RoxIdEmblem } from "@/components/RoxIdBadge";

// Modern avatar presets for quick selection
const AVATAR_PRESETS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=250&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=250&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=250&auto=format&fit=crop&q=80",
];

const POPULAR_SKILLS = [
  "Next.js",
  "React",
  "TypeScript",
  "Python",
  "AI Agents",
  "FastAPI",
  "PostgreSQL",
  "Paystack API",
  "Hardware IoT",
  "Cloud Infrastructure",
  "Business Automation",
  "Product Strategy",
  "Digital Marketing",
  "Operations",
];

const POPULAR_INTERESTS = [
  "AI Systems & Autonomous Agents",
  "Hardware & Utility Machines",
  "FinTech & Payment Reconciliation",
  "SaaS & Enterprise Automation",
  "Agritech & Cold-chain Logistics",
  "B2B Sales Funnels",
  "Venture Capital & Founder Grants",
  "African Tech Ecosystem",
];

const BUSINESS_STAGES = [
  "Exploring Ideas & Research",
  "Building Prototype / MVP",
  "Early Traction & Beta Launch",
  "Scaling Revenue & Growth",
  "Established Operating Business",
  "Executive / Career Professional",
];

interface ComprehensiveMemberProfileProps {
  user: any;
  profile?: any;
  subscription?: any;
  onClose?: () => void;
  invalidate?: any;
  isModal?: boolean;
}

export function ComprehensiveMemberProfile({
  user,
  profile,
  subscription,
  onClose,
  invalidate,
  isModal = false,
}: ComprehensiveMemberProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [customSkillInput, setCustomSkillInput] = useState("");

  // Helper to format ROX ID
  const roxId = useMemo(() => {
    if (user?.referralCode && user.referralCode !== "ROX-MEMBERSHIP") {
      return user.referralCode;
    }
    if (user?.id) {
      return `ROX-${1000 + (Number(user.id) % 9000)}`;
    }
    return "ROX-1001";
  }, [user]);

  // Parse skills & interests from comma-separated string or array
  const initialSkills = useMemo(() => {
    if (!profile?.skills) return ["Next.js", "AI Automation", "Product Design"];
    if (Array.isArray(profile.skills)) return profile.skills;
    return profile.skills
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [profile?.skills]);

  const initialInterests = useMemo(() => {
    if (!profile?.interests) return ["AI Systems & Autonomous Agents", "SaaS & Enterprise Automation"];
    if (Array.isArray(profile.interests)) return profile.interests;
    return profile.interests
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [profile?.interests]);

  // Form State
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || user?.name || "",
    avatarUrl: profile?.avatarUrl || "",
    phone: profile?.phone || "",
    location: profile?.location || "Lagos, Nigeria",
    bio:
      profile?.bio ||
      "Passionate technology builder focused on creating scalable digital infrastructure and automated systems for the African ecosystem.",
    skills: initialSkills as string[],
    interests: initialInterests as string[],
    education: profile?.education || "B.Sc. Computer Engineering",
    occupation: profile?.occupation || "Technology Founder & Systems Architect",
    businessName: profile?.businessName || "Rox Labs Venture",
    businessStage: profile?.businessStage || "Scaling Revenue & Growth",
    businessChallenges:
      profile?.businessChallenges ||
      "Optimizing client acquisition funnels and streamlining automated payments with Paystack.",
    learningGoals: profile?.learningGoals || "Building & Deploying AI Agents",
    coOwnershipInterest: Boolean(profile?.coOwnershipInterest),
  });

  // Calculate live completion percentage
  const completionPercentage = useMemo(() => {
    const checks = [
      Boolean(formData.fullName?.trim()),
      Boolean(formData.avatarUrl?.trim()),
      Boolean(formData.phone?.trim()),
      Boolean(formData.location?.trim()),
      Boolean(formData.bio?.trim()),
      Boolean(formData.interests?.length > 0),
      Boolean(formData.skills?.length > 0),
      Boolean(formData.education?.trim()),
      Boolean(formData.occupation?.trim()),
      Boolean(formData.businessName?.trim() || formData.businessStage?.trim()),
    ];
    const filledCount = checks.filter(Boolean).length;
    return Math.round((filledCount / checks.length) * 100);
  }, [formData]);

  // tRPC Mutations
  const saveMutation = trpc.member.saveProfile.useMutation({
    onSuccess: () => {
      toast.success("Member profile updated successfully!");
      setIsEditing(false);
      if (invalidate?.member?.home?.invalidate) {
        invalidate.member.home.invalidate();
      }
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update profile");
    },
  });

  const verifyPhoneMutation = trpc.member.verifyPhone.useMutation({
    onSuccess: () => {
      toast.success("Phone number verified successfully!");
      if (invalidate?.member?.home?.invalidate) {
        invalidate.member.home.invalidate();
      }
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to verify phone");
    },
  });

  const verifyEmailMutation = trpc.member.verifyEmail.useMutation({
    onSuccess: () => {
      toast.success("Email address marked as verified!");
      if (invalidate?.member?.home?.invalidate) {
        invalidate.member.home.invalidate();
      }
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to verify email");
    },
  });

  const handleCopyId = () => {
    navigator.clipboard.writeText(roxId);
    setCopiedId(true);
    toast.success(`Copied Rox ID: ${roxId}`);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleAddSkill = (skillToAdd: string) => {
    const trimmed = skillToAdd.trim();
    if (!trimmed) return;
    if (!formData.skills.includes(trimmed)) {
      setFormData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    }
    setCustomSkillInput("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const handleToggleInterest = (interest: string) => {
    setFormData((prev) => {
      const exists = prev.interests.includes(interest);
      if (exists) {
        return { ...prev, interests: prev.interests.filter((i) => i !== interest) };
      } else {
        return { ...prev, interests: [...prev.interests, interest] };
      }
    });
  };

  const handleSave = () => {
    saveMutation.mutate({
      fullName: formData.fullName,
      avatarUrl: formData.avatarUrl,
      phone: formData.phone,
      location: formData.location,
      bio: formData.bio,
      interests: formData.interests.join(", "),
      skills: formData.skills.join(", "),
      education: formData.education,
      occupation: formData.occupation,
      businessName: formData.businessName,
      businessStage: formData.businessStage,
      businessChallenges: formData.businessChallenges,
      learningGoals: formData.learningGoals,
      coOwnershipInterest: formData.coOwnershipInterest,
    });
  };

  // Formatted Registration Date
  const registrationDate = useMemo(() => {
    if (!user?.createdAt) return "November 2026";
    try {
      const d = new Date(user.createdAt);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "November 2026";
    }
  }, [user?.createdAt]);

  const initials = (name?: string) => {
    if (!name) return "RX";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const tierDetails = getTierDetails(user?.membershipTier);

  return (
    <div
      className={
        isModal
          ? "fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          : "space-y-6"
      }
    >
      <div
        className={
          isModal
            ? "relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl border border-purple-100 flex flex-col"
            : "w-full space-y-6"
        }
      >
        {/* Sticky Header with Actions */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-purple-100 bg-white/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <User className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">Member Profile</h2>
                <Badge className="bg-purple-100 text-purple-800 text-[10px] font-semibold border-0">
                  Phase 1 · Live
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Official Rox Tech verified identity and builder credentials.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="rounded-xl border-purple-200 text-purple-700 hover:bg-purple-50 font-semibold gap-1.5 shadow-xs"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Profile</span>
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl text-slate-600 hover:bg-slate-100 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saveMutation.isPending}
                  onClick={handleSave}
                  className="rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-semibold text-xs gap-1.5 shadow-md shadow-purple-500/20"
                >
                  {saveMutation.isPending ? (
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Saving...
                    </span>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {isModal && onClose && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 h-8 w-8 ml-1"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Hero Identity Banner Card */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#120726] via-[#220c4c] to-[#391575] p-6 sm:p-8 text-white shadow-xl border border-purple-300/30">
            {/* Ambient Background Glows */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />
            <div className="pointer-events-none absolute -left-12 -bottom-12 h-56 w-56 rounded-full bg-purple-500/20 blur-2xl" />

            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              {/* Avatar + Main Details */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
                <div className="relative group">
                  <Avatar className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl ring-4 ring-white/10 shadow-2xl overflow-hidden border-2 border-cyan-400/40">
                    <AvatarImage
                      src={formData.avatarUrl}
                      alt={formData.fullName}
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-gradient-to-tr from-purple-900 to-indigo-800 text-white font-extrabold text-2xl">
                      {initials(formData.fullName)}
                    </AvatarFallback>
                  </Avatar>

                  {isEditing && (
                    <div className="absolute inset-0 rounded-2xl bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer pointer-events-none">
                      <Camera className="h-6 w-6 text-white" />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                      {formData.fullName || "Techperty Member"}
                    </h1>
                    <MembershipTierBadge tier={user?.membershipTier} />
                  </div>

                  <p className="text-sm font-medium text-cyan-200 flex items-center justify-center sm:justify-start gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-cyan-400" />
                    <span>{formData.occupation || "Technology Builder"}</span>
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-purple-200">
                    <span className="flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5 text-purple-300" />
                      <span>{formData.location}</span>
                    </span>
                    <span className="text-white/30">•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-purple-300" />
                      <span>Member since {registrationDate}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* ROX ID & Membership Status Pill Box */}
              <div className="flex flex-col sm:items-end gap-3 w-full md:w-auto">
                {/* ROX ID Interactive Badge */}
                <div className="flex items-center justify-between sm:justify-end gap-3 rounded-2xl bg-white/10 backdrop-blur-md px-4 py-2.5 border border-white/15 shadow-inner">
                  <div className="flex items-center gap-2">
                    <RoxIdEmblem className="h-5 w-5" glowing />
                    <div className="text-left">
                      <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-cyan-300">
                        OFFICIAL ROX ID
                      </div>
                      <div className="font-mono font-black text-sm tracking-wider text-white">
                        {roxId}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    title="Copy unique Rox ID"
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-purple-200 hover:text-white transition"
                  >
                    {copiedId ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* Membership Status Indicator */}
                <div className="flex items-center justify-center sm:justify-end gap-2 text-xs font-semibold text-emerald-300 bg-emerald-500/20 px-3.5 py-1.5 rounded-full border border-emerald-400/30">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Membership Status: Active · Good Standing</span>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Status Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email Verification Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    user?.emailVerified
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                      : "bg-amber-50 text-amber-600 border border-amber-200"
                  }`}
                >
                  <Mail className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-500">Email Verification</div>
                  <div className="truncate text-xs font-semibold text-slate-900">
                    {user?.email || "No email on record"}
                  </div>
                </div>
              </div>

              <div>
                {user?.emailVerified ? (
                  <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[10px] font-bold gap-1 px-2.5 py-1">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Verified</span>
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={verifyEmailMutation.isPending}
                    onClick={() => verifyEmailMutation.mutate()}
                    className="h-7 text-xs border-amber-300 text-amber-700 hover:bg-amber-50"
                  >
                    {verifyEmailMutation.isPending ? "Verifying..." : "Verify Email"}
                  </Button>
                )}
              </div>
            </div>

            {/* Phone Verification Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    user?.phoneVerified
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                      : "bg-purple-50 text-purple-600 border border-purple-200"
                  }`}
                >
                  <Phone className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-500">Phone Verification</div>
                  <div className="truncate text-xs font-semibold text-slate-900">
                    {formData.phone || "Add phone number"}
                  </div>
                </div>
              </div>

              <div>
                {user?.phoneVerified ? (
                  <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[10px] font-bold gap-1 px-2.5 py-1">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Verified</span>
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={verifyPhoneMutation.isPending}
                    onClick={() => {
                      if (!formData.phone.trim()) {
                        setIsEditing(true);
                        toast.info("Please enter your phone number to verify.");
                      } else {
                        verifyPhoneMutation.mutate({ phone: formData.phone });
                      }
                    }}
                    className="h-7 text-xs border-purple-300 text-purple-700 hover:bg-purple-50"
                  >
                    {verifyPhoneMutation.isPending ? "Verifying..." : "Verify SMS"}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Profile Completion Meter */}
          <Card className="border-purple-100/90 shadow-sm overflow-hidden bg-gradient-to-r from-purple-50/50 via-white to-violet-50/40">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600 text-white font-bold text-xs shadow-sm">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-bold text-slate-900">
                      Profile Completion Momentum
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Comprehensive member profiles unlock partner perks and high-trust collaborations.
                    </CardDescription>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-black text-purple-700">{completionPercentage}%</span>
                  <span className="block text-[10px] font-medium text-slate-400">Complete</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Progress value={completionPercentage} className="h-2.5 bg-purple-100" />

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 text-[11px]">
                <div
                  className={`flex items-center gap-1.5 p-2 rounded-xl ${
                    formData.fullName ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">Full Name</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 p-2 rounded-xl ${
                    formData.avatarUrl ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">Photograph</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 p-2 rounded-xl ${
                    formData.phone ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">Phone</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 p-2 rounded-xl ${
                    formData.bio ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">Biography</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 p-2 rounded-xl ${
                    formData.skills.length > 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-50 text-slate-400"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">Skills & Interests</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Main Content: Edit Form vs View Showcase */}
          {isEditing ? (
            /* EDIT FORM VIEW */
            <div className="space-y-6 rounded-2xl border border-purple-100 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-purple-50 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Edit3 className="h-4 w-4 text-purple-600" />
                  <span>Edit Permitted Profile Information</span>
                </h3>
                <span className="text-xs text-slate-400">All fields save to database securely</span>
              </div>

              {/* 1. Basic Personal Info */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700">
                  1. Personal & Identity Details
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Full Name</Label>
                    <Input
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      placeholder="e.g. Dr. Olawale Adeleke"
                      className="mt-1.5 rounded-xl border-slate-200"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Location</Label>
                    <Input
                      value={formData.location}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, location: e.target.value }))
                      }
                      placeholder="e.g. Lagos, Nigeria"
                      className="mt-1.5 rounded-xl border-slate-200"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Phone Number</Label>
                    <Input
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="+234 801 234 5678"
                      className="mt-1.5 rounded-xl border-slate-200"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Education / Degree</Label>
                    <Input
                      value={formData.education}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, education: e.target.value }))
                      }
                      placeholder="e.g. B.Sc. Computer Engineering, UNILAG"
                      className="mt-1.5 rounded-xl border-slate-200"
                    />
                  </div>
                </div>

                {/* Profile Photograph Preset Picker & URL Input */}
                <div className="pt-2">
                  <Label className="text-xs font-semibold text-slate-700">
                    Profile Photograph (Image URL or Choose Preset)
                  </Label>
                  <div className="mt-1.5 flex gap-2">
                    <Input
                      value={formData.avatarUrl}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, avatarUrl: e.target.value }))
                      }
                      placeholder="https://example.com/avatar.jpg"
                      className="rounded-xl border-slate-200"
                    />
                  </div>

                  <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[11px] text-slate-400 shrink-0">Quick presets:</span>
                    {AVATAR_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, avatarUrl: preset }))
                        }
                        className={`h-9 w-9 shrink-0 rounded-xl overflow-hidden border-2 transition ${
                          formData.avatarUrl === preset
                            ? "border-purple-600 ring-2 ring-purple-200"
                            : "border-slate-200 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={preset} alt="preset" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Biography / Builder Narrative
                  </Label>
                  <Textarea
                    rows={3}
                    value={formData.bio}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, bio: e.target.value }))
                    }
                    placeholder="Tell other builders about your background, projects you're building, and what you're passionate about..."
                    className="mt-1.5 rounded-xl border-slate-200"
                  />
                </div>
              </div>

              {/* 2. Professional & Business Context */}
              <div className="space-y-4 pt-4 border-t border-purple-50">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700">
                  2. Professional & Business Information
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Occupation / Current Role
                    </Label>
                    <Input
                      value={formData.occupation}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, occupation: e.target.value }))
                      }
                      placeholder="e.g. Founder & Automation Architect"
                      className="mt-1.5 rounded-xl border-slate-200"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Business or Venture Name
                    </Label>
                    <Input
                      value={formData.businessName}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, businessName: e.target.value }))
                      }
                      placeholder="e.g. Apex AI Systems"
                      className="mt-1.5 rounded-xl border-slate-200"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Business Stage</Label>
                    <select
                      value={formData.businessStage}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, businessStage: e.target.value }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                    >
                      {BUSINESS_STAGES.map((stg) => (
                        <option key={stg} value={stg}>
                          {stg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Learning Focus</Label>
                    <select
                      value={formData.learningGoals}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, learningGoals: e.target.value }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                    >
                      <option value="Building & Deploying AI Agents">
                        Building & Deploying AI Agents
                      </option>
                      <option value="Utility Machines & Physical Operations">
                        Utility Machines & Physical Operations
                      </option>
                      <option value="B2B & B2C Sales, Funnels & Marketing">
                        B2B & B2C Sales, Funnels & Marketing
                      </option>
                      <option value="Business Automation & Workflow Systems">
                        Business Automation & Workflow Systems
                      </option>
                      <option value="Practical AI Tools for Daily Work">
                        Practical AI Tools for Daily Work
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Primary Business Challenge to Solve
                  </Label>
                  <Input
                    value={formData.businessChallenges}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        businessChallenges: e.target.value,
                      }))
                    }
                    placeholder="e.g. Automated reconciliation of multi-channel Paystack payments"
                    className="mt-1.5 rounded-xl border-slate-200"
                  />
                </div>
              </div>

              {/* 3. Skills & Professional Interests */}
              <div className="space-y-4 pt-4 border-t border-purple-50">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700">
                  3. Skills & Technology Stack
                </h4>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Active Skills</Label>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {formData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-800"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="hover:text-purple-950"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <div className="mt-2 flex gap-2">
                    <Input
                      value={customSkillInput}
                      onChange={(e) => setCustomSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill(customSkillInput);
                        }
                      }}
                      placeholder="Type a skill and press Enter..."
                      className="rounded-xl border-slate-200 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleAddSkill(customSkillInput)}
                      className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add
                    </Button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-400">Popular:</span>
                    {POPULAR_SKILLS.map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => handleAddSkill(sk)}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-medium transition ${
                          formData.skills.includes(sk)
                            ? "bg-purple-200 text-purple-900"
                            : "bg-slate-100 text-slate-600 hover:bg-purple-50 hover:text-purple-700"
                        }`}
                      >
                        + {sk}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Label className="text-xs font-semibold text-slate-700">
                    Professional & Ecosystem Interests
                  </Label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {POPULAR_INTERESTS.map((interest) => {
                      const selected = formData.interests.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => handleToggleInterest(interest)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer border ${
                            selected
                              ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:border-purple-300"
                          }`}
                        >
                          {selected ? "✓ " : "+ "}
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-purple-50">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={handleSave}
                  className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-md shadow-purple-500/20 px-6"
                >
                  {saveMutation.isPending ? "Saving..." : "Save Profile Details"}
                </Button>
              </div>
            </div>
          ) : (
            /* VIEW PROFILE SHOWCASE */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Biography & Background */}
              <div className="md:col-span-2 space-y-6">
                {/* Biography Card */}
                <Card className="border-slate-200/80 shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <User className="h-4 w-4 text-purple-600" />
                      <span>Biography & Narrative</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                      {formData.bio}
                    </p>
                  </CardContent>
                </Card>

                {/* Professional Interests */}
                <Card className="border-slate-200/80 shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-cyan-600" />
                      <span>Professional Interests</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {formData.interests.map((interest) => (
                        <span
                          key={interest}
                          className="rounded-xl bg-purple-50 text-purple-800 border border-purple-200/60 px-3 py-1.5 text-xs font-semibold"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Skills Grid */}
                <Card className="border-slate-200/80 shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-purple-600" />
                      <span>Skills & Core Competencies</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {formData.skills.map((skill) => (
                        <Badge
                          key={skill}
                          variant="secondary"
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium px-3 py-1 text-xs rounded-xl"
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Business & Academic Info */}
              <div className="space-y-6">
                {/* Business Information Card */}
                <Card className="border-slate-200/80 shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Building className="h-4 w-4 text-purple-600" />
                      <span>Business Information</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3.5 text-xs">
                    <div>
                      <div className="text-slate-400 font-medium">Venture / Company</div>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {formData.businessName || "Independent Founder"}
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 font-medium">Current Stage</div>
                      <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] font-bold mt-1">
                        {formData.businessStage}
                      </Badge>
                    </div>

                    <div>
                      <div className="text-slate-400 font-medium">Core Challenge / Goal</div>
                      <div className="text-slate-700 leading-relaxed mt-0.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        {formData.businessChallenges}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Education & Academic Credentials */}
                <Card className="border-slate-200/80 shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-purple-600" />
                      <span>Education & Background</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="font-semibold text-slate-800 text-sm">
                      {formData.education}
                    </div>
                    <p className="text-slate-500 leading-relaxed">
                      Verified member qualifications recorded in the community directory.
                    </p>
                  </CardContent>
                </Card>

                {/* Membership Tier & Digital Passport Card */}
                <Card className="border-purple-200 bg-gradient-to-br from-purple-900 via-indigo-900 to-[#120726] text-white shadow-md">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-purple-200 uppercase tracking-wider">
                        Ecosystem Passport
                      </span>
                      <RoxIdEmblem className="h-5 w-5" glowing />
                    </div>

                    <div>
                      <div className="text-lg font-black tracking-tight text-white">
                        {formData.fullName}
                      </div>
                      <div className="text-xs font-mono text-cyan-300 tracking-wider">
                        {roxId}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                      <span className="text-purple-300">Active Tier:</span>
                      <MembershipTierBadge tier={user?.membershipTier} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
