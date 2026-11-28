"use client";

import { useState, useEffect, useMemo, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Activity,
  Award,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Dumbbell,
  ExternalLink,
  Film,
  Filter,
  GraduationCap,
  Heart,
  HeartPulse,
  History,
  Hotel,
  Info,
  Laptop,
  Mail,
  MapPin,
  MessageSquare,
  PackageCheck,
  Phone,
  QrCode,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Truck,
  Utensils,
  Wifi,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import {
  getPartnerDirectory,
  getPartnerDetails,
  togglePartnerFavorite,
  claimPartnerOffer,
  getMemberRedemptionHistory,
  ratePartnerExperience,
  reportPartnerIssue,
} from "@/actions/partners";
import {
  PARTNER_CATEGORIES,
  BENEFIT_TYPES,
} from "@/lib/partner-constants";
import QRCode from "qrcode";

interface PartnerAccessNetworkProps {
  user: any;
  demoMode?: boolean;
  onNavigateToPortal?: () => void;
}

export function PartnerAccessNetwork({ user, demoMode = false, onNavigateToPortal }: PartnerAccessNetworkProps) {
  const [partners, setPartners] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [verificationFilter, setVerificationFilter] = useState<string>("all");
  const [isPending, startTransition] = useTransition();

  // Modals & Drawers
  const [selectedPartner, setSelectedPartner] = useState<any | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);
  const [voucherModal, setVoucherModal] = useState<{
    offer: any;
    voucherCode: string;
    qrDataUrl: string;
    expiresAt?: string | Date;
  } | null>(null);

  // Redemption History Drawer
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Review & Rating Modal
  const [reviewModalPartner, setReviewModalPartner] = useState<any | null>(null);
  const [ratingScore, setRatingScore] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Issue Report Modal
  const [reportModalPartner, setReportModalPartner] = useState<any | null>(null);
  const [issueCategory, setIssueCategory] = useState("declined_voucher");
  const [issueDescription, setIssueDescription] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  // Load partners list
  const loadDirectory = async () => {
    setIsLoading(true);
    try {
      const data = await getPartnerDirectory({
        category: selectedCategory,
        location: selectedLocation,
        search: searchQuery,
        onlyFavorites,
        verificationStatus: verificationFilter,
      });
      setPartners(data || []);
    } catch (err: any) {
      console.error("[Partner Directory Load Error]", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, [selectedCategory, selectedLocation, onlyFavorites, verificationFilter]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadDirectory();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load redemption history
  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await getMemberRedemptionHistory();
      setHistoryList(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleOpenHistory = () => {
    setShowHistory(true);
    loadHistory();
  };

  // Toggle favorite
  const handleToggleFavorite = async (partnerId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.error("Please sign in to save favorite partners.");
      return;
    }

    // Optimistic UI update
    setPartners((prev) =>
      prev.map((p) => (p.id === partnerId ? { ...p, isFavorited: !p.isFavorited } : p))
    );

    try {
      const res = await togglePartnerFavorite(partnerId);
      toast.success(res.favorited ? "Added to your favorites!" : "Removed from favorites.");
    } catch (err: any) {
      toast.error(err.message || "Failed to update favorite");
      loadDirectory();
    }
  };

  // Claim Offer
  const handleClaimOffer = async (offer: any) => {
    if (!user) {
      toast.error("Please sign in with your member account to claim this offer.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await claimPartnerOffer(offer.id);
        if (res.success && res.voucherCode && res.qrDataUrl) {
          toast.success("Offer claimed successfully! Your redemption QR pass is ready.");
          setVoucherModal({
            offer,
            voucherCode: res.voucherCode,
            qrDataUrl: res.qrDataUrl,
            expiresAt: res.redemption?.expiresAt,
          });
        } else {
          toast.error(res.error || "Unable to claim offer at this time.");
        }
      } catch (err: any) {
        toast.error(err.message || "Error claiming offer.");
      }
    });
  };

  // Copy voucher
  const copyVoucherCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      toast.success("Voucher code copied to clipboard!");
    }
  };

  // Submit Rating
  const handleSubmitReview = async () => {
    if (!reviewModalPartner) return;
    setSubmittingReview(true);
    try {
      const res = await ratePartnerExperience({
        partnerId: reviewModalPartner.id,
        rating: ratingScore,
        review: reviewComment,
      });
      if (res.success) {
        toast.success(res.message);
        setReviewModalPartner(null);
        setReviewComment("");
        loadDirectory();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit rating.");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Submit Issue Report
  const handleSubmitReport = async () => {
    if (!reportModalPartner) return;
    setSubmittingReport(true);
    try {
      const res = await reportPartnerIssue({
        partnerId: reportModalPartner.id,
        issueCategory,
        description: issueDescription,
      });
      if (res.success) {
        toast.success(res.message);
        setReportModalPartner(null);
        setIssueDescription("");
      } else {
        toast.error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit issue report.");
    } finally {
      setSubmittingReport(false);
    }
  };

  // Helper to map category icon
  const getCategoryIcon = (catId: string) => {
    switch (catId) {
      case "gyms": return Dumbbell;
      case "hospitals": return HeartPulse;
      case "restaurants": return Utensils;
      case "hotels": return Hotel;
      case "supermarkets": return ShoppingCart;
      case "transport": return Car;
      case "logistics": return Truck;
      case "telecommunications": return Wifi;
      case "insurance": return ShieldCheck;
      case "education": return GraduationCap;
      case "real_estate": return Building2;
      case "technology": return Laptop;
      case "professional_services": return Briefcase;
      case "entertainment": return Film;
      case "beauty_personal_care": return Sparkles;
      case "automotive_services": return Wrench;
      default: return Building2;
    }
  };

  // Helper for verification badge
  const renderVerificationBadge = (status: string) => {
    switch (status) {
      case "featured":
        return (
          <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold text-[11px] shadow-sm border-0 flex items-center gap-1 px-2.5 py-0.5">
            <Sparkles className="h-3 w-3 fill-current" />
            Featured Partner
          </Badge>
        );
      case "verified":
        return (
          <Badge className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-semibold text-[11px] shadow-sm border-0 flex items-center gap-1 px-2.5 py-0.5">
            <CheckCircle2 className="h-3 w-3" />
            Verified Partner
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="border-slate-300 text-slate-700 font-medium text-[11px] px-2 py-0.5">
            Registered
          </Badge>
        );
    }
  };

  const memberTier = (user?.membershipTier || "free").toLowerCase();

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/60 bg-gradient-to-br from-[#1d0d38] via-[#2a1352] to-[#120726] p-7 md:p-10 text-white shadow-xl">
        <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-20 h-80 w-80 rounded-full bg-purple-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-900/40 px-3.5 py-1 text-xs font-medium text-cyan-300 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>Verified Ecosystem Partner Directory</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Ecosystem Benefits & Partner Directory
            </h1>
            <p className="text-sm md:text-base text-purple-200/80 leading-relaxed">
              Explore exclusive discounts, complimentary upgrades, and verified member deals across 16 core industries.
              Present your digital pass or QR voucher code directly on site.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={handleOpenHistory}
              variant="outline"
              className="border-purple-300/30 bg-white/10 text-white hover:bg-white/20 hover:text-white backdrop-blur-md gap-2"
            >
              <History className="h-4 w-4 text-cyan-300" />
              My Vouchers ({historyList.length})
            </Button>
            <Button
              onClick={onNavigateToPortal || (() => { window.location.href = "/partners"; })}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold shadow-lg shadow-cyan-500/20 gap-2 cursor-pointer"
            >
              <Building2 className="h-4 w-4" />
              Partner Portal →
            </Button>
          </div>
        </div>

        {/* Quick Search & Filters Bar */}
        <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-12 gap-3 pt-6 border-t border-purple-400/20">
          <div className="sm:col-span-6 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-300" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by business name, keyword, or benefit..."
              className="pl-10 bg-white/10 border-purple-300/30 text-white placeholder:text-purple-300/60 focus-visible:ring-cyan-400 rounded-xl text-sm h-11"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-purple-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full h-11 rounded-xl bg-white/10 border border-purple-300/30 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 cursor-pointer"
            >
              <option value="all" className="bg-[#1e0e38] text-white">All Locations (Nationwide)</option>
              <option value="Lagos" className="bg-[#1e0e38] text-white">Lagos (VI, Lekki, Ikeja)</option>
              <option value="Abuja" className="bg-[#1e0e38] text-white">Abuja (Wuse, Maitama)</option>
              <option value="Port Harcourt" className="bg-[#1e0e38] text-white">Port Harcourt</option>
              <option value="Remote" className="bg-[#1e0e38] text-white">Remote & Digital Cloud</option>
            </select>
          </div>

          <div className="sm:col-span-3 flex gap-2">
            <Button
              type="button"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              variant={onlyFavorites ? "default" : "outline"}
              className={`w-full h-11 rounded-xl gap-2 cursor-pointer transition ${
                onlyFavorites
                  ? "bg-rose-500 hover:bg-rose-600 text-white border-rose-500"
                  : "border-purple-300/30 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Heart className={`h-4 w-4 ${onlyFavorites ? "fill-current" : ""}`} />
              <span>Favorites</span>
            </Button>
          </div>
        </div>
      </div>

      {/* 16 Category Navigation Pills */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Browse by 16 Industry Categories
          </span>
          <span className="text-xs text-slate-400">
            Showing: {selectedCategory === "all" ? "All Categories" : PARTNER_CATEGORIES.find((c) => c.id === selectedCategory)?.label}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-3 pt-1 scrollbar-thin scrollbar-thumb-purple-200">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`flex items-center gap-2 shrink-0 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#241246] text-white shadow-md shadow-purple-900/20"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-purple-50 hover:border-purple-200"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>All Categories ({partners.length})</span>
          </button>

          {PARTNER_CATEGORIES.map((cat) => {
            const Icon = getCategoryIcon(cat.id);
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 shrink-0 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isSelected
                    ? "bg-[#241246] text-white shadow-md shadow-purple-900/20"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-purple-50 hover:border-purple-200"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isSelected ? "text-cyan-300" : "text-purple-600"}`} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Partner Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse border-slate-200 bg-white p-6 space-y-4 rounded-2xl">
              <div className="h-6 w-32 bg-slate-200 rounded-lg" />
              <div className="h-4 w-48 bg-slate-100 rounded-lg" />
              <div className="h-20 bg-slate-50 rounded-xl" />
              <div className="h-10 bg-slate-200 rounded-xl" />
            </Card>
          ))}
        </div>
      ) : partners.length === 0 ? (
        <Card className="rounded-3xl border-dashed border-2 border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
            <Building2 className="h-8 w-8" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">No matching partners found</h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Try adjusting your search keywords, clearing your filters, or browsing other categories.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedLocation("all");
                setOnlyFavorites(false);
              }}
              variant="outline"
              className="rounded-xl"
            >
              Reset Filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {partners.map((partner) => {
            const CatIcon = getCategoryIcon(partner.category);
            const offers = partner.offers || [];
            const primaryOffer = offers[0];

            return (
              <Card
                key={partner.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-xl hover:border-purple-300 transition-all duration-300"
              >
                <div>
                  {/* Card Header & Verification Status */}
                  <div className="p-6 pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200/60 text-purple-700 shadow-sm">
                          <CatIcon className="h-6 w-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-slate-900 line-clamp-1 group-hover:text-purple-700 transition">
                              {partner.businessName}
                            </h3>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                            <span className="capitalize">{partner.category.replace(/_/g, " ")}</span>
                            <span>•</span>
                            <div className="flex items-center gap-1 text-amber-500 font-medium">
                              <Star className="h-3 w-3 fill-current" />
                              <span>{(partner.rating ?? 5.0).toFixed(1)}</span>
                              <span className="text-slate-400">({partner.totalReviews ?? 0})</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(partner.id, e)}
                        className={`p-2 rounded-xl transition cursor-pointer ${
                          partner.isFavorited
                            ? "text-rose-500 bg-rose-50"
                            : "text-slate-400 hover:text-rose-500 hover:bg-slate-50"
                        }`}
                        title={partner.isFavorited ? "Remove from favorites" : "Add to favorites"}
                      >
                        <Heart className={`h-4 w-4 ${partner.isFavorited ? "fill-current" : ""}`} />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      {renderVerificationBadge(partner.verificationStatus)}
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="line-clamp-1">{partner.city || "Lagos"}</span>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {partner.description}
                    </p>
                  </div>

                  {/* Primary Offer Box */}
                  <div className="px-6 py-3 bg-purple-50/50 border-y border-purple-100/60">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-purple-700 mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Tag className="h-3 w-3" />
                        Featured Member Benefit
                      </span>
                      {offers.length > 1 && (
                        <span className="text-[10px] text-purple-600 bg-purple-100/80 px-2 py-0.5 rounded-full font-medium">
                          +{offers.length - 1} more offers
                        </span>
                      )}
                    </div>
                    {primaryOffer ? (
                      <div>
                        <div className="text-sm font-semibold text-slate-900 line-clamp-1">
                          {primaryOffer.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold">
                            {primaryOffer.discountValue}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Tier: <span className="font-semibold capitalize text-purple-900">{primaryOffer.eligibilityTier}</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 italic">Inquire at front desk for partner benefits.</div>
                    )}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-6 pt-4 flex items-center gap-2">
                  <Button
                    onClick={() => setSelectedPartner(partner)}
                    variant="outline"
                    className="w-full text-xs font-semibold rounded-xl border-slate-200 hover:bg-purple-50 hover:text-purple-900 cursor-pointer"
                  >
                    View Details
                  </Button>
                  {primaryOffer && (
                    <Button
                      onClick={() => handleClaimOffer(primaryOffer)}
                      disabled={isPending}
                      className="w-full text-xs font-semibold rounded-xl bg-gradient-to-r from-purple-700 to-[#1e0e38] text-white hover:from-purple-800 hover:to-slate-900 shadow-md shadow-purple-900/10 cursor-pointer"
                    >
                      <QrCode className="h-3.5 w-3.5 mr-1 text-cyan-300" />
                      Claim Benefit
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Partner Detail Modal */}
      {selectedPartner && (
        <Dialog open={Boolean(selectedPartner)} onOpenChange={() => setSelectedPartner(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 rounded-3xl border-0 shadow-2xl">
            {/* Modal Header Banner */}
            <div className="bg-gradient-to-br from-[#1d0d38] via-[#2a1352] to-[#120726] p-7 text-white relative">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-cyan-300 border border-white/20 backdrop-blur-md">
                    {(() => {
                      const Icon = getCategoryIcon(selectedPartner.category);
                      return <Icon className="h-7 w-7" />;
                    })()}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{selectedPartner.businessName}</h2>
                    <div className="flex items-center gap-2 mt-1 text-xs text-purple-200">
                      <span className="capitalize">{selectedPartner.category.replace(/_/g, " ")}</span>
                      <span>•</span>
                      <div className="flex items-center gap-1 text-amber-400 font-bold">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span>{(selectedPartner.rating ?? 5.0).toFixed(1)}</span>
                        <span className="text-purple-300">({selectedPartner.totalReviews ?? 0} reviews)</span>
                      </div>
                    </div>
                  </div>
                </div>
                {renderVerificationBadge(selectedPartner.verificationStatus)}
              </div>
            </div>

            <div className="p-7 space-y-6">
              {/* Description */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">About Partner</h4>
                <p className="text-sm text-slate-700 leading-relaxed">{selectedPartner.description}</p>
              </div>

              {/* Contact & Hours Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-200/70 text-xs">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <MapPin className="h-4 w-4 text-purple-600 shrink-0" />
                    <span>{selectedPartner.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="h-4 w-4 text-purple-600 shrink-0" />
                    <a href={`tel:${selectedPartner.phone}`} className="hover:underline">{selectedPartner.phone}</a>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Mail className="h-4 w-4 text-purple-600 shrink-0" />
                    <a href={`mailto:${selectedPartner.email}`} className="hover:underline">{selectedPartner.email}</a>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Clock className="h-4 w-4 text-purple-600 shrink-0" />
                    <span>{selectedPartner.operatingHours || "Standard business hours"}</span>
                  </div>
                  {selectedPartner.websiteUrl && (
                    <div className="flex items-center gap-2 text-purple-700">
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <a href={selectedPartner.websiteUrl} target="_blank" rel="noopener noreferrer" className="hover:underline font-semibold">
                        Visit Official Website
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Available Offers Section */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center justify-between">
                  <span>Available Member Benefits ({selectedPartner.offers?.length || 0})</span>
                  <span className="text-[11px] text-purple-700 font-semibold">Show QR code at venue</span>
                </h4>

                <div className="space-y-3">
                  {selectedPartner.offers && selectedPartner.offers.length > 0 ? (
                    selectedPartner.offers.map((offer: any) => (
                      <div
                        key={offer.id}
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl border border-purple-200/80 bg-purple-50/40 hover:bg-purple-50 transition"
                      >
                        <div className="space-y-1 max-w-md">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{offer.title}</span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              {offer.discountValue}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{offer.description}</p>
                          {offer.terms && (
                            <p className="text-[11px] text-slate-400 italic">Terms: {offer.terms}</p>
                          )}
                        </div>

                        <Button
                          onClick={() => handleClaimOffer(offer)}
                          disabled={isPending}
                          className="shrink-0 bg-gradient-to-r from-purple-700 to-[#1e0e38] text-white hover:from-purple-800 hover:to-slate-900 text-xs font-semibold rounded-xl shadow-md gap-1.5 cursor-pointer"
                        >
                          <QrCode className="h-3.5 w-3.5 text-cyan-300" />
                          Claim Pass
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic">No public offers listed right now.</p>
                  )}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <Button
                  onClick={() => setReviewModalPartner(selectedPartner)}
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs gap-1.5 text-slate-700"
                >
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-current" />
                  Rate Experience
                </Button>

                <Button
                  onClick={() => setReportModalPartner(selectedPartner)}
                  variant="ghost"
                  size="sm"
                  className="rounded-xl text-xs gap-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Report Issue
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Redemption Voucher & QR Code Modal */}
      {voucherModal && (
        <Dialog open={Boolean(voucherModal)} onOpenChange={() => setVoucherModal(null)}>
          <DialogContent className="max-w-md p-0 overflow-hidden rounded-3xl border-0 shadow-2xl bg-white">
            <div className="bg-gradient-to-br from-[#1d0d38] via-[#2a1352] to-[#120726] p-6 text-white text-center relative">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 text-[11px] font-semibold text-cyan-300 mb-2 border border-cyan-400/30">
                <CheckCircle2 className="h-3 w-3" />
                <span>Verified Benefit Voucher</span>
              </div>
              <h3 className="text-xl font-bold">{voucherModal.offer?.title}</h3>
              <p className="text-xs text-purple-200 mt-1">
                Present this QR code to the staff at the partner counter to redeem your perk.
              </p>
            </div>

            <div className="p-7 flex flex-col items-center space-y-6">
              {/* QR Code Graphic */}
              <div className="p-3.5 rounded-2xl bg-white shadow-xl border border-slate-200">
                <img
                  src={voucherModal.qrDataUrl}
                  alt="Voucher QR Code"
                  className="h-56 w-56 object-contain"
                />
              </div>

              {/* Voucher Code Box */}
              <div className="w-full text-center space-y-1.5">
                <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                  Voucher Reference Code
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-2xl font-extrabold text-[#1d0d38] tracking-widest bg-purple-50 px-4 py-1.5 rounded-xl border border-purple-200">
                    {voucherModal.voucherCode}
                  </span>
                  <Button
                    onClick={() => copyVoucherCode(voucherModal.voucherCode)}
                    size="sm"
                    variant="outline"
                    className="h-10 px-3 rounded-xl border-slate-200 hover:bg-purple-50"
                  >
                    <Copy className="h-4 w-4 text-purple-700" />
                  </Button>
                </div>
              </div>

              {/* Instructions */}
              <div className="w-full rounded-2xl bg-slate-50 p-4 border border-slate-200 text-xs text-slate-600 space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Verified member eligibility: <strong>{user?.name || "Active Member"}</strong> ({user?.referralCode || `ROX-${1000 + (user?.id || 1)}`})</span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>Valid for single redemption until {voucherModal.expiresAt ? new Date(voucherModal.expiresAt).toLocaleDateString() : "30 days"}.</span>
                </div>
              </div>

              <Button
                onClick={() => setVoucherModal(null)}
                className="w-full rounded-xl bg-[#1d0d38] text-white hover:bg-slate-900 font-semibold"
              >
                Done
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Member Redemption History Drawer */}
      {showHistory && (
        <Dialog open={showHistory} onOpenChange={setShowHistory}>
          <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <History className="h-5 w-5 text-purple-600" />
                My Claimed Vouchers & Redemptions
              </DialogTitle>
              <DialogDescription>
                Track your active vouchers, past redemptions, and ecosystem savings.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 space-y-3">
              {loadingHistory ? (
                <div className="py-12 text-center text-sm text-slate-400">Loading your vouchers...</div>
              ) : historyList.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <Tag className="mx-auto h-12 w-12 text-slate-300" />
                  <p className="text-sm text-slate-500">You haven't claimed any partner vouchers yet.</p>
                  <Button onClick={() => setShowHistory(false)} variant="outline" className="rounded-xl text-xs">
                    Browse Partner Perks
                  </Button>
                </div>
              ) : (
                historyList.map((item) => {
                  const isRedeemed = item.status === "redeemed";
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-purple-300 transition flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{item.offer?.title}</span>
                          <Badge
                            className={
                              isRedeemed
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-0 text-[10px]"
                                : "bg-cyan-100 text-cyan-800 hover:bg-cyan-100 border-0 text-[10px]"
                            }
                          >
                            {isRedeemed ? "Redeemed" : "Active Voucher"}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.partner?.businessName} • Code: <strong className="font-mono text-purple-900">{item.voucherCode}</strong>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Claimed: {new Date(item.claimedAt).toLocaleDateString()}
                          {item.redeemedAt && ` • Redeemed: ${new Date(item.redeemedAt).toLocaleDateString()}`}
                        </div>
                      </div>

                      <Button
                        onClick={() => {
                          setVoucherModal({
                            offer: item.offer,
                            voucherCode: item.voucherCode,
                            qrDataUrl: "",
                            expiresAt: item.expiresAt,
                          });
                          QRCode.toDataURL(
                            `https://techperty.club/partner/scan?code=${item.voucherCode}`,
                            { width: 300, margin: 1 }
                          ).then((url) => {
                            setVoucherModal((prev) => (prev ? { ...prev, qrDataUrl: url } : null));
                          });
                        }}
                        size="sm"
                        variant="outline"
                        className="rounded-xl text-xs gap-1"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Pass
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Review Experience Modal */}
      {reviewModalPartner && (
        <Dialog open={Boolean(reviewModalPartner)} onOpenChange={() => setReviewModalPartner(null)}>
          <DialogContent className="max-w-md rounded-3xl p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                Rate {reviewModalPartner.businessName}
              </DialogTitle>
              <DialogDescription>
                Share your feedback with fellow community members.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingScore(star)}
                    className="p-1 hover:scale-110 transition cursor-pointer"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= ratingScore ? "text-amber-400 fill-current" : "text-slate-200"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Your Review / Experience</label>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Tell us about the customer service, benefit honoring, and overall atmosphere..."
                  rows={4}
                  className="mt-1 rounded-xl text-sm"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button onClick={() => setReviewModalPartner(null)} variant="ghost" className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button
                onClick={handleSubmitReview}
                disabled={submittingReview}
                className="rounded-xl bg-purple-700 text-white hover:bg-purple-800 text-xs font-semibold"
              >
                {submittingReview ? "Submitting..." : "Submit Rating"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Report Issue Modal */}
      {reportModalPartner && (
        <Dialog open={Boolean(reportModalPartner)} onOpenChange={() => setReportModalPartner(null)}>
          <DialogContent className="max-w-md rounded-3xl p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-rose-600 flex items-center gap-2">
                <ShieldAlert className="h-5 w-5" />
                Report an Issue
              </DialogTitle>
              <DialogDescription>
                Report a problem regarding {reportModalPartner.businessName} to the community desk.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Issue Category</label>
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value)}
                  className="w-full mt-1 h-10 rounded-xl border border-slate-200 px-3 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="declined_voucher">Voucher Declined / Not Honored by Staff</option>
                  <option value="incorrect_discount">Incorrect Discount Applied</option>
                  <option value="poor_service">Substandard Service or Hygiene</option>
                  <option value="closed_during_hours">Closed During Listed Operating Hours</option>
                  <option value="other">Other Concern</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700">Detailed Description</label>
                <Textarea
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Provide date, staff interaction, or what happened..."
                  rows={4}
                  className="mt-1 rounded-xl text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button onClick={() => setReportModalPartner(null)} variant="ghost" className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button
                onClick={handleSubmitReport}
                disabled={submittingReport}
                className="rounded-xl bg-rose-600 text-white hover:bg-rose-700 text-xs font-semibold"
              >
                {submittingReport ? "Submitting..." : "Submit Report"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
