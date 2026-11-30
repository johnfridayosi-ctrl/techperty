"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import { toast } from "sonner";
import {
  CircleDollarSign,
  CreditCard,
  Wallet,
  RotateCcw,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Building2,
  Calendar,
  Lock,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Receipt,
  Download,
} from "lucide-react";

interface AdminFinanceManagementProps {
  userRole?: string;
  isOwner?: boolean;
}

export function AdminFinanceManagement({ userRole, isOwner }: AdminFinanceManagementProps) {
  const [activeTab, setActiveTab] = useState<"collections" | "subscriptions" | "wallets" | "refunds">("collections");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Refund Modal State
  const [selectedPayment, setSelectedPayment] = useState<any | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [submittingRefund, setSubmittingRefund] = useState(false);

  // Wallet Adjust Modal State
  const [selectedWallet, setSelectedWallet] = useState<any | null>(null);
  const [walletDelta, setWalletDelta] = useState<number>(0);
  const [walletReason, setWalletReason] = useState("");
  const [submittingWallet, setSubmittingWallet] = useState(false);

  const fetchFinanceData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin?action=financial-records");
      const json = await res.json();
      if (json.success) {
        setData(json);
      } else {
        toast.error(json.error || "Failed to load financial records.");
      }
    } catch (err: any) {
      toast.error(err.message || "Network error loading financial data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceData();
  }, []);

  const handleExecuteRefund = async () => {
    if (!selectedPayment) return;
    if (!refundReason.trim()) {
      toast.error("A justification reason is required for financial audit trail.");
      return;
    }

    setSubmittingRefund(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "record-refund",
          paymentId: selectedPayment.id,
          reason: refundReason,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || "Payment marked as refunded.");
        setSelectedPayment(null);
        setRefundReason("");
        fetchFinanceData();
      } else {
        toast.error(json.error || "Failed to process refund.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to execute refund.");
    } finally {
      setSubmittingRefund(false);
    }
  };

  const handleAdjustWallet = async () => {
    if (!selectedWallet) return;
    if (walletDelta === 0) {
      toast.error("Please enter a non-zero adjustment amount.");
      return;
    }
    if (!walletReason.trim()) {
      toast.error("A reason is mandatory for financial ledger adjustments.");
      return;
    }

    setSubmittingWallet(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "adjust-wallet",
          userId: selectedWallet.userId,
          amountDelta: walletDelta,
          reason: walletReason,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || "Wallet balance adjusted.");
        setSelectedWallet(null);
        setWalletDelta(0);
        setWalletReason("");
        fetchFinanceData();
      } else {
        toast.error(json.error || "Failed to adjust wallet.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update wallet balance.");
    } finally {
      setSubmittingWallet(false);
    }
  };

  // Filter payments
  const paymentsList = (data?.payments || []).filter((p: any) => {
    const matchesSearch =
      p.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.reference.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter subscriptions
  const subscriptionsList = (data?.subscriptions || []).filter((s: any) => {
    return (
      s.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.planName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Filter wallets
  const walletsList = (data?.wallets || []).filter((w: any) => {
    return (
      w.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.bankName && w.bankName.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  const refundsList = (data?.payments || []).filter((p: any) => p.status === "refunded");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <CircleDollarSign className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Administrative Treasury
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Financial Records & Ledger
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Real-time reconciliation of Paystack collections, active recurring subscriptions, wallet balances, and refund audit records.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchFinanceData}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : ""}`} />
            Refresh Ledger
          </Button>
          <a
            href="https://dashboard.paystack.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            Paystack Console <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Financial Health Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-emerald-100 bg-gradient-to-br from-white to-emerald-50/30 shadow-xs">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium uppercase tracking-wider">Total Collections</span>
              <CircleDollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₦{Number(data?.stats?.totalCollected || 0).toLocaleString()}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
              <TrendingUp className="h-3.5 w-3.5" /> Verified webhook revenue
            </div>
          </CardContent>
        </Card>

        <Card className="border-rose-100 bg-gradient-to-br from-white to-rose-50/30 shadow-xs">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium uppercase tracking-wider">Refunds & Reversals</span>
              <RotateCcw className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₦{Number(data?.stats?.totalRefunded || 0).toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {refundsList.length} recorded refund transactions
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-100 bg-gradient-to-br from-white to-blue-50/30 shadow-xs">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium uppercase tracking-wider">Active Subscriptions</span>
              <CreditCard className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {data?.stats?.activeSubscriptionsCount ?? 0}
            </div>
            <div className="mt-1 text-xs text-blue-700 font-medium">
              Automated recurring billing active
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-gradient-to-br from-white to-purple-50/30 shadow-xs">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium uppercase tracking-wider">Wallet Reserves</span>
              <Wallet className="h-4 w-4 text-purple-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₦{Number(data?.stats?.totalWalletBalance || 0).toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-purple-700 font-medium">
              Owed commissions: ₦{Number(data?.stats?.totalCommissionsOwed || 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab("collections")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
            activeTab === "collections"
              ? "bg-[#071b42] text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Receipt className="h-3.5 w-3.5" /> Collections ({data?.payments?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab("subscriptions")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
            activeTab === "subscriptions"
              ? "bg-[#071b42] text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" /> Subscriptions ({data?.subscriptions?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab("wallets")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
            activeTab === "wallets"
              ? "bg-[#071b42] text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Wallet className="h-3.5 w-3.5" /> Member Wallet Ledger ({data?.wallets?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab("refunds")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
            activeTab === "refunds"
              ? "bg-[#071b42] text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Refunds & Reversals ({refundsList.length})
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, email, transaction reference..."
            className="pl-9 rounded-xl border-slate-200 text-xs bg-white"
          />
        </div>

        {activeTab === "collections" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        )}
      </div>

      {/* TAB 1: COLLECTIONS */}
      {activeTab === "collections" && (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center justify-between">
              <span>Paystack Verified Payment Records</span>
              <span className="text-xs font-normal text-slate-500">
                Showing {paymentsList.length} of {data?.payments?.length || 0}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center p-12 text-xs text-slate-500">
                <RefreshCw className="mr-2 h-4 w-4 animate-spin text-emerald-600" /> Loading payment records...
              </div>
            ) : paymentsList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No payment transactions match the filter criteria.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {paymentsList.map((p: any) => (
                  <div
                    key={p.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/60 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-xs">{p.userName}</span>
                        <span className="text-slate-400 text-xs">({p.userEmail})</span>
                        <MembershipTierBadge tier={p.membershipTier} />
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
                        <span>Ref: {p.reference}</span>
                        <span>·</span>
                        <span>{p.createdAt ? new Date(p.createdAt).toLocaleString() : "Date N/A"}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <div className="text-right">
                        <div className="font-bold text-slate-900 text-sm">
                          ₦{Number(p.amount).toLocaleString()}
                        </div>
                        <Badge
                          className={`text-xs font-semibold uppercase px-2 py-0.5 ${
                            p.status === "success"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : p.status === "refunded"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {p.status}
                        </Badge>
                      </div>

                      {p.status === "success" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedPayment(p)}
                          className="h-8 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50 text-xs"
                        >
                          <RotateCcw className="mr-1 h-3 w-3" /> Refund
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 2: SUBSCRIPTIONS */}
      {activeTab === "subscriptions" && (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-semibold text-slate-900">
              Recurring Membership Subscriptions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {subscriptionsList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No subscription records found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {subscriptionsList.map((s: any) => (
                  <div
                    key={s.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/60 transition"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 text-xs flex items-center gap-2">
                        <span>{s.userName}</span>
                        <span className="text-slate-400 font-normal">({s.userEmail})</span>
                        <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5 bg-purple-50 text-purple-700 border-purple-200">
                          {s.planName}
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 flex items-center gap-2">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        <span>
                          Period: {s.currentPeriodStart ? new Date(s.currentPeriodStart).toLocaleDateString() : "—"} to{" "}
                          {s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString() : "—"}
                        </span>
                        {s.cancelAtPeriodEnd && (
                          <span className="text-amber-600 font-medium">· Cancels at term end</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <Badge
                        className={`text-xs font-semibold px-2 py-0.5 ${
                          s.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {s.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: WALLETS */}
      {activeTab === "wallets" && (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-semibold text-slate-900">
              Member Wallet Accounts & Commission Balances
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {walletsList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No active member wallets found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {walletsList.map((w: any) => (
                  <div
                    key={w.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/60 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-xs">{w.userName}</span>
                        <span className="text-slate-400 text-xs">({w.userEmail})</span>
                        <MembershipTierBadge tier={w.membershipTier} />
                      </div>
                      {w.bankName ? (
                        <div className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Building2 className="h-3 w-3 text-slate-400" />
                          <span>
                            {w.bankName} · {w.accountNumber} ({w.accountName})
                          </span>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic">No payout bank details linked</div>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Available Balance</div>
                        <div className="font-bold text-slate-900 text-sm">
                          ₦{Number(w.balance).toLocaleString()}
                        </div>
                        <div className="text-xs font-medium text-purple-600">
                          Commissions: ₦{Number(w.commissionBalance).toLocaleString()}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedWallet(w)}
                        className="h-8 rounded-lg border-purple-200 text-purple-700 hover:bg-purple-50 text-xs"
                      >
                        Adjust Balance
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: REFUNDS & REVERSALS */}
      {activeTab === "refunds" && (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-rose-600" />
              Recorded Payment Refunds & Charge Reversals
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {refundsList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No refunded transactions on record.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {refundsList.map((r: any) => (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/60 transition"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 text-xs">
                        {r.userName} <span className="text-slate-400 font-normal">({r.userEmail})</span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        Ref: {r.reference} · Payment #{r.id}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-rose-600 text-sm">
                        -₦{Number(r.amount).toLocaleString()}
                      </div>
                      <Badge className="text-xs font-semibold px-2 py-0.5 bg-rose-50 text-rose-700 border-rose-200">
                        Refunded
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Refund Confirmation Modal */}
      <Dialog open={Boolean(selectedPayment)} onOpenChange={(open) => !open && setSelectedPayment(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              Confirm Payment Refund
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              This action marks Payment #{selectedPayment?.id} as refunded in the system ledger and records an audit log.
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-medium text-slate-800">{selectedPayment.userName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-bold text-slate-900">₦{Number(selectedPayment.amount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference:</span>
                  <span className="font-mono text-slate-600 text-xs">{selectedPayment.reference}</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Refund Reason / Audit Note *
                </label>
                <Textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="State the reason for this refund (e.g. accidental double billing, duplicate charge)..."
                  className="rounded-xl border-slate-200 text-xs"
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedPayment(null)}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleExecuteRefund}
              disabled={submittingRefund}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs"
            >
              {submittingRefund ? "Recording Refund..." : "Execute & Record Refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adjust Wallet Balance Modal */}
      <Dialog open={Boolean(selectedWallet)} onOpenChange={(open) => !open && setSelectedWallet(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base text-slate-900 flex items-center gap-2">
              <Wallet className="h-5 w-5 text-purple-600" />
              Adjust Member Wallet Balance
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Credit or debit this member's operational wallet. All adjustments are logged to the administrative audit ledger.
            </DialogDescription>
          </DialogHeader>

          {selectedWallet && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Member:</span>
                  <span className="font-medium text-slate-800">{selectedWallet.userName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Balance:</span>
                  <span className="font-bold text-slate-900">₦{Number(selectedWallet.balance).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Adjustment Amount in NGN (positive to credit, negative to debit) *
                </label>
                <Input
                  type="number"
                  value={walletDelta}
                  onChange={(e) => setWalletDelta(Number(e.target.value))}
                  placeholder="e.g. 5000 or -2000"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Adjustment Justification / Reason *
                </label>
                <Textarea
                  value={walletReason}
                  onChange={(e) => setWalletReason(e.target.value)}
                  placeholder="State the administrative reason for this balance adjustment..."
                  className="rounded-xl border-slate-200 text-xs"
                  rows={2}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedWallet(null)}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAdjustWallet}
              disabled={submittingWallet}
              className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs"
            >
              {submittingWallet ? "Applying..." : "Confirm Wallet Adjustment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
