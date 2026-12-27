"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatNaira } from "@/lib/community-pool-constants";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  TrendingUp,
  Unlock,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

interface PoolInvestorPosition {
  id: number;
  reference: string;
  userId: number;
  memberName: string;
  memberEmail: string;
  userTier: string;
  amount: number;
  tenorMonths: number;
  profitRate: number;
  expectedProfit: number;
  expectedReturn: number;
  paymentStatus: string;
  poolStatus: string;
  paidAt: string | null;
  maturesAt: string | null;
  isDueForPayout: boolean;
  notes: string | null;
  payoutReference: string | null;
  payoutAmount: number | null;
  payoutMethod: string | null;
  paidOutAt: string | null;
  adminNotes: string | null;
  createdAt: string;
  payoutAccount: {
    bankCode: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    paystackRecipientCode: string | null;
    autoPayoutEnabled: boolean;
    verified: boolean;
  } | null;
}

export function AdminCommunityPoolManagement() {
  const [loading, setLoading] = useState(true);
  const [contributions, setContributions] = useState<PoolInvestorPosition[]>([]);
  const [kpis, setKpis] = useState({
    totalPrincipal: 0,
    totalExpectedProfit: 0,
    totalExpectedReturn: 0,
    paidOutTotal: 0,
    activeCount: 0,
    maturedCount: 0,
    paidOutCount: 0,
    pendingCount: 0,
    uniqueInvestorsCount: 0,
    dueForAutoPayoutCount: 0,
  });

  const [statusFilter, setStatusFilter] = useState("all");
  const [tenorFilter, setTenorFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [processingBatch, setProcessingBatch] = useState(false);
  const [isPoolOpen, setIsPoolOpen] = useState(false);
  const [poolStatusUpdatedAt, setPoolStatusUpdatedAt] = useState<string | null>(null);
  const [poolStatusUpdatedBy, setPoolStatusUpdatedBy] = useState<string | null>(null);
  const [togglingPoolStatus, setTogglingPoolStatus] = useState(false);

  // Action modal state
  const [selectedPosition, setSelectedPosition] = useState<PoolInvestorPosition | null>(null);
  const [adminNotesInput, setAdminNotesInput] = useState("");
  const [manualRefInput, setManualRefInput] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadInvestors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        action: "admin_list",
        status: statusFilter,
        tenor: tenorFilter,
        search: searchQuery,
      });
      const res = await fetch(`/api/community-pool?${params.toString()}`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setKpis(json.kpis || kpis);
        setContributions(json.contributions || []);
        setIsPoolOpen(Boolean(json.isPoolOpen));
        setPoolStatusUpdatedAt(json.poolStatusUpdatedAt || null);
        setPoolStatusUpdatedBy(json.poolStatusUpdatedBy || null);
      } else {
        toast.error(json?.error || "Could not load community pool investors.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Network error loading community pool data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvestors();
  }, [statusFilter, tenorFilter]);

  const handleTogglePoolStatus = async (nextOpen: boolean) => {
    setTogglingPoolStatus(true);
    try {
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin_set_pool_status",
          isOpen: nextOpen,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setIsPoolOpen(Boolean(json.isPoolOpen));
        setPoolStatusUpdatedAt(json.updatedAt || new Date().toISOString());
        setPoolStatusUpdatedBy(json.updatedByName || json.updatedByEmail || null);
        window.dispatchEvent(new CustomEvent("community-pool-updated"));
        toast.success(
          json.message || (nextOpen ? "Community Pool opened for contributions." : "Community Pool frozen.")
        );
      } else {
        toast.error(json?.error || "Could not update Community Pool status.");
      }
    } catch {
      toast.error("Network error updating Community Pool status.");
    } finally {
      setTogglingPoolStatus(false);
    }
  };

  const handleBatchAutoPayout = async () => {
    setProcessingBatch(true);
    try {
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "admin_process_matured" }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        if (json.processed === 0) {
          toast.info("No matured positions with auto-payout enabled are currently due.");
        } else {
          toast.success(
            `Processed ${json.processed} matured positions: ${json.succeeded} paid out, ${json.failed} failed.`
          );
        }
        await loadInvestors();
      } else {
        toast.error(json?.error || "Failed to process matured auto-payouts.");
      }
    } catch {
      toast.error("Network error running automatic payout batch.");
    } finally {
      setProcessingBatch(false);
    }
  };

  const handleUpdatePosition = async (updateAction: "mark_matured" | "cancel" | "save_notes") => {
    if (!selectedPosition) return;
    setSubmittingAction(true);
    try {
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin_update",
          contributionId: selectedPosition.id,
          updateAction,
          adminNotes: adminNotesInput,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        toast.success(json.message || "Contribution updated.");
        setSelectedPosition(null);
        await loadInvestors();
      } else {
        toast.error(json?.error || "Update failed.");
      }
    } catch {
      toast.error("Network error updating contribution.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleExecutePayout = async (mode: "paystack_transfer" | "manual_settlement") => {
    if (!selectedPosition) return;
    setSubmittingAction(true);
    try {
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin_payout",
          contributionId: selectedPosition.id,
          mode,
          manualReference: manualRefInput || undefined,
          adminNotes: adminNotesInput || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        toast.success(json.message || "Payout processed successfully.");
        setSelectedPosition(null);
        await loadInvestors();
      } else {
        toast.error(json?.error || "Payout could not be completed.");
      }
    } catch {
      toast.error("Network error executing payout.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleVerifyPendingPayment = async (reference: string) => {
    setSubmittingAction(true);
    try {
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", reference }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        toast.success("Paystack payment verified and activated.");
        setSelectedPosition(null);
        await loadInvestors();
      } else {
        toast.error(json?.error || "Payment has not cleared on Paystack yet.");
        await loadInvestors();
      }
    } catch {
      toast.error("Could not verify transaction.");
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <TrendingUp className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Community Pool Treasury
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Community Pool Investors &amp; Payouts
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage 9-month (12% profit) and 12-month (15% profit) pool contributors, verify Paystack inflows, monitor withdrawal accounts, and execute automatic or manual maturity payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={togglingPoolStatus || loading}
            onClick={() => handleTogglePoolStatus(!isPoolOpen)}
            className={`rounded-xl text-xs font-bold shadow-xs cursor-pointer ${
              isPoolOpen
                ? "bg-amber-500 hover:bg-amber-600 text-slate-950"
                : "bg-purple-700 hover:bg-purple-800 text-white"
            }`}
          >
            {togglingPoolStatus ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Updating Pool...
              </>
            ) : isPoolOpen ? (
              <>
                <Lock className="mr-1.5 h-3.5 w-3.5" />
                Freeze Community Pool
              </>
            ) : (
              <>
                <Unlock className="mr-1.5 h-3.5 w-3.5" />
                Open Community Pool
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadInvestors}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs font-semibold"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={processingBatch}
            onClick={handleBatchAutoPayout}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            {processingBatch ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Processing Auto-Payouts...
              </>
            ) : (
              <>
                <Zap className="mr-1.5 h-3.5 w-3.5" />
                Run Matured Auto-Payouts ({kpis.dueForAutoPayoutCount})
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Pool Contribution Access Status Bar */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isPoolOpen
            ? "border-emerald-200 bg-emerald-50/70"
            : "border-amber-300/90 bg-amber-50/80"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isPoolOpen ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
            }`}
          >
            {isPoolOpen ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-slate-900">
                Pool Contribution Access: {isPoolOpen ? "OPEN (Live)" : "FROZEN (Paused)"}
              </span>
              <Badge
                className={
                  isPoolOpen
                    ? "bg-emerald-600 text-white text-[11px] font-bold"
                    : "bg-amber-200 text-amber-950 border-amber-300 text-[11px] font-bold"
                }
              >
                {isPoolOpen ? "Accepting Contributions" : "New Deposits Blocked"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              {isPoolOpen
                ? "Members can currently contribute to the 9-month (12%) and 12-month (15%) Community Pool via Paystack."
                : "New contributions are currently frozen for all members. Click 'Open Community Pool' above whenever you are ready to accept inflows."}
              {poolStatusUpdatedAt && (
                <span className="ml-1.5 text-slate-500">
                  · Last updated {new Date(poolStatusUpdatedAt).toLocaleString()}
                  {poolStatusUpdatedBy ? ` by ${poolStatusUpdatedBy}` : ""}
                </span>
              )}
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant={isPoolOpen ? "outline" : "default"}
          disabled={togglingPoolStatus || loading}
          onClick={() => handleTogglePoolStatus(!isPoolOpen)}
          className={`rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
            isPoolOpen
              ? "border-amber-300 bg-white text-amber-900 hover:bg-amber-50"
              : "bg-purple-700 hover:bg-purple-800 text-white"
          }`}
        >
          {isPoolOpen ? "Freeze Pool Now" : "Open Pool at Will"}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Total Principal Pooled</div>
              <div className="mt-1 text-xl font-black text-slate-950 truncate">
                {formatNaira(kpis.totalPrincipal)}
              </div>
              <div className="mt-1 text-xs text-emerald-700 font-semibold">
                {kpis.uniqueInvestorsCount} investor{kpis.uniqueInvestorsCount === 1 ? "" : "s"}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <CircleDollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Projected Maturity Liability</div>
              <div className="mt-1 text-xl font-black text-amber-700 truncate">
                {formatNaira(kpis.totalExpectedReturn)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Profit: +{formatNaira(kpis.totalExpectedProfit)}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Active / Matured Positions</div>
              <div className="mt-1 text-xl font-black text-slate-950">
                {kpis.activeCount} / {kpis.maturedCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Pending Paystack: {kpis.pendingCount}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Total Paid Out</div>
              <div className="mt-1 text-xl font-black text-emerald-700 truncate">
                {formatNaira(kpis.paidOutTotal)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {kpis.paidOutCount} settled payout{kpis.paidOutCount === 1 ? "" : "s"}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadInvestors()}
            placeholder="Search investor name, email, reference, account number..."
            className="pl-9 rounded-xl border-slate-200 text-xs"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Positions</option>
          <option value="due">Due for Payout</option>
          <option value="matured">Marked Matured</option>
          <option value="paid_out">Paid Out</option>
          <option value="pending">Pending Paystack</option>
          <option value="failed">Failed / Cancelled</option>
        </select>

        <div className="flex gap-2">
          <select
            value={tenorFilter}
            onChange={(e) => setTenorFilter(e.target.value)}
            className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Tenors</option>
            <option value="9">9 Months (12%)</option>
            <option value="12">12 Months (15%)</option>
          </select>
          <Button
            type="button"
            variant="outline"
            onClick={loadInvestors}
            className="h-10 rounded-xl border-slate-200 text-xs font-semibold"
          >
            Search
          </Button>
        </div>
      </div>

      {/* Investors & Contributions Table */}
      <Card className="border-slate-200 shadow-xs overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/70 pb-3">
          <CardTitle className="text-base font-bold text-slate-900">
            Investor Positions ({contributions.length})
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Click Manage on any row to verify payment, mark matured, or disburse payout to the investor&apos;s saved withdrawal account.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-purple-600" />
              Loading community pool investors...
            </div>
          ) : contributions.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Wallet className="mx-auto h-10 w-10 text-slate-300" />
              <div className="text-sm font-bold text-slate-900">No community pool contributions match filters</div>
              <p className="text-xs text-slate-500">Adjust your search or status filter above.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="p-3.5 pl-5">Investor</th>
                    <th className="p-3.5">Principal &amp; Tenor</th>
                    <th className="p-3.5">Maturity Return</th>
                    <th className="p-3.5">Withdrawal Account</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Dates</th>
                    <th className="p-3.5 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contributions.map((item) => {
                    const profitPct = Math.round(item.profitRate * 100);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition">
                        <td className="p-3.5 pl-5">
                          <div className="font-bold text-slate-900">{item.memberName}</div>
                          <div className="text-xs text-slate-500">{item.memberEmail}</div>
                          <div className="mt-0.5 font-mono text-xs text-slate-400">{item.reference}</div>
                        </td>

                        <td className="p-3.5 whitespace-nowrap">
                          <div className="font-extrabold text-slate-950">{formatNaira(item.amount)}</div>
                          <Badge variant="outline" className="mt-1 text-xs border-purple-200 text-purple-800">
                            {item.tenorMonths}M · {profitPct}%
                          </Badge>
                        </td>

                        <td className="p-3.5 whitespace-nowrap">
                          <div className="font-extrabold text-emerald-700">
                            {formatNaira(item.expectedReturn)}
                          </div>
                          <div className="text-xs text-slate-500">
                            Profit: +{formatNaira(item.expectedProfit)}
                          </div>
                        </td>

                        <td className="p-3.5">
                          {item.payoutAccount ? (
                            <div className="space-y-0.5">
                              <div className="font-semibold text-slate-900 flex items-center gap-1">
                                <Building2 className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                                <span>{item.payoutAccount.bankName}</span>
                              </div>
                              <div className="font-mono text-xs text-slate-700">
                                {item.payoutAccount.accountNumber} · {item.payoutAccount.accountName}
                              </div>
                              <Badge
                                className={`text-xs px-2 py-0.5 ${
                                  item.payoutAccount.autoPayoutEnabled
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                {item.payoutAccount.autoPayoutEnabled ? "Auto-Payout ON" : "Manual Only"}
                              </Badge>
                            </div>
                          ) : (
                            <span className="text-xs text-amber-700 font-medium">
                              No withdrawal account saved
                            </span>
                          )}
                        </td>

                        <td className="p-3.5 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            <Badge
                              className={`text-xs font-bold px-2 py-0.5 ${
                                item.poolStatus === "paid_out"
                                  ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                                  : item.poolStatus === "matured"
                                  ? "bg-cyan-100 text-cyan-800 border-cyan-200"
                                  : item.paymentStatus === "paid"
                                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                  : item.paymentStatus === "pending"
                                  ? "bg-amber-100 text-amber-800 border-amber-200"
                                  : "bg-rose-100 text-rose-800 border-rose-200"
                              }`}
                            >
                              {item.poolStatus === "paid_out"
                                ? "Paid Out"
                                : item.poolStatus === "matured"
                                ? "Matured"
                                : item.paymentStatus === "paid"
                                ? "Active"
                                : item.paymentStatus === "pending"
                                ? "Pending"
                                : "Cancelled / Failed"}
                            </Badge>
                            {item.isDueForPayout && (
                              <Badge className="bg-rose-100 text-rose-800 border-rose-200 text-xs font-bold px-2 py-0.5">
                                Maturity Reached
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="p-3.5 whitespace-nowrap text-xs text-slate-600">
                          <div>
                            Paid:{" "}
                            {item.paidAt
                              ? new Date(item.paidAt).toLocaleDateString("en-NG", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                              : "—"}
                          </div>
                          <div>
                            Matures:{" "}
                            <span className="font-semibold text-slate-800">
                              {item.maturesAt
                                ? new Date(item.maturesAt).toLocaleDateString("en-NG", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })
                                : "—"}
                            </span>
                          </div>
                        </td>

                        <td className="p-3.5 pr-5 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedPosition(item);
                              setAdminNotesInput(item.adminNotes || "");
                              setManualRefInput(item.payoutReference || "");
                            }}
                            className="h-8 rounded-xl border-purple-200 text-xs font-semibold text-purple-800 hover:bg-purple-50"
                          >
                            Manage
                          </Button>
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

      {/* Manage Position & Payout Modal */}
      <Dialog open={Boolean(selectedPosition)} onOpenChange={(open) => !open && setSelectedPosition(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-purple-700" />
              Manage Pool Position #{selectedPosition?.id}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {selectedPosition?.memberName} ({selectedPosition?.memberEmail}) · Ref: {selectedPosition?.reference}
            </DialogDescription>
          </DialogHeader>

          {selectedPosition && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div>
                  <span className="text-slate-500 block">Principal ({selectedPosition.tenorMonths}M)</span>
                  <span className="text-sm font-black text-slate-950">{formatNaira(selectedPosition.amount)}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block">
                    Total Return (+{Math.round(selectedPosition.profitRate * 100)}%)
                  </span>
                  <span className="text-sm font-black text-emerald-700">
                    {formatNaira(selectedPosition.expectedReturn)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-3.5 space-y-1">
                <div className="font-bold text-purple-950 flex items-center justify-between">
                  <span>Investor Withdrawal Account</span>
                  {selectedPosition.payoutAccount && (
                    <Badge className="bg-white text-purple-800 border-purple-200 text-xs">
                      {selectedPosition.payoutAccount.autoPayoutEnabled ? "Auto-Payout Enabled" : "Auto-Payout Disabled"}
                    </Badge>
                  )}
                </div>
                {selectedPosition.payoutAccount ? (
                  <div className="text-slate-700">
                    <strong>{selectedPosition.payoutAccount.bankName}</strong> ·{" "}
                    <span className="font-mono font-bold">{selectedPosition.payoutAccount.accountNumber}</span> ·{" "}
                    {selectedPosition.payoutAccount.accountName}
                  </div>
                ) : (
                  <div className="text-amber-700 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>No withdrawal account saved by this investor yet.</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 block">Admin Audit Notes</label>
                <Textarea
                  value={adminNotesInput}
                  onChange={(e) => setAdminNotesInput(e.target.value)}
                  placeholder="Optional operational or settlement note..."
                  className="rounded-xl border-slate-200 text-xs"
                  rows={2}
                />
              </div>

              {selectedPosition.paymentStatus === "paid" && selectedPosition.poolStatus !== "paid_out" && (
                <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                  <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                    <Send className="h-4 w-4 text-emerald-700" />
                    <span>Disburse Maturity Payout ({formatNaira(selectedPosition.expectedReturn)})</span>
                  </div>

                  <Input
                    value={manualRefInput}
                    onChange={(e) => setManualRefInput(e.target.value)}
                    placeholder="Optional bank/manual settlement reference (auto-generated if blank)"
                    className="rounded-xl bg-white border-slate-200 text-xs font-mono"
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={submittingAction || !selectedPosition.payoutAccount}
                      onClick={() => handleExecutePayout("paystack_transfer")}
                      className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <Zap className="mr-1.5 h-3.5 w-3.5" />
                      Paystack Auto-Transfer
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={submittingAction || !selectedPosition.payoutAccount}
                      onClick={() => handleExecutePayout("manual_settlement")}
                      className="flex-1 rounded-xl border-emerald-300 text-emerald-800 hover:bg-emerald-50 text-xs font-semibold"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Record Manual Payout
                    </Button>
                  </div>
                </div>
              )}

              {selectedPosition.poolStatus === "paid_out" && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-indigo-900">
                  <div className="font-bold">Payout Disbursed</div>
                  <div className="mt-0.5 text-xs">
                    Amount: {formatNaira(selectedPosition.payoutAmount || selectedPosition.expectedReturn)} · Method:{" "}
                    {selectedPosition.payoutMethod || "paystack_transfer"} · Ref:{" "}
                    <span className="font-mono">{selectedPosition.payoutReference}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex flex-wrap gap-2 pt-2">
            {selectedPosition?.paymentStatus === "pending" && (
              <Button
                type="button"
                size="sm"
                disabled={submittingAction}
                onClick={() => handleVerifyPendingPayment(selectedPosition.reference)}
                className="rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
              >
                Verify Paystack Payment
              </Button>
            )}

            {selectedPosition?.paymentStatus === "paid" && selectedPosition.poolStatus === "active" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={submittingAction}
                onClick={() => handleUpdatePosition("mark_matured")}
                className="rounded-xl border-cyan-300 text-cyan-800 hover:bg-cyan-50 text-xs font-semibold"
              >
                <Clock className="mr-1.5 h-3.5 w-3.5" />
                Mark Matured
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={submittingAction}
              onClick={() => handleUpdatePosition("save_notes")}
              className="rounded-xl text-xs font-semibold"
            >
              Save Notes
            </Button>

            {selectedPosition?.poolStatus !== "paid_out" && selectedPosition?.poolStatus !== "cancelled" && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={submittingAction}
                onClick={() => handleUpdatePosition("cancel")}
                className="rounded-xl text-xs text-rose-600 hover:bg-rose-50"
              >
                Cancel Position
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
