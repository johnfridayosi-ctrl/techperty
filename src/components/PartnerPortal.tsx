"use client";

import { useState, useEffect, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Activity,
  AlertCircle,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Headphones,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
  Zap,
  Lock,
  LogIn,
  UserPlus,
} from "lucide-react";
import Image from "next/image";
import {
  getMyPartnerProfile,
  registerPartner,
  signUpAsPartner,
  signInAsPartner,
  updatePartnerProfile,
  createPartnerOffer,
  updatePartnerOffer,
  deletePartnerOffer,
  getPartnerAnalytics,
  verifyVoucherForRedemption,
  confirmVoucherRedemption,
  submitPartnerSupportTicket,
  getPartnerSupportTickets,
} from "@/actions/partners";
import {
  PARTNER_CATEGORIES,
  BENEFIT_TYPES,
} from "@/lib/partner-constants";
import { RecaptchaWidget, RECAPTCHA_SITE_KEY } from "@/components/RecaptchaWidget";

interface PartnerPortalProps {
  user: any;
  demoMode?: boolean;
}

export function PartnerPortal({ user, demoMode = false }: PartnerPortalProps) {
  const [partner, setPartner] = useState<any | null>(null);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "scan" | "offers" | "profile" | "redemptions" | "support">("overview");

  // Partner Portal Auth States (Direct Sign Up & Sign In at /partners)
  const [authMode, setAuthMode] = useState<"signup" | "signin">("signup");
  const [signupName, setSignupName] = useState(user?.name || "");
  const [signupEmail, setSignupEmail] = useState(user?.email || "");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupBusinessName, setSignupBusinessName] = useState("");
  const [signupCategory, setSignupCategory] = useState("technology");
  const [signupLocation, setSignupLocation] = useState("");
  const [signupCity, setSignupCity] = useState("Lagos");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupWebsite, setSignupWebsite] = useState("");
  const [signupDescription, setSignupDescription] = useState("");
  const [isSigningUp, setIsSigningUp] = useState(false);

  const [signinEmail, setSigninEmail] = useState("");
  const [signinPassword, setSigninPassword] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaReset, setRecaptchaReset] = useState(0);

  // Scanner State
  const [scannerInputCode, setScannerInputCode] = useState("");
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [redemptionNotes, setRedemptionNotes] = useState("");
  const [confirmingRedemption, setConfirmingRedemption] = useState(false);

  // Create/Edit Offer Modal
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<any | null>(null);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [offerBenefitType, setOfferBenefitType] = useState("percentage_discount");
  const [offerDiscountValue, setOfferDiscountValue] = useState("20% Off");
  const [offerOriginalPrice, setOfferOriginalPrice] = useState("");
  const [offerDiscountedPrice, setOfferDiscountedPrice] = useState("");
  const [offerEligibilityTier, setOfferEligibilityTier] = useState("all");
  const [offerTerms, setOfferTerms] = useState("");
  const [offerMaxTotal, setOfferMaxTotal] = useState("100");
  const [offerMaxPerUser, setOfferMaxPerUser] = useState("1");
  const [savingOffer, setSavingOffer] = useState(false);

  // Profile Edit State
  const [profileName, setProfileName] = useState("");
  const [profileCategory, setProfileCategory] = useState("gyms");
  const [profileLocation, setProfileLocation] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileWebsite, setProfileWebsite] = useState("");
  const [profileHours, setProfileHours] = useState("");
  const [profileDescription, setProfileDescription] = useState("");
  const [profileTerms, setProfileTerms] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Support Ticket State
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("general");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketPriority, setTicketPriority] = useState("medium");
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Load Partner Profile & Analytics
  const loadPartnerData = async () => {
    setLoading(true);
    try {
      const p = await getMyPartnerProfile();
      setPartner(p);
      if (p) {
        setProfileName(p.businessName);
        setProfileCategory(p.category);
        setProfileLocation(p.location);
        setProfilePhone(p.phone);
        setProfileEmail(p.email);
        setProfileWebsite(p.websiteUrl || "");
        setProfileHours(p.operatingHours || "");
        setProfileDescription(p.description);
        setProfileTerms(p.termsAndConditions || "");

        const a = await getPartnerAnalytics(p.id);
        setAnalytics(a);

        const t = await getPartnerSupportTickets(p.id);
        setTickets(t || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartnerData();
  }, []);

  useEffect(() => {
    if (user) {
      if (!signupName && user.name) setSignupName(user.name);
      if (!signupEmail && user.email) setSignupEmail(user.email);
    }
  }, [user]);

  // Handle Direct Partner Signup
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectivePassword = signupPassword.trim() || (user ? "SESSION_AUTH" : "");
    if (!signupName.trim() || !signupEmail.trim() || !signupBusinessName.trim() || !signupPhone.trim()) {
      toast.error("Please fill in Contact Name, Business Email, Business Name, and Phone.");
      return;
    }
    if (!user && (!effectivePassword || effectivePassword.length < 6)) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      toast.error("Please complete the reCAPTCHA verification.");
      return;
    }

    setIsSigningUp(true);
    try {
      let res: any = null;
      try {
        const apiRes = await fetch("/api/partners", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "signup",
            name: signupName.trim(),
            email: signupEmail.trim(),
            password: effectivePassword,
            businessName: signupBusinessName.trim(),
            category: signupCategory,
            location: signupLocation.trim() || "Nigeria",
            city: signupCity.trim() || "Lagos",
            phone: signupPhone.trim(),
            websiteUrl: signupWebsite.trim() || undefined,
            description: signupDescription.trim() || "Official ecosystem partner offering verified community member benefits.",
            recaptchaToken,
          }),
        });
        res = await apiRes.json();
      } catch (fetchErr) {
        console.warn("API route fallback to server action:", fetchErr);
        res = await signUpAsPartner({
          name: signupName.trim(),
          email: signupEmail.trim(),
          password: effectivePassword,
          businessName: signupBusinessName.trim(),
          category: signupCategory,
          location: signupLocation.trim() || "Nigeria",
          city: signupCity.trim() || "Lagos",
          phone: signupPhone.trim(),
          websiteUrl: signupWebsite.trim() || undefined,
          description: signupDescription.trim() || "Official ecosystem partner offering verified community member benefits.",
        });
      }

      if (res && res.success && res.partner) {
        toast.success(res.message);
        if (res.token && typeof document !== "undefined") {
          document.cookie = `app_session_id=${res.token}; path=/; max-age=31536000; SameSite=Lax`;
          localStorage.setItem("app_session_id", res.token);
        }
        if (res.user && typeof window !== "undefined") {
          localStorage.setItem("rox_user", JSON.stringify(res.user));
        }
        setPartner(res.partner);
        await loadPartnerData();
      } else {
        setRecaptchaReset((n) => n + 1);
        toast.error(res?.error || "Failed to create partner account.");
      }
    } catch (err: any) {
      if (err?.message?.includes("failed-to-find-server-action") || err?.message?.includes("was not found")) {
        toast.error("A new version was deployed! Refreshing to load latest updates...");
        setTimeout(() => window.location.reload(), 1000);
      } else {
        toast.error(err.message || "Sign up error occurred.");
      }
    } finally {
      setIsSigningUp(false);
    }
  };

  // Handle Direct Partner Signin
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signinEmail.trim() || !signinPassword.trim()) {
      toast.error("Please enter both email and password.");
      return;
    }

    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      toast.error("Please complete the reCAPTCHA verification.");
      return;
    }

    setIsSigningIn(true);
    try {
      let res: any = null;
      try {
        const apiRes = await fetch("/api/partners", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "signin",
            email: signinEmail.trim(),
            password: signinPassword,
            recaptchaToken,
          }),
        });
        res = await apiRes.json();
      } catch (fetchErr) {
        console.warn("API route fallback to server action:", fetchErr);
        res = await signInAsPartner({
          email: signinEmail.trim(),
          password: signinPassword,
        });
      }

      if (res && res.success) {
        toast.success(res.message || "Signed in successfully!");
        if (res.token && typeof document !== "undefined") {
          document.cookie = `app_session_id=${res.token}; path=/; max-age=31536000; SameSite=Lax`;
          localStorage.setItem("app_session_id", res.token);
        }
        if (res.user && typeof window !== "undefined") {
          localStorage.setItem("rox_user", JSON.stringify(res.user));
        }
        if (res.partner) {
          setPartner(res.partner);
        }
        await loadPartnerData();
      } else {
        setRecaptchaReset((n) => n + 1);
        toast.error(res?.error || "Invalid sign in credentials.");
      }
    } catch (err: any) {
      if (err?.message?.includes("failed-to-find-server-action") || err?.message?.includes("was not found")) {
        toast.error("A new version was deployed! Refreshing to load latest updates...");
        setTimeout(() => window.location.reload(), 1000);
      } else {
        toast.error(err.message || "Sign in error occurred.");
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  // QR / Code Verification
  const handleVerifyCode = async (codeToVerify?: string) => {
    const code = (codeToVerify || scannerInputCode).trim().toUpperCase();
    if (!code) {
      toast.error("Please enter or scan a voucher code.");
      return;
    }

    setVerifyingCode(true);
    setVerificationResult(null);
    try {
      const res = await verifyVoucherForRedemption(code);
      setVerificationResult(res);
      if (res.isValid) {
        toast.success("Voucher verified! Member is eligible.");
      } else {
        toast.error(res.error || "Invalid voucher code.");
      }
    } catch (err: any) {
      toast.error(err.message || "Verification request failed.");
    } finally {
      setVerifyingCode(false);
    }
  };

  // Confirm Redemption
  const handleConfirmRedemption = async () => {
    if (!verificationResult || !verificationResult.redemption) return;
    setConfirmingRedemption(true);
    try {
      const res = await confirmVoucherRedemption({
        voucherCode: verificationResult.redemption.voucherCode,
        notes: redemptionNotes,
      });

      if (res.success) {
        toast.success(res.message);
        setVerificationResult(null);
        setScannerInputCode("");
        setRedemptionNotes("");
        loadPartnerData();
      } else {
        toast.error(res.error || "Redemption could not be completed.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to confirm redemption.");
    } finally {
      setConfirmingRedemption(false);
    }
  };

  // Open Offer Modal
  const openNewOfferModal = () => {
    setEditingOffer(null);
    setOfferTitle("");
    setOfferDescription("");
    setOfferBenefitType("percentage_discount");
    setOfferDiscountValue("20% Off");
    setOfferOriginalPrice("");
    setOfferDiscountedPrice("");
    setOfferEligibilityTier("all");
    setOfferTerms("");
    setOfferMaxTotal("100");
    setOfferMaxPerUser("1");
    setOfferModalOpen(true);
  };

  const openEditOfferModal = (offer: any) => {
    setEditingOffer(offer);
    setOfferTitle(offer.title);
    setOfferDescription(offer.description);
    setOfferBenefitType(offer.benefitType);
    setOfferDiscountValue(offer.discountValue);
    setOfferOriginalPrice(offer.originalPrice ? String(offer.originalPrice) : "");
    setOfferDiscountedPrice(offer.discountedPrice ? String(offer.discountedPrice) : "");
    setOfferEligibilityTier(offer.eligibilityTier);
    setOfferTerms(offer.terms || "");
    setOfferMaxTotal(String(offer.maxRedemptionsTotal || 100));
    setOfferMaxPerUser(String(offer.maxRedemptionsPerUser || 1));
    setOfferModalOpen(true);
  };

  // Save Offer
  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner) return;
    setSavingOffer(true);
    try {
      if (editingOffer) {
        const res = await updatePartnerOffer(editingOffer.id, {
          title: offerTitle,
          description: offerDescription,
          benefitType: offerBenefitType,
          discountValue: offerDiscountValue,
          originalPrice: offerOriginalPrice ? Number(offerOriginalPrice) : undefined,
          discountedPrice: offerDiscountedPrice ? Number(offerDiscountedPrice) : undefined,
          eligibilityTier: offerEligibilityTier,
          terms: offerTerms,
          maxRedemptionsTotal: Number(offerMaxTotal),
          maxRedemptionsPerUser: Number(offerMaxPerUser),
        });
        if (res.success) {
          toast.success(res.message);
          setOfferModalOpen(false);
          loadPartnerData();
        } else {
          toast.error(res.error);
        }
      } else {
        const res = await createPartnerOffer(partner.id, {
          title: offerTitle,
          description: offerDescription,
          benefitType: offerBenefitType,
          discountValue: offerDiscountValue,
          originalPrice: offerOriginalPrice ? Number(offerOriginalPrice) : undefined,
          discountedPrice: offerDiscountedPrice ? Number(offerDiscountedPrice) : undefined,
          eligibilityTier: offerEligibilityTier,
          terms: offerTerms,
          maxRedemptionsTotal: Number(offerMaxTotal),
          maxRedemptionsPerUser: Number(offerMaxPerUser),
        });
        if (res.success) {
          toast.success(res.message);
          setOfferModalOpen(false);
          loadPartnerData();
        } else {
          toast.error(res.error);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to save offer.");
    } finally {
      setSavingOffer(false);
    }
  };

  // Toggle Offer Active
  const handleToggleOfferActive = async (offer: any) => {
    try {
      const res = await updatePartnerOffer(offer.id, { isActive: !offer.isActive });
      if (res.success) {
        toast.success(offer.isActive ? "Offer paused." : "Offer activated!");
        loadPartnerData();
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Delete Offer
  const handleDeleteOffer = async (offerId: number) => {
    if (!confirm("Are you sure you want to remove this offer?")) return;
    try {
      const res = await deletePartnerOffer(offerId);
      if (res.success) {
        toast.success(res.message);
        loadPartnerData();
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Save Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner) return;
    setSavingProfile(true);
    try {
      const res = await updatePartnerProfile(partner.id, {
        businessName: profileName,
        category: profileCategory,
        location: profileLocation,
        phone: profilePhone,
        email: profileEmail,
        websiteUrl: profileWebsite,
        operatingHours: profileHours,
        description: profileDescription,
        termsAndConditions: profileTerms,
      });
      if (res.success) {
        toast.success(res.message);
        loadPartnerData();
      } else {
        toast.error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // Submit Support Ticket
  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner) return;
    setSubmittingTicket(true);
    try {
      const res = await submitPartnerSupportTicket(partner.id, {
        subject: ticketSubject,
        category: ticketCategory,
        message: ticketMessage,
        priority: ticketPriority,
      });
      if (res.success) {
        toast.success(res.message);
        setTicketSubject("");
        setTicketMessage("");
        const t = await getPartnerSupportTickets(partner.id);
        setTickets(t || []);
      } else {
        toast.error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit ticket.");
    } finally {
      setSubmittingTicket(false);
    }
  };

  // Download Redemptions CSV Report
  const handleDownloadCsv = () => {
    if (!analytics?.recentRedemptions || analytics.recentRedemptions.length === 0) {
      toast.error("No redemption records available to export.");
      return;
    }

    const headers = ["Redemption ID", "Voucher Code", "Member Name", "Member Email", "ROX ID", "Offer Title", "Discount Value", "Savings (NGN)", "Status", "Date"];
    const rows = analytics.recentRedemptions.map((r: any) => [
      r.id,
      r.voucherCode,
      `"${r.user?.name || "Member"}"`,
      r.user?.email || "",
      r.user?.referralCode || `ROX-${r.userId}`,
      `"${r.offer?.title || ""}"`,
      `"${r.offer?.discountValue || ""}"`,
      r.savingsAmount || 0,
      r.status,
      new Date(r.createdAt).toISOString(),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e: any[]) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rox-partner-redemptions-${partner?.slug || "report"}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV report downloaded successfully!");
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="h-8 w-8 mx-auto animate-spin text-purple-600 mb-3" />
        <p className="text-sm font-semibold text-slate-600">Loading Partner Dashboard...</p>
      </div>
    );
  }

  // If user is not yet a registered partner, show Sign Up or Sign In portal
  if (!partner) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-8">
        {/* Rox Tech Brand Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/90 border border-purple-200 shadow-xs">
            <div className="h-5 w-5 rounded-md bg-white p-0.5 border border-slate-200 flex items-center justify-center">
              <Image src="/rox-tech-logo.png" alt="Rox Tech" width={16} height={16} className="object-contain" />
            </div>
            <span className="text-xs font-extrabold tracking-wider text-purple-900 uppercase">
              Rox Tech Partner Network
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Partner Portal & Merchant Terminal
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Connect directly with high-growth technology founders, developers, and builders. Publish member-only perks,
            accept QR passes at your counter, and gain valuable customer acquisition analytics.
          </p>

          {/* Mode Switcher Tabs */}
          <div className="inline-flex p-1 rounded-2xl bg-slate-200/80 max-w-md w-full mt-2">
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                authMode === "signup"
                  ? "bg-white text-purple-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserPlus className="h-4 w-4 text-purple-700" />
              <span>Sign Up as Partner</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("signin")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                authMode === "signin"
                  ? "bg-white text-purple-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LogIn className="h-4 w-4 text-cyan-600" />
              <span>Merchant Sign In</span>
            </button>
          </div>
        </div>

        {/* Form Container */}
        <Card className="rounded-3xl border-slate-200/90 shadow-xl bg-white p-7 sm:p-9">
          {authMode === "signup" ? (
            <form onSubmit={handleSignUp} className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">Register Your Business</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Create your partner profile to start offering exclusive privileges to verified Rox Tech members.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                {/* Account Details */}
                <div>
                  <label className="font-bold text-slate-800">Contact / Manager Name *</label>
                  <Input
                    required
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="e.g. Chukwudi Okonkwo"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800">Business Email Address *</label>
                  <Input
                    required
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="manager@yourbusiness.com"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                {!user ? (
                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-800">Account Password (Min 6 chars) *</label>
                    <Input
                      required
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="mt-1.5 h-11 rounded-xl text-xs"
                    />
                  </div>
                ) : (
                  <div className="sm:col-span-2 rounded-2xl bg-purple-50/80 border border-purple-200/90 p-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-purple-950 uppercase tracking-wider block">
                        Linked Member Account
                      </span>
                      <span className="text-xs text-purple-800 font-medium">
                        {user.name || "Member"} ({user.email})
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Logged In
                    </span>
                  </div>
                )}

                {/* Business Details */}
                <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                  <label className="font-bold text-slate-800 text-sm">Business / Merchant Brand Name *</label>
                  <Input
                    required
                    value={signupBusinessName}
                    onChange={(e) => setSignupBusinessName(e.target.value)}
                    placeholder="e.g. Apex Cloud Solutions / PulseFit Arena"
                    className="mt-1.5 h-11 rounded-xl text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800">Primary Industry Category *</label>
                  <select
                    value={signupCategory}
                    onChange={(e) => setSignupCategory(e.target.value)}
                    className="w-full mt-1.5 h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none"
                  >
                    {PARTNER_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-800">Operating City / Region *</label>
                  <Input
                    required
                    value={signupCity}
                    onChange={(e) => setSignupCity(e.target.value)}
                    placeholder="e.g. Lagos, Abuja, Port Harcourt, Remote"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-800">Physical Venue Address / Location *</label>
                  <Input
                    required
                    value={signupLocation}
                    onChange={(e) => setSignupLocation(e.target.value)}
                    placeholder="e.g. 14 Admiralty Way, Lekki Phase 1, Lagos"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800">Direct Contact Phone *</label>
                  <Input
                    required
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800">Website or Social Link</label>
                  <Input
                    value={signupWebsite}
                    onChange={(e) => setSignupWebsite(e.target.value)}
                    placeholder="https://yourbusiness.com"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-800">Business Bio & Perk Overview *</label>
                  <Textarea
                    required
                    value={signupDescription}
                    onChange={(e) => setSignupDescription(e.target.value)}
                    placeholder="Describe your company, facilities, services, and the exclusive member privileges you offer..."
                    rows={4}
                    className="mt-1.5 rounded-xl text-xs"
                  />
                </div>
              </div>

              <RecaptchaWidget onVerify={setRecaptchaToken} resetSignal={recaptchaReset} />

              <Button
                type="submit"
                disabled={isSigningUp}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-purple-700 via-[#1e0e38] to-slate-900 text-white hover:from-purple-800 hover:to-slate-950 font-bold shadow-lg shadow-purple-900/20 text-sm cursor-pointer"
              >
                {isSigningUp ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Creating Partner Account...</span>
                  </span>
                ) : (
                  <span>Complete Partner Registration & Open Terminal →</span>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSignIn} className="space-y-6 max-w-md mx-auto py-4">
              <div className="text-center space-y-1">
                <div className="h-12 w-12 rounded-2xl bg-purple-100 text-purple-700 mx-auto flex items-center justify-center mb-2">
                  <Lock className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Merchant Terminal Sign In</h2>
                <p className="text-xs text-slate-500">
                  Enter your business credentials to open your terminal scanner and manage offers.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-800">Business Email</label>
                  <Input
                    required
                    type="email"
                    value={signinEmail}
                    onChange={(e) => setSigninEmail(e.target.value)}
                    placeholder="manager@yourbusiness.com"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800">Password</label>
                  <Input
                    required
                    type="password"
                    value={signinPassword}
                    onChange={(e) => setSigninPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="mt-1.5 h-11 rounded-xl text-xs"
                  />
                </div>
              </div>

              <RecaptchaWidget onVerify={setRecaptchaToken} resetSignal={recaptchaReset} />

              <Button
                type="submit"
                disabled={isSigningIn}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-purple-700 to-slate-900 text-white hover:from-purple-800 hover:to-slate-950 font-bold shadow-lg shadow-purple-900/20 text-sm cursor-pointer"
              >
                {isSigningIn ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </span>
                ) : (
                  <span>Sign In to Partner Portal →</span>
                )}
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setAuthMode("signup")}
                  className="text-xs text-purple-700 hover:underline font-semibold"
                >
                  Don't have a partner account yet? Sign up as a partner
                </button>
              </div>
            </form>
          )}
        </Card>
      </div>
    );
  }

  // Active Partner Dashboard
  return (
    <div className="space-y-8">
      {/* Top Banner & Quick Stats */}
      <div className="rounded-3xl border border-purple-200/80 bg-gradient-to-br from-[#1d0d38] via-[#2a1352] to-[#120726] p-7 md:p-9 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            {/* Official Rox Tech Logo Container */}
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/95 p-1.5 shadow-sm border border-slate-200/90">
              <Image src="/rox-tech-logo.png" alt="Rox Tech" width={36} height={36} className="object-contain" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <Badge className="bg-white/10 text-cyan-300 border-white/20 uppercase tracking-widest text-xs font-semibold px-2 py-0.5">
                  {partner.verificationStatus} Partner
                </Badge>
                <span className="text-xs text-purple-200 font-medium capitalize">
                  • {partner.category.replace(/_/g, " ")}
                </span>
              </div>
              <h1 className="text-3xl font-extrabold text-white">{partner.businessName}</h1>
              <div className="flex items-center gap-3 text-xs text-purple-200/80">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-purple-400" />
                  {partner.location}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {(partner?.rating ?? 5.0).toFixed(1)} rating ({partner?.totalReviews ?? 0} reviews)
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => setActiveTab("scan")}
              className="bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/20 gap-2 h-11 px-5 rounded-xl cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
              Scan Member QR Pass
            </Button>
            <Button
              onClick={openNewOfferModal}
              variant="outline"
              className="border-purple-300/40 bg-white/10 text-white hover:bg-white/20 hover:text-white rounded-xl h-11 gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-cyan-300" />
              Create New Offer
            </Button>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto border-t border-purple-400/20 pt-4 scrollbar-none">
          {[
            { id: "overview", label: "Overview & Analytics", icon: LayoutDashboard },
            { id: "scan", label: "QR Redemption Scanner", icon: QrCode },
            { id: "offers", label: `Manage Offers (${partner.offers?.length || 0})`, icon: Tag },
            { id: "profile", label: "Business Profile", icon: Building2 },
            { id: "redemptions", label: "Redemptions Audit", icon: FileSpreadsheet },
            { id: "support", label: "Partner Support", icon: Headphones },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? "bg-white text-slate-900 shadow-md"
                    : "text-purple-200 hover:text-white hover:bg-white/10"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-purple-700" : "text-purple-300"}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="rounded-2xl border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Total Redemptions</span>
                <Users className="h-4 w-4 text-purple-600" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics?.totalRedemptions || 0}
              </div>
              <p className="mt-1 text-xs text-slate-500">Verified member claims redeemed</p>
            </Card>

            <Card className="rounded-2xl border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Unique Customers</span>
                <UserCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-emerald-700">
                {analytics?.uniqueMembersCount || 0}
              </div>
              <p className="mt-1 text-xs text-slate-500">Unique community tech builders served</p>
            </Card>

            <Card className="rounded-2xl border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Discount Value Granted</span>
                <TrendingUp className="h-4 w-4 text-cyan-600" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-cyan-700">
                ₦{(analytics?.totalSavingsGranted || 0).toLocaleString()}
              </div>
              <p className="mt-1 text-xs text-slate-500">Total customer savings provided</p>
            </Card>

            <Card className="rounded-2xl border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Partner Rating</span>
                <Star className="h-4 w-4 text-amber-500 fill-current" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-amber-600">
                {(partner?.rating ?? 5.0).toFixed(1)} / 5.0
              </div>
              <p className="mt-1 text-xs text-slate-500">Based on {partner?.totalReviews ?? 0} member reviews</p>
            </Card>
          </div>

          {/* Quick Scanner Action Callout */}
          <Card className="rounded-3xl border-purple-200 bg-purple-50/70 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-700 text-white shadow-md">
                <QrCode className="h-6 w-6 text-cyan-300" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Member At Your Front Counter?</h3>
                <p className="text-xs text-slate-600">Scan or verify their voucher code instantly to validate eligibility and record redemption.</p>
              </div>
            </div>
            <Button
              onClick={() => setActiveTab("scan")}
              className="bg-[#1d0d38] text-white hover:bg-slate-900 rounded-xl text-xs font-semibold px-5 h-10 shrink-0"
            >
              Open QR Scanner Desk →
            </Button>
          </Card>
        </div>
      )}

      {/* TAB 2: QR SCANNER & REDEMPTION ENGINE */}
      {activeTab === "scan" && (
        <div className="max-w-2xl mx-auto space-y-6">
          <Card className="rounded-3xl border-slate-200 shadow-xl bg-white p-7 sm:p-9 text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
              <QrCode className="h-8 w-8 text-purple-900" />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-900">Partner QR Redemption Terminal</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Scan the member's digital pass or enter their unique voucher code (e.g. <code>ROX-PTN-8F12A</code>).
              </p>
            </div>

            <div className="flex gap-2">
              <Input
                value={scannerInputCode}
                onChange={(e) => setScannerInputCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => { if (e.key === "Enter") handleVerifyCode(); }}
                placeholder="Enter voucher code (e.g. ROX-PTN-4E9D2A)"
                className="font-mono text-center tracking-widest text-lg h-12 rounded-xl uppercase font-bold"
              />
              <Button
                onClick={() => handleVerifyCode()}
                disabled={verifyingCode}
                className="h-12 px-6 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold cursor-pointer"
              >
                {verifyingCode ? "Verifying..." : "Verify Pass"}
              </Button>
            </div>

            {/* Verification Result Card */}
            {verificationResult && (
              <div
                className={`text-left rounded-2xl p-6 border transition-all ${
                  verificationResult.isValid
                    ? "bg-emerald-50/70 border-emerald-300"
                    : verificationResult.isAlreadyRedeemed
                    ? "bg-rose-50/90 border-rose-300"
                    : "bg-amber-50 border-amber-300"
                }`}
              >
                {verificationResult.isValid ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <span>Eligible Member & Valid Voucher</span>
                      </div>
                      <Badge className="bg-emerald-600 text-white font-mono text-xs">
                        {verificationResult.redemption.voucherCode}
                      </Badge>
                    </div>

                    {/* Member Details */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500">Member Name:</span>
                        <div className="font-bold text-slate-900 text-sm">{verificationResult.member.name}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Membership Tier:</span>
                        <div className="font-bold text-purple-900 uppercase">{verificationResult.member.membershipTier}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Unique ROX ID:</span>
                        <div className="font-mono font-bold text-slate-900">{verificationResult.member.roxId}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Selected Benefit:</span>
                        <div className="font-bold text-emerald-800">{verificationResult.offer.title}</div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white p-3.5 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-500">Discount to Apply:</span>
                        <div className="text-lg font-extrabold text-emerald-700">
                          {verificationResult.offer.discountValue}
                        </div>
                      </div>
                      {verificationResult.offer.discountedPrice !== null && verificationResult.offer.discountedPrice !== undefined && (
                        <div className="text-right">
                          <span className="text-xs text-slate-500">Member Net Payable:</span>
                          <div className="text-lg font-extrabold text-slate-900">
                            ₦{(Number(verificationResult.offer.discountedPrice) || 0).toLocaleString()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700">Optional Staff Notes (e.g. Receipt # / Table #)</label>
                      <Input
                        value={redemptionNotes}
                        onChange={(e) => setRedemptionNotes(e.target.value)}
                        placeholder="Receipt #10492 / Table 4"
                        className="mt-1 h-9 rounded-xl text-xs bg-white"
                      />
                    </div>

                    <Button
                      onClick={handleConfirmRedemption}
                      disabled={confirmingRedemption}
                      className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/20 cursor-pointer"
                    >
                      {confirmingRedemption ? (
                        "Recording Redemption..."
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" /> Confirm & Record Redemption
                        </span>
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                      <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
                      <span>Redemption Rejected</span>
                    </div>
                    <p className="text-xs text-rose-800 leading-relaxed font-medium">
                      {verificationResult.error}
                    </p>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: MANAGE OFFERS */}
      {activeTab === "offers" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Your Active Community Offers</h2>
              <p className="text-xs text-slate-500">Offers published here appear instantly in the community Partner Directory.</p>
            </div>
            <Button onClick={openNewOfferModal} className="bg-purple-700 text-white rounded-xl text-xs gap-1.5 font-bold">
              <Plus className="h-4 w-4" />
              Create Offer
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partner.offers && partner.offers.length > 0 ? (
              partner.offers.map((offer: any) => (
                <Card key={offer.id} className="rounded-2xl border-slate-200 bg-white p-5 space-y-3 shadow-sm hover:border-purple-300 transition">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{offer.title}</span>
                        <Badge
                          variant={offer.isActive ? "default" : "secondary"}
                          className={`text-xs font-semibold px-2 py-0.5 ${offer.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}
                        >
                          {offer.isActive ? "Active" : "Paused"}
                        </Badge>
                      </div>
                      <span className="text-xs font-semibold text-purple-700 capitalize mt-0.5 inline-block">
                        {offer.benefitType.replace(/_/g, " ")} • Tier: {offer.eligibilityTier}
                      </span>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-extrabold border border-emerald-200">
                      {offer.discountValue}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">{offer.description}</p>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <span>Claims: {offer.claimedCount} • Redemptions: {offer.redeemedCount}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleOfferActive(offer)}
                        className="text-xs text-purple-700 hover:underline font-semibold cursor-pointer"
                      >
                        {offer.isActive ? "Pause" : "Activate"}
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => openEditOfferModal(offer)}
                        className="text-xs text-slate-700 hover:underline font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteOffer(offer.id)}
                        className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <div className="col-span-2 py-12 text-center border-dashed border-2 border-slate-200 rounded-3xl p-8">
                <Tag className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-800 text-sm">No offers created yet</h4>
                <p className="text-xs text-slate-500 mt-1">Publish your first discount or complimentary service to welcome Rox Tech members.</p>
                <Button onClick={openNewOfferModal} className="mt-4 rounded-xl text-xs bg-purple-700 text-white font-bold">
                  Create First Offer
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: BUSINESS PROFILE SETTINGS */}
      {activeTab === "profile" && (
        <div className="max-w-2xl mx-auto">
          <Card className="rounded-3xl border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Business Profile & Venue Details</h2>
            <p className="text-xs text-slate-500 mb-6">Update contact info, address, operating hours, and customer terms.</p>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-800">Business Name</label>
                <Input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="mt-1 h-10 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-800">Category</label>
                  <select
                    value={profileCategory}
                    onChange={(e) => setProfileCategory(e.target.value)}
                    className="w-full mt-1 h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    {PARTNER_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-800">Operating Hours</label>
                  <Input
                    value={profileHours}
                    onChange={(e) => setProfileHours(e.target.value)}
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800">Address / Location</label>
                <Input
                  value={profileLocation}
                  onChange={(e) => setProfileLocation(e.target.value)}
                  className="mt-1 h-10 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-800">Phone</label>
                  <Input
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800">Business Email</label>
                  <Input
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800">Official Website</label>
                <Input
                  value={profileWebsite}
                  onChange={(e) => setProfileWebsite(e.target.value)}
                  className="mt-1 h-10 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800">Overview / Bio</label>
                <Textarea
                  value={profileDescription}
                  onChange={(e) => setProfileDescription(e.target.value)}
                  rows={3}
                  className="mt-1 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800">Terms & Conditions</label>
                <Textarea
                  value={profileTerms}
                  onChange={(e) => setProfileTerms(e.target.value)}
                  rows={2}
                  className="mt-1 rounded-xl text-xs"
                />
              </div>

              <Button
                type="submit"
                disabled={savingProfile}
                className="w-full h-11 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold cursor-pointer"
              >
                {savingProfile ? "Saving Changes..." : "Save Profile Updates"}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 5: REDEMPTIONS AUDIT & CSV DOWNLOAD */}
      {activeTab === "redemptions" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Member Redemptions Log</h2>
              <p className="text-xs text-slate-500">Live ledger of all members who have redeemed perks at your venue.</p>
            </div>
            <Button
              onClick={handleDownloadCsv}
              variant="outline"
              className="rounded-xl border-slate-200 text-xs font-bold gap-2 text-slate-800 hover:bg-purple-50"
            >
              <Download className="h-4 w-4 text-purple-700" />
              Download CSV Report
            </Button>
          </div>

          <Card className="rounded-2xl border-slate-200 overflow-hidden shadow-sm bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-4">Voucher</th>
                    <th className="p-4">Member</th>
                    <th className="p-4">Offer Redeemed</th>
                    <th className="p-4">Savings Value</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics?.recentRedemptions && analytics.recentRedemptions.length > 0 ? (
                    analytics.recentRedemptions.map((r: any) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition">
                        <td className="p-4 font-mono font-bold text-purple-900">{r.voucherCode}</td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-900">{r.user?.name || "Member"}</div>
                          <div className="text-xs text-slate-500">{r.user?.referralCode || `ROX-${r.userId}`}</div>
                        </td>
                        <td className="p-4 font-medium text-slate-800">{r.offer?.title}</td>
                        <td className="p-4 font-bold text-emerald-700">₦{(r.savingsAmount || 0).toLocaleString()}</td>
                        <td className="p-4">
                          <Badge className="bg-emerald-100 text-emerald-800 border-0 text-xs font-semibold px-2 py-0.5">
                            {r.status}
                          </Badge>
                        </td>
                        <td className="p-4 text-slate-500">{new Date(r.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 italic">
                        No member redemptions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 6: PARTNER SUPPORT */}
      {activeTab === "support" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <Card className="rounded-3xl border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                  <Headphones className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Partner Support Desk</h3>
                  <p className="text-xs text-slate-500">Contact community coordinators</p>
                </div>
              </div>

              <form onSubmit={handleSubmitTicket} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700">Subject</label>
                  <Input
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="e.g. Inquiring about featured listing"
                    className="mt-1 h-9 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700">Category</label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full mt-1 h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    <option value="general">General Inquiry</option>
                    <option value="billing">Settlement / Billing</option>
                    <option value="technical">QR Scanner Technical Issue</option>
                    <option value="featured">Request Featured Status</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700">Message</label>
                  <Textarea
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Describe your request..."
                    rows={4}
                    className="mt-1 rounded-xl text-xs"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submittingTicket}
                  className="w-full rounded-xl bg-purple-700 text-white font-bold h-10 text-xs"
                >
                  {submittingTicket ? "Sending..." : "Submit Ticket"}
                </Button>
              </form>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">Your Support Inquiries ({tickets.length})</h3>
            {tickets.length > 0 ? (
              tickets.map((t) => (
                <Card key={t.id} className="rounded-2xl border-slate-200 bg-white p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{t.subject}</span>
                    <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5 capitalize">
                      {t.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600">{t.message}</p>
                  {t.adminReply && (
                    <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-900 mt-2">
                      <strong className="block text-xs text-purple-700 mb-1">Community Team Reply:</strong>
                      {t.adminReply}
                    </div>
                  )}
                  <span className="text-xs text-slate-500 block pt-1">
                    Submitted on {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                </Card>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic">No previous support tickets.</p>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Offer Modal */}
      {offerModalOpen && (
        <Dialog open={offerModalOpen} onOpenChange={setOfferModalOpen}>
          <DialogContent className="max-w-lg rounded-3xl p-7">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                {editingOffer ? "Edit Benefit Offer" : "Create New Community Benefit Offer"}
              </DialogTitle>
              <DialogDescription>
                Publish exclusive discounts or complimentary upgrades for verified members.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveOffer} className="space-y-4 text-xs pt-2">
              <div>
                <label className="font-bold text-slate-800">Offer Title *</label>
                <Input
                  required
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="e.g. 20% Off All Gym Memberships"
                  className="mt-1 h-10 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-800">Benefit Type *</label>
                  <select
                    value={offerBenefitType}
                    onChange={(e) => setOfferBenefitType(e.target.value)}
                    className="w-full mt-1 h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    {BENEFIT_TYPES.map((b) => (
                      <option key={b.id} value={b.id}>{b.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-800">Discount Display Text *</label>
                  <Input
                    required
                    value={offerDiscountValue}
                    onChange={(e) => setOfferDiscountValue(e.target.value)}
                    placeholder="e.g. 25% Off / ₦10,000 Off"
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-800">Original Regular Price (₦)</label>
                  <Input
                    type="number"
                    value={offerOriginalPrice}
                    onChange={(e) => setOfferOriginalPrice(e.target.value)}
                    placeholder="e.g. 50000"
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800">Member Discounted Price (₦)</label>
                  <Input
                    type="number"
                    value={offerDiscountedPrice}
                    onChange={(e) => setOfferDiscountedPrice(e.target.value)}
                    placeholder="e.g. 40000"
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-800">Member Eligibility Tier</label>
                  <select
                    value={offerEligibilityTier}
                    onChange={(e) => setOfferEligibilityTier(e.target.value)}
                    className="w-full mt-1 h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    <option value="all">All Members (Free, Standard, Pro & Lifetime)</option>
                    <option value="standard">Standard, Pro & Lifetime Tiers</option>
                    <option value="pro">Pro & Lifetime Tiers Exclusive</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-800">Total Redemption Cap</label>
                  <Input
                    type="number"
                    value={offerMaxTotal}
                    onChange={(e) => setOfferMaxTotal(e.target.value)}
                    className="mt-1 h-10 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800">Offer Description *</label>
                <Textarea
                  required
                  value={offerDescription}
                  onChange={(e) => setOfferDescription(e.target.value)}
                  placeholder="Explain exactly what the customer receives..."
                  rows={3}
                  className="mt-1 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800">Terms & Conditions</label>
                <Input
                  value={offerTerms}
                  onChange={(e) => setOfferTerms(e.target.value)}
                  placeholder="e.g. Valid on dine-in only. Advance reservation required."
                  className="mt-1 h-10 rounded-xl text-xs"
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button onClick={() => setOfferModalOpen(false)} type="button" variant="ghost" className="rounded-xl text-xs">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingOffer}
                  className="rounded-xl bg-purple-700 text-white hover:bg-purple-800 text-xs font-bold"
                >
                  {savingOffer ? "Saving..." : editingOffer ? "Update Offer" : "Publish Offer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
