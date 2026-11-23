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
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function AdminRewardsManagement() {
  const [subTab, setSubTab] = useState<"withdrawals" | "tasks" | "submissions" | "commissions" | "champions" | "adjust">("withdrawals");
  const [adminNote, setAdminNote] = useState("");
  const [processingWithdrawalId, setProcessingWithdrawalId] = useState<number | null>(null);
  const [rejectingWithdrawalId, setRejectingWithdrawalId] = useState<number | null>(null);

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
            <Badge className="bg-amber-500 text-white text-[10px] px-1.5 py-0">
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
            <Badge className="bg-purple-500 text-white text-[10px] px-1.5 py-0">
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
                            <Badge variant="outline" className="text-[10px]">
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
                          <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px]">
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
                          <div className="text-[11px] text-slate-500 line-clamp-1 max-w-sm">
                            {task.description}
                          </div>
                        </td>
                        <td className="py-3">
                          <Badge variant="outline" className="uppercase text-[10px]">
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
                            <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px]">
                              Requires Proof
                            </Badge>
                          ) : (
                            <Badge className="bg-slate-100 text-slate-700 text-[10px]">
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
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
                        <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px]">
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
                            <Badge variant="outline" className="text-[10px]">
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
                          <Badge className="bg-slate-900 text-white text-[10px]">
                            3,000 PTS LOCKED
                          </Badge>
                          <div className="text-[10px] text-slate-400">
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
                            <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-bold">
                              Grand Champion #{m.grandChampionRank}
                            </Badge>
                          ) : m.annualPoints >= 2999 ? (
                            <Badge variant="outline" className="text-[10px] text-purple-700">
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
                  <span className="text-[10px] text-slate-400 mt-1 block">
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
    </div>
  );
}
