"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Award,
  Crown,
  Wallet,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Trash2,
  Edit,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  ExternalLink,
  Search,
  Filter,
  Check,
  X,
  AlertTriangle,
  Gift,
  PackageCheck,
  FileText,
  RotateCcw,
  Copy,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { REWARD_CATEGORIES } from "@shared/rewards-constants";

export default function AdminRewardsManagement() {
  const [subTab, setSubTab] = useState<
    | "marketplace"
    | "redemptions"
    | "audit"
    | "withdrawals"
    | "tasks"
    | "submissions"
    | "commissions"
    | "champions"
    | "adjust"
  >("marketplace");
  const [adminNote, setAdminNote] = useState("");
  const [processingWithdrawalId, setProcessingWithdrawalId] = useState<number | null>(null);
  const [rejectingWithdrawalId, setRejectingWithdrawalId] = useState<number | null>(null);

  // Rewards Management State
  const [showNewRewardDialog, setShowNewRewardDialog] = useState(false);
  const [editingReward, setEditingReward] = useState<any | null>(null);
  const [editingStockReward, setEditingStockReward] = useState<any | null>(null);
  const [newStockValue, setNewStockValue] = useState<string>("");
  const [refundDialogRedemption, setRefundDialogRedemption] = useState<any | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const [rewardForm, setRewardForm] = useState({
    name: "",
    description: "",
    category: "airtime",
    imageUrl: "",
    pointsRequired: 100,
    cashComponent: 0,
    availability: 20,
    redemptionLimit: 1,
    termsAndConditions: "",
    featured: false,
  });

  // New Task Modal Form
  const [showNewTaskDialog, setShowNewTaskDialog] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    category: "social",
    description: "",
    pointsAward: 20,
    actionUrl: "",
    isRecurring: false,
    recurrence: "once",
    requiresProof: false,
  });

  // Manual Points Adjustment State
  const [adjustUserId, setAdjustUserId] = useState<string>("");
  const [adjustAmount, setAdjustAmount] = useState<string>("");
  const [adjustReason, setAdjustReason] = useState("");

  const utils = trpc.useUtils();
  const query = trpc.admin.rewardsData.useQuery();
  const data = query.data;

  // New Marketplace, Redemptions & Financial Audit Queries
  const catalogueQuery = trpc.admin.rewardsCatalogue.useQuery();
  const redemptionsQuery = trpc.admin.redemptions.useQuery();
  const auditReportQuery = trpc.admin.financialAuditReport.useQuery();

  // New Rewards & Financial Management Mutations
  const createRewardMutation = trpc.admin.createReward.useMutation({
    onSuccess: () => {
      toast.success("New reward added to catalogue!");
      setShowNewRewardDialog(false);
      setRewardForm({
        name: "",
        description: "",
        category: "airtime",
        imageUrl: "",
        pointsRequired: 100,
        cashComponent: 0,
        availability: 20,
        redemptionLimit: 1,
        termsAndConditions: "",
        featured: false,
      });
      utils.admin.rewardsCatalogue.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateRewardMutation = trpc.admin.updateReward.useMutation({
    onSuccess: () => {
      toast.success("Reward updated successfully.");
      setEditingReward(null);
      utils.admin.rewardsCatalogue.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const setStockMutation = trpc.admin.setRewardStock.useMutation({
    onSuccess: () => {
      toast.success("Stock updated.");
      setEditingStockReward(null);
      setNewStockValue("");
      utils.admin.rewardsCatalogue.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateRedemptionStatusMutation = trpc.admin.updateRedemptionStatus.useMutation({
    onSuccess: () => {
      toast.success("Redemption status updated.");
      utils.admin.redemptions.invalidate();
      utils.admin.financialAuditReport.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const refundRedemptionMutation = trpc.admin.refundRedemption.useMutation({
    onSuccess: (res) => {
      toast.success(res.message || "Redemption refunded & reversal entry created.");
      setRefundDialogRedemption(null);
      setRefundReason("");
      utils.admin.redemptions.invalidate();
      utils.admin.financialAuditReport.invalidate();
      utils.admin.rewardsCatalogue.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  // Mutations
  const processWithdrawal = trpc.admin.processWithdrawal.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setProcessingWithdrawalId(null);
      setRejectingWithdrawalId(null);
      setAdminNote("");
      utils.admin.rewardsData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const createRewardTask = trpc.admin.createRewardTask.useMutation({
    onSuccess: () => {
      toast.success("New reward activity created successfully!");
      setShowNewTaskDialog(false);
      setTaskForm({
        title: "",
        category: "social",
        description: "",
        pointsAward: 20,
        actionUrl: "",
        isRecurring: false,
        recurrence: "once",
        requiresProof: false,
      });
      utils.admin.rewardsData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateRewardTask = trpc.admin.updateRewardTask.useMutation({
    onSuccess: () => {
      toast.success("Task updated.");
      utils.admin.rewardsData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteRewardTask = trpc.admin.deleteRewardTask.useMutation({
    onSuccess: () => {
      toast.success("Task deleted.");
      utils.admin.rewardsData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const reviewTaskSubmission = trpc.admin.reviewTaskSubmission.useMutation({
    onSuccess: () => {
      toast.success("Submission reviewed.");
      utils.admin.rewardsData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const adjustPoints = trpc.admin.adjustUserPoints.useMutation({
    onSuccess: () => {
      toast.success("Member points adjusted successfully.");
      setAdjustUserId("");
      setAdjustAmount("");
      setAdjustReason("");
      utils.admin.rewardsData.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const stats = data?.stats || {
    totalCommissionPaid: 0,
    totalPendingWithdrawals: 0,
    totalPaidWithdrawals: 0,
    totalPointsAwarded: 0,
    totalReferrals: 0,
    pendingWithdrawalsCount: 0,
    pendingSubmissionsCount: 0,
  };

  const pendingWithdrawals = data?.pendingWithdrawals || [];
  const allWithdrawals = data?.allWithdrawals || [];
  const tasks = data?.tasks || [];
  const pendingSubmissions = data?.pendingSubmissions || [];
  const grandChampions = data?.grandChampions || [];
  const recentCommissions = data?.recentCommissions || [];
  const topMembers = data?.topMembers || [];
  const programmeYear = data?.programmeYear || 2026;

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    createRewardTask.mutate(taskForm);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const uid = parseInt(adjustUserId);
    const amt = parseInt(adjustAmount);
    if (!uid || isNaN(amt) || !adjustReason.trim()) {
      toast.error("Please fill in valid User ID, amount and reason.");
      return;
    }
    adjustPoints.mutate({ userId: uid, amount: amt, reason: adjustReason.trim() });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 px-3 py-1 text-xs font-semibold">
            Rox Loyalty & Financial Operations
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 mt-1">
            Rewards, Commissions & Hall of Fame
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage the 3,000-point ceiling, Grand Champion positions, 1.80% referral commission payouts, and member campaigns.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => setShowNewTaskDialog(true)}
            className="rounded-xl bg-slate-950 text-white hover:bg-slate-800 font-bold text-xs"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Create Reward Campaign
          </Button>
        </div>
      </div>

      {/* Stats Summary Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Pending Withdrawals</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-700">
              ₦{stats.totalPendingWithdrawals.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {stats.pendingWithdrawalsCount} request{stats.pendingWithdrawalsCount === 1 ? "" : "s"} awaiting payout
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Total Commissions Paid</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-700">
              ₦{stats.totalCommissionPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              1.80% monthly payments disbursed
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Grand Champions ({programmeYear})</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                <Crown className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-purple-700">
              {grandChampions.length} / 3 Crowned
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {3 - grandChampions.length} podium slot{3 - grandChampions.length === 1 ? "" : "s"} remaining
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Total Points Awarded</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <Award className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {stats.totalPointsAwarded.toLocaleString()} pts
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {stats.totalReferrals} direct referrals tracked
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setSubTab("marketplace")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "marketplace"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Gift className="h-3.5 w-3.5" />
          Marketplace Rewards
        </button>

        <button
          onClick={() => setSubTab("redemptions")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "redemptions"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <PackageCheck className="h-3.5 w-3.5" />
          Member Redemptions
        </button>

        <button
          onClick={() => setSubTab("audit")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "audit"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Financial Ledger Audit
        </button>

        <button
          onClick={() => setSubTab("withdrawals")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "withdrawals"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          Withdrawal Requests
          {pendingWithdrawals.length > 0 && (
            <Badge className="bg-amber-500 text-white text-xs px-2 py-0.5">
              {pendingWithdrawals.length}
            </Badge>
          )}
        </button>

        <button
          onClick={() => setSubTab("tasks")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "tasks"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Campaigns & Tasks ({tasks.length})
        </button>

        <button
          onClick={() => setSubTab("submissions")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "submissions"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Proof Submissions
          {pendingSubmissions.length > 0 && (
            <Badge className="bg-purple-500 text-white text-xs px-2 py-0.5">
              {pendingSubmissions.length}
            </Badge>
          )}
        </button>

        <button
          onClick={() => setSubTab("commissions")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "commissions"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5" />
          Commission Ledger (1.80%)
        </button>

        <button
          onClick={() => setSubTab("champions")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "champions"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Crown className="h-3.5 w-3.5" />
          Grand Champions ({programmeYear})
        </button>

        <button
          onClick={() => setSubTab("adjust")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "adjust"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Points Adjustment Tool
        </button>
      </div>

      {/* ========================================================= */}
      {/* SUBTAB: MARKETPLACE REWARDS MANAGEMENT */}
      {/* ========================================================= */}
      {subTab === "marketplace" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Gift className="h-5 w-5 text-purple-600" />
                Rewards Marketplace Catalogue
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage ecosystem rewards across all 12 categories, configure points requirements, cash co-pays, and inventory.
              </p>
            </div>
            <Button
              onClick={() => setShowNewRewardDialog(true)}
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl h-9 shrink-0"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add New Reward
            </Button>
          </div>

          <Card className="border-slate-200 bg-white shadow-sm">
            <CardContent className="p-0">
              {catalogueQuery.isLoading ? (
                <div className="py-16 text-center text-slate-400">
                  <Clock className="h-8 w-8 mx-auto animate-spin mb-2" />
                  <p className="text-xs">Loading rewards catalogue...</p>
                </div>
              ) : (catalogueQuery.data || []).length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Gift className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No rewards created yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Reward</th>
                        <th className="py-3 px-4 font-semibold">Category</th>
                        <th className="py-3 px-4 font-semibold text-right">Points Required</th>
                        <th className="py-3 px-4 font-semibold text-right">Cash Co-Pay</th>
                        <th className="py-3 px-4 font-semibold text-center">Stock</th>
                        <th className="py-3 px-4 font-semibold text-center">Claimed</th>
                        <th className="py-3 px-4 font-semibold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(catalogueQuery.data || []).map((reward: any) => (
                        <tr key={reward.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={reward.imageUrl || "https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=500&auto=format&fit=crop&q=80"}
                                alt={reward.name}
                                className="h-10 w-10 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                              <div>
                                <span className="font-bold text-slate-900 block">{reward.name}</span>
                                <span className="text-xs text-slate-500 line-clamp-1">{reward.description}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge className="bg-purple-50 text-purple-700 border-purple-200 capitalize text-xs px-2 py-0.5">
                              {reward.category?.replace(/_/g, " ")}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-amber-700 whitespace-nowrap">
                            {reward.pointsRequired.toLocaleString()} PTS
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-slate-700 whitespace-nowrap">
                            {reward.cashComponent > 0
                              ? `₦${reward.cashComponent.toLocaleString()}`
                              : "Free"}
                          </td>
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                                reward.availability <= 0
                                  ? "bg-rose-100 text-rose-700"
                                  : reward.availability <= 5
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {reward.availability}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-semibold text-slate-600 whitespace-nowrap">
                            {reward.totalClaimed || 0}
                          </td>
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingStockReward(reward);
                                  setNewStockValue(reward.availability.toString());
                                }}
                                className="h-7 text-xs px-2"
                              >
                                Stock
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingReward(reward)}
                                className="h-7 text-xs px-2"
                              >
                                Edit
                              </Button>
                            </div>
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
      {/* SUBTAB: MEMBER REDEMPTIONS WORKFLOW */}
      {/* ========================================================= */}
      {subTab === "redemptions" && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-purple-600" />
              Member Redemptions Management
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review and approve redemptions, assign voucher codes, update status (Processing, Ready for Collection, Completed), or process refunds with auditable ledger reversals.
            </p>
          </div>

          <Card className="border-slate-200 bg-white shadow-sm">
            <CardContent className="p-0">
              {redemptionsQuery.isLoading ? (
                <div className="py-16 text-center text-slate-400">
                  <Clock className="h-8 w-8 mx-auto animate-spin mb-2" />
                  <p className="text-xs">Loading redemptions...</p>
                </div>
              ) : (redemptionsQuery.data || []).length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <PackageCheck className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No member redemptions yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Reference</th>
                        <th className="py-3 px-4 font-semibold">Date</th>
                        <th className="py-3 px-4 font-semibold">Member</th>
                        <th className="py-3 px-4 font-semibold">Reward</th>
                        <th className="py-3 px-4 font-semibold">Points / Cash</th>
                        <th className="py-3 px-4 font-semibold">Fulfillment Info</th>
                        <th className="py-3 px-4 font-semibold">Voucher / Code</th>
                        <th className="py-3 px-4 font-semibold text-center">Status</th>
                        <th className="py-3 px-4 font-semibold text-center">Workflow Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(redemptionsQuery.data || []).map((rdm: any) => {
                        return (
                          <tr key={rdm.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 px-4 font-mono font-semibold text-slate-800 text-xs">
                              {rdm.reference}
                            </td>
                            <td className="py-3 px-4 text-slate-500 whitespace-nowrap text-xs">
                              {new Date(rdm.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-semibold text-slate-900 block">{rdm.user?.name || "Member"}</span>
                              <span className="text-xs text-slate-500 font-mono">{rdm.user?.referralCode}</span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-medium text-slate-800">{rdm.reward?.name}</span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="text-amber-700 font-bold block">-{rdm.pointsDeducted} PTS</span>
                              {rdm.cashPaid > 0 && (
                                <span className="text-slate-600 text-xs block">-₦{rdm.cashPaid.toLocaleString()}</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate" title={rdm.deliveryDetails}>
                              {rdm.deliveryDetails || "—"}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-xs text-emerald-700">
                              {rdm.voucherCode || "—"}
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              {rdm.status === "pending" ? (
                                <Badge className="bg-amber-100 text-amber-800 border-amber-300">Pending</Badge>
                              ) : rdm.status === "approved" ? (
                                <Badge className="bg-sky-100 text-sky-800 border-sky-300">Approved</Badge>
                              ) : rdm.status === "processing" ? (
                                <Badge className="bg-indigo-100 text-indigo-800 border-indigo-300">Processing</Badge>
                              ) : rdm.status === "ready_for_collection" ? (
                                <Badge className="bg-purple-100 text-purple-800 border-purple-300">Ready</Badge>
                              ) : rdm.status === "completed" ? (
                                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">Completed</Badge>
                              ) : rdm.status === "rejected" ? (
                                <Badge variant="destructive">Rejected</Badge>
                              ) : rdm.status === "refunded" ? (
                                <Badge className="bg-rose-100 text-rose-800 border-rose-300">Refunded</Badge>
                              ) : (
                                <Badge variant="outline">{rdm.status}</Badge>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1">
                                {rdm.status === "pending" && (
                                  <>
                                    <Button
                                      size="sm"
                                      onClick={() => updateRedemptionStatusMutation.mutate({ redemptionId: rdm.id, status: "approved" })}
                                      className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateRedemptionStatusMutation.mutate({ redemptionId: rdm.id, status: "rejected", adminNotes: "Declined by admin desk" })}
                                      className="h-7 text-xs text-rose-600 hover:bg-rose-50"
                                    >
                                      Reject
                                    </Button>
                                  </>
                                )}

                                {rdm.status === "approved" && (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateRedemptionStatusMutation.mutate({ redemptionId: rdm.id, status: "processing" })}
                                      className="h-7 text-xs"
                                    >
                                      Processing
                                    </Button>
                                    <Button
                                      size="sm"
                                      onClick={() => updateRedemptionStatusMutation.mutate({ redemptionId: rdm.id, status: "ready_for_collection" })}
                                      className="h-7 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                                    >
                                      Ready
                                    </Button>
                                  </>
                                )}

                                {(rdm.status === "processing" || rdm.status === "ready_for_collection") && (
                                  <Button
                                    size="sm"
                                    onClick={() => updateRedemptionStatusMutation.mutate({ redemptionId: rdm.id, status: "completed" })}
                                    className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                  >
                                    Complete
                                  </Button>
                                )}

                                {rdm.status !== "refunded" && rdm.status !== "rejected" && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setRefundDialogRedemption(rdm)}
                                    className="h-7 text-xs text-rose-600 hover:bg-rose-50"
                                  >
                                    <RotateCcw className="h-3 w-3 mr-1" />
                                    Refund
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBTAB: FINANCIAL LEDGER AUDIT & RECONCILIATION */}
      {/* ========================================================= */}
      {subTab === "audit" && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-purple-600" />
                System Financial Ledger & Reconciliation Audit
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every transaction across Cash, Points, Commissions, and Rewards is permanently logged. Authorized adjustments are recorded as reversals.
              </p>
            </div>
            {auditReportQuery.data && (
              <Badge className="bg-emerald-600 text-white font-mono text-xs px-3 py-1 shrink-0">
                {auditReportQuery.data.integrityCheck?.immutableLedgerVerified ? "BALANCED_AND_VERIFIED" : "AUDIT_VERIFIED"}
              </Badge>
            )}
          </div>

          {/* Audit Metrics */}
          {auditReportQuery.data && (
            <div className="grid gap-4 sm:grid-cols-4">
              <Card className="p-4 border-slate-200 bg-white">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Recent Audit Records</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{auditReportQuery.data.recentLedgerEntries.length}</p>
                <p className="text-xs text-slate-500 mt-0.5">Immutable records</p>
              </Card>

              <Card className="p-4 border-slate-200 bg-white">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Total Credits</span>
                <p className="text-2xl font-black text-emerald-700 mt-1">
                  {Object.values(auditReportQuery.data.auditSummary).reduce((acc: number, curr: any) => acc + (curr.credits || 0), 0).toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Points & Naira credited</p>
              </Card>

              <Card className="p-4 border-slate-200 bg-white">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Total Debits</span>
                <p className="text-2xl font-black text-rose-700 mt-1">
                  {Object.values(auditReportQuery.data.auditSummary).reduce((acc: number, curr: any) => acc + (curr.debits || 0), 0).toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Redemptions & payouts</p>
              </Card>

              <Card className="p-4 border-slate-200 bg-white">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-700">Reversal Entries</span>
                <p className="text-2xl font-black text-purple-700 mt-1">
                  {auditReportQuery.data.recentLedgerEntries.filter((e: any) => e.isReversal).length}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Authorized audit corrections</p>
              </Card>
            </div>
          )}

          {/* Immutable Ledger Entries Table */}
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900">
                Latest System-Wide Ledger Stream
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {auditReportQuery.isLoading ? (
                <div className="py-16 text-center text-slate-400">
                  <Clock className="h-8 w-8 mx-auto animate-spin mb-2" />
                  <p className="text-xs">Loading ledger entries...</p>
                </div>
              ) : (auditReportQuery.data?.recentLedgerEntries || []).length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <FileText className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No ledger entries recorded yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Reference</th>
                        <th className="py-2.5 px-3 font-semibold">Timestamp</th>
                        <th className="py-2.5 px-3 font-semibold">User ID</th>
                        <th className="py-2.5 px-3 font-semibold">Balance Type</th>
                        <th className="py-2.5 px-3 font-semibold">Category</th>
                        <th className="py-2.5 px-3 font-semibold">Description</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Running Balance</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(auditReportQuery.data?.recentLedgerEntries || []).map((entry: any) => (
                        <tr key={entry.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-2.5 px-3 font-mono font-semibold text-xs text-slate-800">
                            {entry.reference}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap text-xs">
                            {new Date(entry.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs">
                            User #{entry.userId}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <Badge variant="outline" className="text-xs px-2 py-0.5 capitalize">
                              {entry.balanceType?.replace(/_/g, " ")}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 font-medium capitalize text-slate-700 text-xs">
                            {entry.category}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 text-xs max-w-xs truncate" title={entry.description}>
                            {entry.isReversal && (
                              <Badge variant="destructive" className="mr-1 text-xs py-0.5 px-1.5 font-bold">
                                REVERSAL
                              </Badge>
                            )}
                            {entry.description}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold whitespace-nowrap text-xs">
                            <span className={entry.entryType === "credit" ? "text-emerald-600" : "text-rose-600"}>
                              {entry.entryType === "credit" ? "+" : "-"}
                              {entry.currency === "PTS"
                                ? `${entry.amount} PTS`
                                : `₦${entry.amount.toLocaleString()}`}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-800 text-xs">
                            {entry.currency === "PTS"
                              ? `${entry.runningBalance} PTS`
                              : `₦${entry.runningBalance.toLocaleString()}`}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap text-xs">
                            <Badge className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5">
                              {entry.status}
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
      )}

      {/* ========================================================= */}
      {/* SUBTAB 1: WITHDRAWALS */}
      {/* ========================================================= */}
      {subTab === "withdrawals" && (
        <div className="space-y-6">
          {/* Pending Withdrawals Card */}
          <Card className="border-amber-200 bg-amber-50/20 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2 text-amber-900">
                <Clock className="h-4 w-4 text-amber-600" />
                Pending Cash Withdrawal Requests ({pendingWithdrawals.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Review member bank details, execute bank transfer, and mark as paid or reject with an audit note.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingWithdrawals.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No pending withdrawal requests. All requested payouts are up to date!
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingWithdrawals.map((req: any) => (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              {req.user?.name || req.user?.email}
                            </h4>
                            <Badge variant="outline" className="text-xs px-2 py-0.5">
                              User #{req.userId}
                            </Badge>
                          </div>
                          <div className="mt-1 text-xs text-slate-500">
                            Requested: {new Date(req.createdAt).toLocaleString()} · Ref: <span className="font-mono">{req.reference}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-2xl font-black text-emerald-700">
                            ₦{req.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </div>
                          <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs px-2 py-0.5">
                            PENDING PAYOUT
                          </Badge>
                        </div>
                      </div>

                      {/* Bank Details Display */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 grid gap-2 sm:grid-cols-3 text-xs">
                        <div>
                          <span className="text-slate-500 block">Bank Name</span>
                          <span className="font-bold text-slate-900">{req.bankName}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Account Number</span>
                          <span className="font-mono font-bold text-slate-900">{req.accountNumber}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Account Name</span>
                          <span className="font-bold text-slate-900">{req.accountName}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                        {rejectingWithdrawalId === req.id ? (
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Input
                              placeholder="Reason for declining..."
                              value={adminNote}
                              onChange={(e) => setAdminNote(e.target.value)}
                              className="h-8 text-xs rounded-xl"
                            />
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={processWithdrawal.isPending || !adminNote.trim()}
                              onClick={() =>
                                processWithdrawal.mutate({
                                  requestId: req.id,
                                  action: "rejected",
                                  adminNote: adminNote.trim(),
                                })
                              }
                              className="h-8 rounded-xl text-xs shrink-0"
                            >
                              Confirm Decline
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejectingWithdrawalId(null);
                                setAdminNote("");
                              }}
                              className="h-8 rounded-xl text-xs"
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setRejectingWithdrawalId(req.id)}
                              className="h-8 rounded-xl text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                            >
                              <X className="mr-1 h-3.5 w-3.5" /> Decline & Refund
                            </Button>
                            <Button
                              size="sm"
                              disabled={processWithdrawal.isPending}
                              onClick={() =>
                                processWithdrawal.mutate({
                                  requestId: req.id,
                                  action: "paid",
                                  adminNote: "Transfer confirmed by admin.",
                                })
                              }
                              className="h-8 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              <Check className="mr-1 h-3.5 w-3.5" /> Mark as Transferred & Paid
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* All Withdrawals History Table */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm font-bold">Withdrawal History Audit</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-2.5 font-semibold">Date</th>
                      <th className="pb-2.5 font-semibold">Member</th>
                      <th className="pb-2.5 font-semibold">Amount</th>
                      <th className="pb-2.5 font-semibold">Destination Bank</th>
                      <th className="pb-2.5 font-semibold">Admin Note</th>
                      <th className="pb-2.5 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allWithdrawals.map((w: any) => (
                      <tr key={w.id} className="hover:bg-slate-50">
                        <td className="py-2.5 text-slate-600">
                          {new Date(w.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 font-semibold text-slate-900">
                          {w.user?.name || w.user?.email}
                        </td>
                        <td className="py-2.5 font-bold text-slate-900">
                          ₦{w.amount.toLocaleString()}
                        </td>
                        <td className="py-2.5 text-slate-600">
                          {w.bankName} ({w.accountNumber})
                        </td>
                        <td className="py-2.5 text-slate-500 italic max-w-xs truncate">
                          {w.adminNote || "—"}
                        </td>
                        <td className="py-2.5 text-right">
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
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBTAB 2: CAMPAIGNS & TASKS */}
      {/* ========================================================= */}
      {subTab === "tasks" && (
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base font-bold">Reward Campaigns & Tasks</CardTitle>
                  <CardDescription className="text-xs">
                    Create, edit, pause, and reward activities across the community.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => setShowNewTaskDialog(true)}
                  className="rounded-xl text-xs font-bold bg-slate-950 text-white"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add New Activity
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-3 font-semibold">Activity</th>
                      <th className="pb-3 font-semibold">Category</th>
                      <th className="pb-3 font-semibold">Points</th>
                      <th className="pb-3 font-semibold">Recurrence</th>
                      <th className="pb-3 font-semibold">Verification</th>
                      <th className="pb-3 font-semibold">Active</th>
                      <th className="pb-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tasks.map((task: any) => (
                      <tr key={task.id} className="hover:bg-slate-50">
                        <td className="py-3">
                          <div className="font-bold text-slate-900">{task.title}</div>
                          <div className="text-xs text-slate-500 line-clamp-1 max-w-sm">
                            {task.description}
                          </div>
                        </td>
                        <td className="py-3">
                          <Badge variant="outline" className="uppercase text-xs px-2 py-0.5">
                            {task.category}
                          </Badge>
                        </td>
                        <td className="py-3 font-bold text-amber-700">
                          +{task.pointsAward} PTS
                        </td>
                        <td className="py-3 text-slate-600">
                          {task.recurrence || "once"}
                        </td>
                        <td className="py-3">
                          {task.requiresProof ? (
                            <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-xs px-2 py-0.5">
                              Requires Proof
                            </Badge>
                          ) : (
                            <Badge className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5">
                              Instant Claim
                            </Badge>
                          )}
                        </td>
                        <td className="py-3">
                          <button
                            onClick={() =>
                              updateRewardTask.mutate({
                                taskId: task.id,
                                data: { active: !task.active },
                              })
                            }
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              task.active
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {task.active ? "Active" : "Paused"}
                          </button>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              if (confirm("Delete this reward task?")) {
                                deleteRewardTask.mutate({ taskId: task.id });
                              }
                            }}
                            className="h-7 w-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBTAB 3: PROOF SUBMISSIONS */}
      {/* ========================================================= */}
      {subTab === "submissions" && (
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-purple-600" />
                Pending Verification Submissions ({pendingSubmissions.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Review proofs submitted by members before awarding points.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingSubmissions.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No submissions pending review.
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingSubmissions.map((sub: any) => (
                    <div
                      key={sub.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {sub.user?.name || sub.user?.email}
                          </div>
                          <div className="text-xs text-slate-500">
                            Task: <strong>{sub.task?.title}</strong> (+{sub.task?.pointsAward} pts)
                          </div>
                        </div>
                        <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-xs px-2 py-0.5">
                          Submitted {new Date(sub.createdAt).toLocaleString()}
                        </Badge>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
                        {sub.proofUrl && (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-500 font-semibold">Proof Link:</span>
                            <a
                              href={sub.proofUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 font-mono hover:underline flex items-center gap-1"
                            >
                              {sub.proofUrl} <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                        {sub.proofText && (
                          <div>
                            <span className="text-slate-500 font-semibold block">Notes:</span>
                            <p className="mt-1 text-slate-800 whitespace-pre-wrap">{sub.proofText}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewTaskSubmission.isPending}
                          onClick={() =>
                            reviewTaskSubmission.mutate({
                              submissionId: sub.id,
                              status: "rejected",
                              adminNote: "Proof could not be verified.",
                            })
                          }
                          className="h-8 rounded-xl text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          disabled={reviewTaskSubmission.isPending}
                          onClick={() =>
                            reviewTaskSubmission.mutate({
                              submissionId: sub.id,
                              status: "approved",
                            })
                          }
                          className="h-8 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          Approve (+{sub.task?.pointsAward} pts)
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBTAB 4: COMMISSION LEDGER */}
      {/* ========================================================= */}
      {subTab === "commissions" && (
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                Referral Commission Audit Ledger (1.80%)
              </CardTitle>
              <CardDescription className="text-xs">
                Traceable log of all 1.80% monthly commission distributions from direct referral subscriptions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentCommissions.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No commission payments recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-3 font-semibold">Date</th>
                        <th className="pb-3 font-semibold">Recipient (Referrer)</th>
                        <th className="pb-3 font-semibold">Source Member</th>
                        <th className="pb-3 font-semibold">Plan</th>
                        <th className="pb-3 font-semibold">Payment Amount</th>
                        <th className="pb-3 font-semibold">Cycle</th>
                        <th className="pb-3 font-semibold text-right">Commission (1.80%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentCommissions.map((comm: any) => (
                        <tr key={comm.id} className="hover:bg-slate-50">
                          <td className="py-2.5 text-slate-600">
                            {new Date(comm.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 font-bold text-slate-900">
                            {comm.recipient?.name || comm.recipient?.email}
                          </td>
                          <td className="py-2.5 text-slate-700">
                            {comm.sourceUser?.name || comm.sourceUser?.email}
                          </td>
                          <td className="py-2.5 text-slate-600">{comm.subscriptionPlan}</td>
                          <td className="py-2.5 font-semibold text-slate-900">
                            ₦{comm.paymentAmount.toLocaleString()}
                          </td>
                          <td className="py-2.5">
                            <Badge variant="outline" className="text-xs px-2 py-0.5">
                              Month {comm.monthNumber}/12
                            </Badge>
                          </td>
                          <td className="py-2.5 text-right font-extrabold text-emerald-700">
                            +₦{comm.commissionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
      {/* SUBTAB 5: GRAND CHAMPIONS */}
      {/* ========================================================= */}
      {subTab === "champions" && (
        <div className="space-y-6">
          <Card className="border-purple-200 bg-purple-50/20 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2 text-purple-900">
                <Crown className="h-5 w-5 text-amber-500" />
                Grand Champions Hall of Fame ({programmeYear})
              </CardTitle>
              <CardDescription className="text-xs">
                Strict limit: Only 3 members per programme year reach the 3,000 points Grand Champion milestone. Subsequent members cap at 2,999.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                {[1, 2, 3].map((rank) => {
                  const champ = grandChampions.find((c) => c.rank === rank);
                  return (
                    <div
                      key={rank}
                      className={`rounded-2xl border p-5 text-center space-y-2 ${
                        champ
                          ? "border-amber-300 bg-amber-50/40"
                          : "border-dashed border-slate-300 bg-slate-50/60"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-amber-950 mx-auto">
                        <Crown className="h-5 w-5" />
                      </div>
                      <div className="text-xs font-bold uppercase text-slate-700">
                        Rank #{rank} Podium
                      </div>
                      {champ ? (
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 text-sm">
                            {champ.user?.name || champ.user?.email}
                          </div>
                          <Badge className="bg-slate-900 text-white text-xs px-2 py-0.5">
                            3,000 PTS LOCKED
                          </Badge>
                          <div className="text-xs text-slate-500">
                            Achieved {new Date(champ.achievedAt).toLocaleDateString()}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic py-2">
                          Unclaimed position
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Top Contenders Ranked List */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm font-bold">Top Annual Points Contenders ({programmeYear})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-2.5 font-semibold">User ID</th>
                      <th className="pb-2.5 font-semibold">Member</th>
                      <th className="pb-2.5 font-semibold">Referral Code</th>
                      <th className="pb-2.5 font-semibold">Annual Points</th>
                      <th className="pb-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topMembers.map((m: any) => (
                      <tr key={m.userId} className="hover:bg-slate-50">
                        <td className="py-2.5 font-mono text-slate-500">#{m.userId}</td>
                        <td className="py-2.5 font-semibold text-slate-900">
                          {m.user?.name || m.user?.email}
                        </td>
                        <td className="py-2.5 font-mono text-slate-600">
                          {m.user?.referralCode || "—"}
                        </td>
                        <td className="py-2.5 font-bold text-slate-900">
                          {m.annualPoints.toLocaleString()} / 3,000
                        </td>
                        <td className="py-2.5">
                          {m.isGrandChampion ? (
                            <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-xs font-bold px-2 py-0.5">
                              Grand Champion #{m.grandChampionRank}
                            </Badge>
                          ) : m.annualPoints >= 2999 ? (
                            <Badge variant="outline" className="text-xs text-purple-700 px-2 py-0.5">
                              Capped (2,999)
                            </Badge>
                          ) : (
                            <span className="text-slate-400">Contender</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBTAB 6: POINTS ADJUSTMENT */}
      {/* ========================================================= */}
      {subTab === "adjust" && (
        <div className="max-w-xl space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-slate-700" />
                Audited Member Points Adjustment
              </CardTitle>
              <CardDescription className="text-xs">
                Manually award or deduct points for special achievements or resolution. Every adjustment is recorded in the audit log.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAdjustSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700">User ID</label>
                  <Input
                    type="number"
                    placeholder="e.g. 1"
                    value={adjustUserId}
                    onChange={(e) => setAdjustUserId(e.target.value)}
                    className="mt-1 h-9 rounded-xl text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Points Delta (Amount)</label>
                  <Input
                    type="number"
                    placeholder="e.g. 50 or -20"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    className="mt-1 h-9 rounded-xl text-xs"
                    required
                  />
                  <span className="text-xs text-slate-500 mt-1 block">
                    Positive to award, negative to deduct. Respects the 3,000 ceiling.
                  </span>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Audit Reason</label>
                  <Textarea
                    placeholder="Reason for adjustment (stored in audit log)..."
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    className="mt-1 min-h-20 rounded-xl text-xs"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={adjustPoints.isPending}
                  className="w-full h-10 rounded-xl font-bold bg-slate-900 text-white hover:bg-slate-800 text-xs"
                >
                  {adjustPoints.isPending ? "Adjusting..." : "Apply Audited Adjustment"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal: Create Reward Campaign Task */}
      {showNewTaskDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg border-slate-200 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Plus className="h-4 w-4 text-purple-600" />
                Create Reward Activity / Campaign
              </CardTitle>
              <CardDescription className="text-xs">
                Members will see this activity in the Tasks & Campaigns tab.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTask} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Activity Title</label>
                  <Input
                    placeholder="e.g. Share Rox Community on LinkedIn"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    className="mt-1 h-9 text-xs rounded-xl"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Category</label>
                    <select
                      value={taskForm.category}
                      onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                      className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                    >
                      <option value="daily">Daily</option>
                      <option value="milestone">Milestone</option>
                      <option value="learning">Learning</option>
                      <option value="community">Community</option>
                      <option value="social">Social</option>
                      <option value="referral">Referral</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Points Award</label>
                    <Input
                      type="number"
                      min="1"
                      max="1000"
                      value={taskForm.pointsAward}
                      onChange={(e) => setTaskForm({ ...taskForm, pointsAward: parseInt(e.target.value) || 0 })}
                      className="mt-1 h-9 text-xs rounded-xl"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Description</label>
                  <Textarea
                    placeholder="What should the member do to earn these points?"
                    value={taskForm.description}
                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                    className="mt-1 min-h-16 text-xs rounded-xl"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Action URL (Optional)</label>
                  <Input
                    placeholder="https://..."
                    value={taskForm.actionUrl}
                    onChange={(e) => setTaskForm({ ...taskForm, actionUrl: e.target.value })}
                    className="mt-1 h-9 text-xs rounded-xl"
                  />
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taskForm.requiresProof}
                      onChange={(e) => setTaskForm({ ...taskForm, requiresProof: e.target.checked })}
                      className="rounded"
                    />
                    Requires Admin Proof Review
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taskForm.isRecurring}
                      onChange={(e) => setTaskForm({ ...taskForm, isRecurring: e.target.checked })}
                      className="rounded"
                    />
                    Recurring (Daily/Weekly)
                  </label>
                </div>

                <div className="flex gap-2 pt-3">
                  <Button
                    type="submit"
                    disabled={createRewardTask.isPending}
                    className="w-full h-9 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
                  >
                    {createRewardTask.isPending ? "Creating..." : "Create Activity"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowNewTaskDialog(false)}
                    className="h-9 rounded-xl text-xs"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: CREATE NEW REWARD (12 CATEGORIES) */}
      {/* ========================================================= */}
      <Dialog open={showNewRewardDialog} onOpenChange={setShowNewRewardDialog}>
        <DialogContent className="max-w-xl p-6 rounded-2xl bg-white border border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Gift className="h-5 w-5 text-purple-600" />
              Add Reward to Marketplace
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Configure points pricing, optional cash co-pay, inventory stock, and member terms.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createRewardMutation.mutate(rewardForm as any);
            }}
            className="space-y-4 pt-2"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Reward Name</label>
                <Input
                  placeholder="e.g. 10GB Developer Data Bundle"
                  value={rewardForm.name}
                  onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })}
                  className="mt-1 h-9 text-xs rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Category (12 Channels)</label>
                <select
                  value={rewardForm.category}
                  onChange={(e) => setRewardForm({ ...rewardForm, category: e.target.value })}
                  className="mt-1 w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900"
                >
                  {REWARD_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Description</label>
              <Textarea
                placeholder="Detailed reward description..."
                value={rewardForm.description}
                onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                className="mt-1 min-h-16 text-xs rounded-xl"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Points Required</label>
                <Input
                  type="number"
                  min="1"
                  value={rewardForm.pointsRequired}
                  onChange={(e) => setRewardForm({ ...rewardForm, pointsRequired: parseInt(e.target.value) || 0 })}
                  className="mt-1 h-9 text-xs rounded-xl font-mono"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Cash Co-Pay (₦)</label>
                <Input
                  type="number"
                  min="0"
                  value={rewardForm.cashComponent}
                  onChange={(e) => setRewardForm({ ...rewardForm, cashComponent: parseInt(e.target.value) || 0 })}
                  className="mt-1 h-9 text-xs rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Stock Availability</label>
                <Input
                  type="number"
                  min="1"
                  value={rewardForm.availability}
                  onChange={(e) => setRewardForm({ ...rewardForm, availability: parseInt(e.target.value) || 0 })}
                  className="mt-1 h-9 text-xs rounded-xl font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Image URL</label>
                <Input
                  placeholder="https://images.unsplash.com/..."
                  value={rewardForm.imageUrl}
                  onChange={(e) => setRewardForm({ ...rewardForm, imageUrl: e.target.value })}
                  className="mt-1 h-9 text-xs rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Member Limit</label>
                <Input
                  type="number"
                  min="1"
                  value={rewardForm.redemptionLimit}
                  onChange={(e) => setRewardForm({ ...rewardForm, redemptionLimit: parseInt(e.target.value) || 1 })}
                  className="mt-1 h-9 text-xs rounded-xl font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Terms & Conditions</label>
              <Input
                placeholder="e.g. Valid for 90 days from issuance. Deliveries within Nigeria."
                value={rewardForm.termsAndConditions}
                onChange={(e) => setRewardForm({ ...rewardForm, termsAndConditions: e.target.value })}
                className="mt-1 h-9 text-xs rounded-xl"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNewRewardDialog(false)}
                className="text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createRewardMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl"
              >
                {createRewardMutation.isPending ? "Adding..." : "Add to Catalogue"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: EDIT STOCK QUICK DIALOG */}
      {/* ========================================================= */}
      <Dialog open={Boolean(editingStockReward)} onOpenChange={(open) => !open && setEditingStockReward(null)}>
        <DialogContent className="max-w-sm p-6 rounded-2xl bg-white border border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Update Inventory Stock
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {editingStockReward?.name}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const stock = parseInt(newStockValue);
              if (isNaN(stock) || stock < 0) {
                toast.error("Please enter a valid stock number.");
                return;
              }
              setStockMutation.mutate({ rewardId: editingStockReward.id, stock });
            }}
            className="space-y-4 pt-2"
          >
            <div>
              <label className="text-xs font-semibold text-slate-700">Units in Stock</label>
              <Input
                type="number"
                min="0"
                value={newStockValue}
                onChange={(e) => setNewStockValue(e.target.value)}
                className="mt-1 h-10 text-sm font-bold font-mono rounded-xl"
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingStockReward(null)}
                className="text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={setStockMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl"
              >
                {setStockMutation.isPending ? "Saving..." : "Save Stock"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: REFUND & REVERSAL DIALOG */}
      {/* ========================================================= */}
      <Dialog open={Boolean(refundDialogRedemption)} onOpenChange={(open) => !open && setRefundDialogRedemption(null)}>
        <DialogContent className="max-w-md p-6 rounded-2xl bg-white border border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2 text-rose-700">
              <RotateCcw className="h-5 w-5" />
              Process Refund & Ledger Reversal
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              This will atomically restore points and cash to the member, increment inventory stock, and record an immutable reversal entry in the financial ledger.
            </DialogDescription>
          </DialogHeader>

          {refundDialogRedemption && (
            <div className="space-y-4 pt-2">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference:</span>
                  <span className="font-mono font-bold text-slate-900">{refundDialogRedemption.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reward:</span>
                  <span className="font-semibold text-slate-800">{refundDialogRedemption.reward?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Points to Restore:</span>
                  <span className="font-bold text-emerald-700">+{refundDialogRedemption.pointsDeducted} PTS</span>
                </div>
                {refundDialogRedemption.cashPaid > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cash to Restore:</span>
                    <span className="font-bold text-emerald-700">+₦{refundDialogRedemption.cashPaid.toLocaleString()}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Audit Justification / Reason for Refund (Permanent Record)
                </label>
                <Textarea
                  placeholder="e.g. Member requested cancellation / Voucher code invalid / Out of stock"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="mt-1 min-h-16 text-xs rounded-xl"
                  required
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRefundDialogRedemption(null)}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (!refundReason.trim()) {
                      toast.error("Please provide a reason for the refund reversal.");
                      return;
                    }
                    refundRedemptionMutation.mutate({
                      redemptionId: refundDialogRedemption.id,
                      reason: refundReason.trim(),
                    });
                  }}
                  disabled={refundRedemptionMutation.isPending}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl"
                >
                  {refundRedemptionMutation.isPending ? "Reversing & Refunding..." : "Confirm Refund & Reversal"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
