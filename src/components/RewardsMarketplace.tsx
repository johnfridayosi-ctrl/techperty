"use client";

import { useState } from "react";
import Image from "next/image";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Gift,
  Award,
  DollarSign,
  PhoneCall,
  Wifi,
  Laptop,
  Dumbbell,
  Utensils,
  Hotel,
  ShoppingBag,
  BookOpen,
  Cloud,
  Ticket,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Info,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Search,
  Filter,
  Check,
  ArrowRight,
  PackageCheck,
  RotateCcw,
  Tag,
  Copy,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface RewardsMarketplaceProps {
  demoMode?: boolean;
}

export function RewardsMarketplace({ demoMode = false }: RewardsMarketplaceProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"catalogue" | "my_redemptions">("catalogue");

  // Redemption Modal State
  const [selectedReward, setSelectedReward] = useState<any | null>(null);
  const [redemptionStep, setRedemptionStep] = useState<"details" | "confirm" | "success">("details");
  const [deliveryDetails, setDeliveryDetails] = useState("");
  const [completedRedemption, setCompletedRedemption] = useState<any | null>(null);
  const [expandedTermsId, setExpandedTermsId] = useState<number | null>(null);

  // Queries
  const marketplaceQuery = trpc.member.rewardsMarketplace.useQuery(
    { category: selectedCategory === "all" ? undefined : selectedCategory },
    { enabled: !demoMode }
  );

  const utils = trpc.useUtils();

  // Mutation
  const redeemMutation = trpc.member.redeemReward.useMutation({
    onSuccess: (data) => {
      setCompletedRedemption(data.redemption);
      setRedemptionStep("success");
      toast.success(data.message || "Reward redeemed successfully!");
      utils.member.rewardsMarketplace.invalidate();
      utils.member.financialCentre.invalidate();
      utils.member.financialLedger.invalidate();
      utils.member.rewardsOverview.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Redemption failed. Please check your balance and try again.");
    },
  });

  const categories = marketplaceQuery.data?.categories || [
    { id: "airtime", label: "Airtime", icon: "PhoneCall" },
    { id: "mobile_data", label: "Mobile Data", icon: "Wifi" },
    { id: "gadgets", label: "Gadgets", icon: "Laptop" },
    { id: "gym_subscriptions", label: "Gym Subscriptions", icon: "Dumbbell" },
    { id: "restaurant_vouchers", label: "Restaurant Vouchers", icon: "Utensils" },
    { id: "hotel_benefits", label: "Hotel Benefits", icon: "Hotel" },
    { id: "shopping_vouchers", label: "Shopping Vouchers", icon: "ShoppingBag" },
    { id: "courses", label: "Courses", icon: "BookOpen" },
    { id: "certifications", label: "Certifications", icon: "Award" },
    { id: "software_subscriptions", label: "Software Subscriptions", icon: "Cloud" },
    { id: "event_tickets", label: "Event Tickets", icon: "Ticket" },
    { id: "business_services", label: "Business Services", icon: "Briefcase" },
  ];

  const rewards = marketplaceQuery.data?.rewards || [];
  const myRedemptions = marketplaceQuery.data?.userRedemptions || [];
  const userPoints = marketplaceQuery.data?.userBalances?.loyaltyPoints || 0;
  const userCash = marketplaceQuery.data?.userBalances?.cashBalance || 0;

  const getCategoryIcon = (catId: string) => {
    switch (catId) {
      case "airtime":
        return <PhoneCall className="h-4 w-4" />;
      case "mobile_data":
        return <Wifi className="h-4 w-4" />;
      case "gadgets":
        return <Laptop className="h-4 w-4" />;
      case "gym_subscriptions":
        return <Dumbbell className="h-4 w-4" />;
      case "restaurant_vouchers":
        return <Utensils className="h-4 w-4" />;
      case "hotel_benefits":
        return <Hotel className="h-4 w-4" />;
      case "shopping_vouchers":
        return <ShoppingBag className="h-4 w-4" />;
      case "courses":
        return <BookOpen className="h-4 w-4" />;
      case "certifications":
        return <Award className="h-4 w-4" />;
      case "software_subscriptions":
        return <Cloud className="h-4 w-4" />;
      case "event_tickets":
        return <Ticket className="h-4 w-4" />;
      case "business_services":
        return <Briefcase className="h-4 w-4" />;
      default:
        return <Gift className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-amber-500/15 text-amber-700 border-amber-300">Pending</Badge>;
      case "approved":
        return <Badge className="bg-sky-500/15 text-sky-700 border-sky-300">Approved</Badge>;
      case "processing":
        return <Badge className="bg-indigo-500/15 text-indigo-700 border-indigo-300">Processing</Badge>;
      case "ready_for_collection":
        return <Badge className="bg-purple-500/15 text-purple-700 border-purple-300">Ready for Collection</Badge>;
      case "completed":
        return <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-300">Completed</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      case "refunded":
        return <Badge className="bg-rose-500/15 text-rose-700 border-rose-300">Refunded & Reversed</Badge>;
      case "expired":
        return <Badge variant="outline" className="text-slate-400">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredRewards = rewards.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const handleOpenRedeemModal = (reward: any) => {
    if (demoMode) {
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signup" } }));
      return;
    }
    setSelectedReward(reward);
    setRedemptionStep("details");
    setDeliveryDetails("");
    setCompletedRedemption(null);
  };

  const handleConfirmRedeem = () => {
    if (!selectedReward) return;
    redeemMutation.mutate({
      rewardId: selectedReward.id,
      deliveryDetails: deliveryDetails.trim() || undefined,
    });
  };

  return (
    <div className="space-y-8">
      {/* Marketplace Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-[#1a0f3d] to-slate-950 p-6 sm:p-8 text-white shadow-xl border border-purple-900/40">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-white/95 px-3 py-1 rounded-xl shadow-sm border border-slate-200/90">
                <Image
                  src="/rox-tech-logo.png"
                  alt="Rox Tech Logo"
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain"
                />
                <span className="text-xs font-bold tracking-wider text-slate-950">ROX TECH</span>
              </div>
              <Badge className="bg-purple-500/20 text-purple-300 border border-purple-400/30 text-xs font-semibold">
                REWARDS MARKETPLACE
              </Badge>
              <Badge className="bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-semibold">
                12 Categories Active
              </Badge>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Redeem Verified Ecosystem Rewards & Perks
            </h2>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
              Exchange your earned loyalty points for telecom airtime, mobile data, developer hardware, co-working perks, certifications, and lifestyle benefits.
            </p>
          </div>

          {/* Member Balance Pills */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 backdrop-blur-md">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Your Loyalty Points
              </span>
              <span className="text-xl font-extrabold text-amber-200">
                {userPoints.toLocaleString()} <span className="text-xs font-semibold">PTS</span>
              </span>
            </div>
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 backdrop-blur-md">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Cash Balance
              </span>
              <span className="text-xl font-extrabold text-emerald-200">
                ₦{userCash.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Ambient background glows */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-purple-500/20 blur-3xl" />
      </div>

      {/* Main Tabs: Catalogue vs My Redemptions */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "catalogue" ? "default" : "outline"}
            onClick={() => setActiveTab("catalogue")}
            className="rounded-xl text-xs sm:text-sm font-semibold"
          >
            <Gift className="h-4 w-4 mr-2" />
            Rewards Catalogue ({rewards.length})
          </Button>
          <Button
            variant={activeTab === "my_redemptions" ? "default" : "outline"}
            onClick={() => setActiveTab("my_redemptions")}
            className="rounded-xl text-xs sm:text-sm font-semibold relative"
          >
            <PackageCheck className="h-4 w-4 mr-2" />
            My Redemptions
            {myRedemptions.length > 0 && (
              <span className="ml-1.5 rounded-full bg-purple-600 px-2 py-0.5 text-[10px] font-bold text-white">
                {myRedemptions.length}
              </span>
            )}
          </Button>
        </div>

        {activeTab === "catalogue" && (
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search rewards..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl bg-white border-slate-200"
            />
          </div>
        )}
      </div>

      {/* TAB 1: REWARDS CATALOGUE */}
      {activeTab === "catalogue" && (
        <div className="space-y-6">
          {/* 12 Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <Button
              size="sm"
              variant={selectedCategory === "all" ? "default" : "outline"}
              onClick={() => setSelectedCategory("all")}
              className="rounded-xl text-xs shrink-0 h-8"
            >
              All Categories
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat.id}
                size="sm"
                variant={selectedCategory === cat.id ? "default" : "outline"}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-xl text-xs shrink-0 h-8 flex items-center gap-1.5 ${
                  selectedCategory === cat.id ? "bg-purple-700 text-white" : ""
                }`}
              >
                {getCategoryIcon(cat.id)}
                {cat.label}
              </Button>
            ))}
          </div>

          {/* Rewards Grid */}
          {filteredRewards.length === 0 ? (
            <div className="py-16 text-center text-slate-400 bg-white rounded-3xl border border-slate-200 p-8">
              <Gift className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <p className="text-base font-semibold text-slate-700">No rewards found in this category</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Try selecting "All Categories" or searching for a different keyword.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRewards.map((reward) => {
                const canAffordPoints = userPoints >= reward.pointsRequired;
                const canAffordCash = userCash >= reward.cashComponent;
                const isOutOfStock = reward.availability <= 0;
                const canRedeem = canAffordPoints && canAffordCash && !isOutOfStock;
                const showTerms = expandedTermsId === reward.id;

                return (
                  <Card
                    key={reward.id}
                    className="overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Image header with Category Pill */}
                      <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                        <img
                          src={reward.imageUrl || "https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=500&auto=format&fit=crop&q=80"}
                          alt={reward.name}
                          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold">
                          {getCategoryIcon(reward.category)}
                          <span className="capitalize">{reward.category.replace(/_/g, " ")}</span>
                        </div>
                        {reward.availability <= 5 && reward.availability > 0 && (
                          <div className="absolute top-3 right-3 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                            Only {reward.availability} left!
                          </div>
                        )}
                        {isOutOfStock && (
                          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center text-white font-bold text-sm">
                            Out of Stock
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <CardHeader className="pb-2 pt-4">
                        <CardTitle className="text-base font-bold text-slate-900 leading-snug line-clamp-2">
                          {reward.name}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1">
                          {reward.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-3 pt-0">
                        {/* Pricing and points badges */}
                        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                          <div>
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Points Required
                            </span>
                            <span className="text-base font-extrabold text-amber-700 flex items-center gap-1">
                              <Award className="h-4 w-4" />
                              {reward.pointsRequired.toLocaleString()} PTS
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Cash Co-Pay
                            </span>
                            <span className="text-xs font-bold text-slate-800">
                              {reward.cashComponent > 0
                                ? `+ ₦${reward.cashComponent.toLocaleString()}`
                                : "No Cash Fee"}
                            </span>
                          </div>
                        </div>

                        {/* Availability and limits */}
                        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                          <span>Stock: <strong>{reward.availability} units</strong></span>
                          <span>Limit: <strong>{reward.redemptionLimit} per member</strong></span>
                        </div>

                        {/* Expandable Terms */}
                        {reward.termsAndConditions && (
                          <div className="border-t border-slate-100 pt-2">
                            <button
                              type="button"
                              onClick={() => setExpandedTermsId(showTerms ? null : reward.id)}
                              className="text-[11px] font-medium text-purple-700 hover:text-purple-900 flex items-center gap-1"
                            >
                              <Info className="h-3 w-3" />
                              {showTerms ? "Hide Terms" : "View Terms & Conditions"}
                            </button>
                            {showTerms && (
                              <p className="mt-1.5 text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 leading-relaxed">
                                {reward.termsAndConditions}
                              </p>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </div>

                    <CardFooter className="pt-2 pb-4">
                      <Button
                        onClick={() => handleOpenRedeemModal(reward)}
                        disabled={!demoMode && (!canRedeem || isOutOfStock)}
                        className={`w-full rounded-xl text-xs font-bold h-10 ${
                          demoMode || canRedeem
                            ? "bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-600/20"
                            : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                        }`}
                      >
                        {isOutOfStock
                          ? "Out of Stock"
                          : !canAffordPoints
                          ? `Need ${(reward.pointsRequired - userPoints).toLocaleString()} more PTS`
                          : !canAffordCash
                          ? "Insufficient Cash Balance"
                          : "Redeem Reward"}
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY REDEMPTIONS */}
      {activeTab === "my_redemptions" && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-purple-600" />
              My Redemption Records ({myRedemptions.length})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Track the progress, voucher codes, and delivery status of your redeemed rewards.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {myRedemptions.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <Gift className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-base font-semibold text-slate-700">No redemptions yet</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  Explore the Rewards Catalogue above to claim telecom airtime, mobile data bundles, gadgets, and exclusive member perks!
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myRedemptions.map((rdm: any) => (
                  <div key={rdm.id} className="p-4 sm:p-6 hover:bg-slate-50/60 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-14 w-14 rounded-xl bg-purple-50 flex items-center justify-center shrink-0 border border-purple-100 overflow-hidden">
                        {rdm.reward?.imageUrl ? (
                          <img src={rdm.reward.imageUrl} alt={rdm.reward.name} className="h-full w-full object-cover" />
                        ) : (
                          <Gift className="h-6 w-6 text-purple-600" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                            {rdm.reward?.name || "Redeemed Reward"}
                          </h4>
                          {getStatusBadge(rdm.status)}
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                          Ref: {rdm.reference} · {new Date(rdm.createdAt).toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" })}
                        </p>
                        {rdm.voucherCode && (
                          <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs text-emerald-900 font-semibold font-mono">
                            <span>Voucher Code: <strong>{rdm.voucherCode}</strong></span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(rdm.voucherCode);
                                toast.success("Voucher code copied!");
                              }}
                              className="text-emerald-700 hover:text-emerald-950 p-0.5"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                        {rdm.deliveryDetails && (
                          <p className="text-xs text-slate-600">
                            <strong>Fulfillment Info:</strong> {rdm.deliveryDetails}
                          </p>
                        )}
                        {rdm.collectionLocation && (
                          <p className="text-xs text-purple-800">
                            <strong>Collection Center:</strong> {rdm.collectionLocation}
                          </p>
                        )}
                        {rdm.adminNotes && (
                          <p className="text-xs text-slate-500 italic">
                            <strong>Admin Note:</strong> {rdm.adminNotes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-left md:text-right shrink-0 space-y-1">
                      <span className="block text-xs font-semibold text-slate-500">Deduction</span>
                      <span className="block text-sm font-bold text-amber-700">
                        -{rdm.pointsDeducted.toLocaleString()} PTS
                      </span>
                      {rdm.cashPaid > 0 && (
                        <span className="block text-xs font-semibold text-slate-700">
                          -₦{rdm.cashPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* MULTI-STEP REDEMPTION MODAL */}
      <Dialog open={Boolean(selectedReward)} onOpenChange={(open) => !open && setSelectedReward(null)}>
        <DialogContent className="max-w-lg p-6 rounded-2xl bg-white border border-slate-200">
          {selectedReward && (
            <div className="space-y-5">
              {/* Pipeline header indicator */}
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 pb-3 border-b border-slate-100">
                <span className={redemptionStep === "details" ? "text-purple-600 font-bold" : "text-emerald-600"}>
                  1. Details & Delivery
                </span>
                <ChevronRight className="h-3 w-3" />
                <span className={redemptionStep === "confirm" ? "text-purple-600 font-bold" : ""}>
                  2. Confirm & Deduct
                </span>
                <ChevronRight className="h-3 w-3" />
                <span className={redemptionStep === "success" ? "text-emerald-600 font-bold" : ""}>
                  3. Reference & Code
                </span>
              </div>

              {/* STEP 1: DETAILS & DELIVERY INPUT */}
              {redemptionStep === "details" && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={selectedReward.imageUrl}
                      alt={selectedReward.name}
                      className="h-16 w-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{selectedReward.name}</h4>
                      <Badge className="bg-purple-100 text-purple-800 text-[10px] mt-1 capitalize">
                        {selectedReward.category.replace(/_/g, " ")}
                      </Badge>
                      <p className="text-xs text-slate-500 mt-1">{selectedReward.description}</p>
                    </div>
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Points to Deduct:</span>
                      <span className="font-bold text-amber-700">{selectedReward.pointsRequired} PTS</span>
                    </div>
                    {selectedReward.cashComponent > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Cash Co-Pay:</span>
                        <span className="font-bold text-slate-900">₦{selectedReward.cashComponent.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200/60 pt-1.5">
                      <span className="text-slate-500">Your Current PTS:</span>
                      <span className="font-semibold text-slate-700">{userPoints} PTS</span>
                    </div>
                  </div>

                  {/* Delivery Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Delivery / Contact Details (Required for electronic PIN or dispatch)
                    </label>
                    <Input
                      placeholder={
                        selectedReward.category === "airtime" || selectedReward.category === "mobile_data"
                          ? "Enter your phone number (e.g. 08012345678 - MTN)"
                          : "Enter delivery address or email address"
                      }
                      value={deliveryDetails}
                      onChange={(e) => setDeliveryDetails(e.target.value)}
                      className="text-xs h-10 rounded-xl"
                    />
                    <p className="text-[11px] text-slate-400">
                      Our desk uses this information to deliver electronic vouchers, airtime pins, or physical packages.
                    </p>
                  </div>

                  <DialogFooter className="pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedReward(null)}
                      className="text-xs rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => setRedemptionStep("confirm")}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs rounded-xl"
                    >
                      Next: Confirm Redemption
                    </Button>
                  </DialogFooter>
                </div>
              )}

              {/* STEP 2: CONFIRMATION & SERVER DEDUCTION */}
              {redemptionStep === "confirm" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-amber-950">
                      <AlertCircle className="h-4 w-4 text-amber-700" />
                      Verify Final Redemption Authorization
                    </div>
                    <p>
                      Authorizing this will permanently deduct <strong>{selectedReward.pointsRequired} PTS</strong>
                      {selectedReward.cashComponent > 0 ? ` and ₦${selectedReward.cashComponent.toLocaleString()}` : ""} from your account. An auditable transaction entry will be recorded immediately.
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Reward:</span>
                      <span className="font-semibold text-slate-800">{selectedReward.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Fulfillment Note:</span>
                      <span className="font-semibold text-slate-800">{deliveryDetails || "Standard Account Email"}</span>
                    </div>
                  </div>

                  <DialogFooter className="pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setRedemptionStep("details")}
                      disabled={redeemMutation.isPending}
                      className="text-xs rounded-xl"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleConfirmRedeem}
                      disabled={redeemMutation.isPending}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl"
                    >
                      {redeemMutation.isPending ? "Deducting & Generating Reference..." : "Authorize Redemption"}
                    </Button>
                  </DialogFooter>
                </div>
              )}

              {/* STEP 3: SUCCESS STATE WITH REFERENCE & VOUCHER */}
              {redemptionStep === "success" && completedRedemption && (
                <div className="space-y-4 text-center py-2">
                  <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Redemption Successful!</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Your reward points have been reserved and deducted on the financial ledger.
                    </p>
                  </div>

                  {/* Reference & Voucher Code Box */}
                  <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-purple-950 p-5 text-white text-left space-y-3">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Redemption Reference
                      </span>
                      <span className="font-mono text-sm font-bold text-cyan-300">
                        {completedRedemption.reference}
                      </span>
                    </div>

                    {completedRedemption.voucherCode && (
                      <div className="pt-2 border-t border-white/10">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Voucher PIN / Activation Code
                        </span>
                        <div className="flex items-center justify-between mt-1">
                          <span className="font-mono text-lg font-black tracking-widest text-amber-300">
                            {completedRedemption.voucherCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(completedRedemption.voucherCode);
                              toast.success("Voucher code copied!");
                            }}
                            className="text-slate-300 hover:text-white p-1 rounded bg-white/10 text-xs flex items-center gap-1"
                          >
                            <Copy className="h-3 w-3" />
                            Copy
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                      <span className="text-slate-400">Lifecycle Status:</span>
                      {getStatusBadge(completedRedemption.status)}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 text-left">
                    You can view this redemption and its progress anytime under the <strong>My Redemptions</strong> tab.
                  </p>

                  <DialogFooter className="pt-2">
                    <Button
                      onClick={() => {
                        setSelectedReward(null);
                        setActiveTab("my_redemptions");
                      }}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl"
                    >
                      View in My Redemptions
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
