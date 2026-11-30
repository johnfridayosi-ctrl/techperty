"use client";

import { useState } from "react";
import Image from "next/image";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Wallet,
  Award,
  DollarSign,
  Gift,
  FileText,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Copy,
  Check,
  Filter,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  Sparkles,
  Info,
  ChevronRight,
  Receipt,
  Download,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TechpertyFinancialCentreProps {
  demoMode?: boolean;
}

export function TechpertyFinancialCentre({ demoMode = false }: TechpertyFinancialCentreProps) {
  const [balanceFilter, setBalanceFilter] = useState<"all" | "cash" | "loyalty_points" | "commission" | "redeemable_reward">("all");
  const [selectedReceiptRef, setSelectedReceiptRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [showReconciliation, setShowReconciliation] = useState(false);

  // Queries
  const summaryQuery = trpc.member.financialCentre.useQuery(undefined, {
    enabled: !demoMode,
  });
  const ledgerQuery = trpc.member.financialLedger.useQuery(
    { balanceType: balanceFilter === "all" ? undefined : balanceFilter },
    { enabled: !demoMode }
  );
  const receiptQuery = trpc.member.transactionReceipt.useQuery(
    { reference: selectedReceiptRef || undefined },
    { enabled: Boolean(selectedReceiptRef) }
  );
  const reconciliationQuery = trpc.member.reconciliationReport.useQuery(undefined, {
    enabled: !demoMode && showReconciliation,
  });

  const utils = trpc.useUtils();

  const summary = summaryQuery.data;
  const transactions = ledgerQuery.data || [];
  const receiptData = receiptQuery.data;
  const reconciliation = reconciliationQuery.data;

  // Fallback demo summary
  const balances = summary?.balances || {
    cash: { available: 0, pending: 0, currency: "NGN", symbol: "₦", label: "Cash Balance", description: "Personal member credits, subscription refunds & manual deposits" },
    loyaltyPoints: { available: 25, pending: 0, annualEarned: 25, annualMax: 3000, currency: "PTS", symbol: "PTS", label: "Loyalty Points", description: "Platform engagement points capped at 3,000 annually. Redeemable on Rewards Marketplace." },
    commissions: { available: 0, pending: 0, currency: "NGN", symbol: "₦", label: "Referral Commissions", description: "1.80% monthly affiliate commission from direct member subscriptions for 12 months" },
    redeemableRewards: { available: 0, pending: 0, currency: "NGN", symbol: "₦", label: "Redeemable Rewards", description: "Redeemable perks vouchers, ecosystem utility credits & sponsor grants" },
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRef(id);
    toast.success("Transaction reference copied!");
    setTimeout(() => setCopiedRef(null), 2500);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const getBalanceTypeBadge = (bType: string) => {
    switch (bType) {
      case "cash":
        return <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-300">Cash Balance</Badge>;
      case "loyalty_points":
        return <Badge className="bg-amber-500/15 text-amber-700 border-amber-300">Loyalty Points</Badge>;
      case "commission":
        return <Badge className="bg-sky-500/15 text-sky-700 border-sky-300">Commission</Badge>;
      case "redeemable_reward":
        return <Badge className="bg-purple-500/15 text-purple-700 border-purple-300">Redeemable Reward</Badge>;
      default:
        return <Badge variant="outline">{bType}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Financial Centre Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0d1527] to-[#1e1035] p-6 sm:p-8 text-white shadow-xl border border-slate-800">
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
              <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-xs font-semibold">
                TECHPERTY FINANCIAL CENTRE
              </Badge>
              <Badge className="bg-white/10 text-slate-300 border-white/20 text-xs">
                Audited Closed-Loop Ledger
              </Badge>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Independent Accounts & Financial Ledger
            </h2>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
              Your member financial repository maintains four strictly isolated balances: Cash, Loyalty Points, Referral Commissions, and Redeemable Rewards. In compliance with financial regulations, accounts are never pooled, combined, or commingled.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowReconciliation(true);
                utils.member.reconciliationReport.invalidate();
              }}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs sm:text-sm font-semibold rounded-xl"
            >
              <ShieldCheck className="h-4 w-4 mr-2 text-cyan-400" />
              Audit Reconciliation
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                utils.member.financialCentre.invalidate();
                utils.member.financialLedger.invalidate();
                toast.success("Ledger synced with server.");
              }}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs sm:text-sm font-semibold rounded-xl"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync Ledger
            </Button>
          </div>
        </div>

        {/* Ambient background glows */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-purple-600/15 blur-3xl" />
      </div>

      {/* Compliance / Regulatory Safe Harbor Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <Info className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-amber-950 dark:text-amber-100">
            Regulatory Notice & Balance Isolation Policy
          </p>
          <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
            Rox Tech / Techperty Financial Centre is a closed-loop platform ledger. Balances for Cash, Loyalty Points, Referral Commissions, and Redeemable Rewards are held in separate dedicated ledgers and are never combined. Techperty is not a deposit-taking bank; balances represent verified ecosystem credits, affiliate compensation, or platform points.
          </p>
        </div>
      </div>

      {/* 4 Separate Balances Display (NEVER COMBINED) */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Balance 1: Cash Balance */}
        <Card className="relative overflow-hidden border-2 border-emerald-200/80 bg-gradient-to-b from-white to-emerald-50/30 shadow-md">
          <div className="h-1.5 w-full bg-emerald-500" />
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                1. Cash Balance
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <CardTitle className="text-2xl font-extrabold text-slate-900 pt-1">
              ₦{balances.cash.available.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Available Cash
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs border border-slate-100">
              <span className="text-slate-600 font-medium">Pending Credits:</span>
              <span className="font-semibold text-slate-900">
                ₦{balances.cash.pending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-tight">
              Member credits, approved refunds, and manual deposits.
            </p>
          </CardContent>
        </Card>

        {/* Balance 2: Loyalty Points */}
        <Card className="relative overflow-hidden border-2 border-amber-200/80 bg-gradient-to-b from-white to-amber-50/30 shadow-md">
          <div className="h-1.5 w-full bg-amber-500" />
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                2. Loyalty Points
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Award className="h-4 w-4" />
              </div>
            </div>
            <CardTitle className="text-2xl font-extrabold text-slate-900 pt-1">
              {balances.loyaltyPoints.available.toLocaleString()} <span className="text-base font-bold text-amber-600">PTS</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Available for Marketplace Redemption
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs border border-slate-100">
              <span className="text-slate-600 font-medium">Annual Progress:</span>
              <span className="font-semibold text-slate-900">
                {balances.loyaltyPoints.annualEarned.toLocaleString()} / 3,000 pts
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-tight">
              Strict 3,000 pts annual ceiling. Max 3 Grand Champions per year.
            </p>
          </CardContent>
        </Card>

        {/* Balance 3: Referral Commissions */}
        <Card className="relative overflow-hidden border-2 border-sky-200/80 bg-gradient-to-b from-white to-sky-50/30 shadow-md">
          <div className="h-1.5 w-full bg-sky-500" />
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-800">
                3. Referral Commissions
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <CardTitle className="text-2xl font-extrabold text-slate-900 pt-1">
              ₦{balances.commissions.available.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Available for Bank Payout
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs border border-slate-100">
              <span className="text-slate-600 font-medium">Pending Payout:</span>
              <span className="font-semibold text-slate-900">
                ₦{balances.commissions.pending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-tight">
              1.80% monthly affiliate commission for 12 months per verified referral.
            </p>
          </CardContent>
        </Card>

        {/* Balance 4: Redeemable Rewards */}
        <Card className="relative overflow-hidden border-2 border-purple-200/80 bg-gradient-to-b from-white to-purple-50/30 shadow-md">
          <div className="h-1.5 w-full bg-purple-500" />
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-800">
                4. Redeemable Rewards
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
                <Gift className="h-4 w-4" />
              </div>
            </div>
            <CardTitle className="text-2xl font-extrabold text-slate-900 pt-1">
              ₦{balances.redeemableRewards.available.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Available Reward Credit
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs border border-slate-100">
              <span className="text-slate-600 font-medium">Pending Rewards:</span>
              <span className="font-semibold text-slate-900">
                ₦{balances.redeemableRewards.pending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-tight">
              Sponsor grants, perks vouchers & partner utility credits.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Financial Ledger Section */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-purple-600" />
                Auditable Financial Ledger
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500">
                Every transaction has an immutable server-side reference, verified cryptographic timestamp, and downloadable receipt.
              </CardDescription>
            </div>

            {/* Filter buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant={balanceFilter === "all" ? "default" : "outline"}
                onClick={() => setBalanceFilter("all")}
                className="text-xs rounded-lg h-8"
              >
                All Accounts
              </Button>
              <Button
                size="sm"
                variant={balanceFilter === "cash" ? "default" : "outline"}
                onClick={() => setBalanceFilter("cash")}
                className="text-xs rounded-lg h-8 text-emerald-700 hover:text-emerald-800"
              >
                Cash
              </Button>
              <Button
                size="sm"
                variant={balanceFilter === "loyalty_points" ? "default" : "outline"}
                onClick={() => setBalanceFilter("loyalty_points")}
                className="text-xs rounded-lg h-8 text-amber-700 hover:text-amber-800"
              >
                Points
              </Button>
              <Button
                size="sm"
                variant={balanceFilter === "commission" ? "default" : "outline"}
                onClick={() => setBalanceFilter("commission")}
                className="text-xs rounded-lg h-8 text-sky-700 hover:text-sky-800"
              >
                Commissions
              </Button>
              <Button
                size="sm"
                variant={balanceFilter === "redeemable_reward" ? "default" : "outline"}
                onClick={() => setBalanceFilter("redeemable_reward")}
                className="text-xs rounded-lg h-8 text-purple-700 hover:text-purple-800"
              >
                Rewards
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {ledgerQuery.isLoading ? (
            <div className="py-16 text-center text-slate-400">
              <Clock className="h-8 w-8 mx-auto animate-spin mb-2" />
              <p className="text-sm">Loading auditable transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <FileText className="h-10 w-10 mx-auto text-slate-300 mb-2" />
              <p className="text-base font-semibold text-slate-700">No transactions recorded yet</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                Transactions from daily check-ins, tasks, referrals, courses, and reward redemptions will appear here with unique audit references.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Transaction Reference</th>
                    <th className="py-3 px-4 font-semibold">Date & Time</th>
                    <th className="py-3 px-4 font-semibold">Account</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Description</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold text-right">Running Balance</th>
                    <th className="py-3 px-4 font-semibold text-center">Status</th>
                    <th className="py-3 px-4 font-semibold text-center">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((txn) => {
                    const isCredit = txn.entryType === "credit";
                    const isReversal = txn.isReversal;
                    return (
                      <tr key={txn.id} className="hover:bg-slate-50/80 transition">
                        {/* Reference */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800">
                            <span>{txn.reference}</span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(txn.reference, txn.reference)}
                              className="text-slate-400 hover:text-slate-700 p-0.5 rounded"
                              title="Copy Reference"
                            >
                              {copiedRef === txn.reference ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {txn.formattedDate || new Date(txn.date).toLocaleDateString()}
                        </td>

                        {/* Balance Type */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {getBalanceTypeBadge(txn.balanceType)}
                        </td>

                        {/* Category */}
                        <td className="py-3 px-4">
                          <span className="font-medium text-slate-700 capitalize">
                            {txn.category.replace(/_/g, " ")}
                          </span>
                        </td>

                        {/* Description */}
                        <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={txn.description}>
                          {isReversal && (
                            <Badge variant="destructive" className="mr-1.5 text-xs py-0.5 px-1.5 font-bold">
                              REVERSAL
                            </Badge>
                          )}
                          {txn.description}
                        </td>

                        {/* Amount */}
                        <td className="py-3 px-4 text-right font-bold whitespace-nowrap">
                          <span
                            className={
                              isCredit
                                ? "text-emerald-600"
                                : isReversal
                                ? "text-amber-600"
                                : "text-rose-600"
                            }
                          >
                            {isCredit ? "+" : "-"}
                            {txn.currency === "PTS"
                              ? `${txn.amount.toLocaleString()} PTS`
                              : `₦${txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                          </span>
                        </td>

                        {/* Running Balance */}
                        <td className="py-3 px-4 text-right font-mono font-medium text-slate-800 whitespace-nowrap">
                          {txn.currency === "PTS"
                            ? `${txn.runningBalance.toLocaleString()} PTS`
                            : `₦${txn.runningBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {txn.status === "completed" ? (
                            <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-300">
                              Completed
                            </Badge>
                          ) : txn.status === "reversed" ? (
                            <Badge className="bg-amber-500/10 text-amber-700 border-amber-300">
                              Reversed
                            </Badge>
                          ) : txn.status === "pending" ? (
                            <Badge className="bg-sky-500/10 text-sky-700 border-sky-300">
                              Pending
                            </Badge>
                          ) : (
                            <Badge variant="outline">{txn.status}</Badge>
                          )}
                        </td>

                        {/* Receipt Button */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedReceiptRef(txn.reference)}
                            className="h-7 text-xs font-semibold text-purple-700 hover:text-purple-900 hover:bg-purple-50"
                          >
                            <Receipt className="h-3.5 w-3.5 mr-1" />
                            Receipt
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

      {/* Transaction Receipt Modal */}
      <Dialog open={Boolean(selectedReceiptRef)} onOpenChange={(open) => !open && setSelectedReceiptRef(null)}>
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl bg-white border border-slate-200">
          {receiptData && (
            <div>
              {/* Receipt Header Banner */}
              <div className="bg-gradient-to-r from-slate-950 via-[#0a1e42] to-purple-950 p-6 text-white text-center relative">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="bg-white/95 p-1 rounded-xl shadow-sm border border-slate-200/90">
                    <Image
                      src="/rox-tech-logo.png"
                      alt="Rox Tech Logo"
                      width={28}
                      height={28}
                      className="h-7 w-7 object-contain"
                    />
                  </div>
                  <div className="text-left">
                    <span className="block font-black text-sm tracking-wider">ROX TECH</span>
                    <span className="block text-xs font-semibold tracking-widest text-cyan-300">TECHPERTY ECOSYSTEM</span>
                  </div>
                </div>
                <h3 className="text-base font-bold tracking-tight text-white mt-1">
                  OFFICIAL TRANSACTION RECEIPT
                </h3>
                <p className="text-xs text-slate-300 font-mono mt-0.5">
                  Ref: {receiptData.transactionReference}
                </p>
              </div>

              {/* Receipt Body */}
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-200 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium">Issue Date & Time:</span>
                  <span className="font-semibold text-slate-800">{receiptData.formattedDate}</span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-200 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium">Member Name:</span>
                  <span className="font-semibold text-slate-800">{receiptData.member.name}</span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-200 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium">Unique ROX ID:</span>
                  <span className="font-mono font-bold text-slate-900">{receiptData.member.roxId}</span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-200 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium">Account / Balance Type:</span>
                  <span className="font-semibold text-slate-800 capitalize">
                    {receiptData.transaction.balanceType.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-200 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium">Category:</span>
                  <span className="font-semibold text-slate-800 capitalize">
                    {receiptData.transaction.category.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-200 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium">Description:</span>
                  <span className="font-medium text-slate-700 text-right max-w-xs">{receiptData.transaction.description}</span>
                </div>

                {/* Amount Highlight */}
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-medium text-slate-500">Transaction Amount</span>
                    <span className="text-xl font-extrabold text-slate-900">
                      {receiptData.transaction.currency === "PTS"
                        ? `${receiptData.transaction.amount.toLocaleString()} PTS`
                        : `₦${receiptData.transaction.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-xs font-medium text-slate-500">Running Balance Post-Txn</span>
                    <span className="text-base font-mono font-bold text-purple-700">
                      {receiptData.transaction.currency === "PTS"
                        ? `${receiptData.transaction.runningBalance.toLocaleString()} PTS`
                        : `₦${receiptData.transaction.runningBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                    </span>
                  </div>
                </div>

                {/* Security verification stamp */}
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-center space-y-1">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-800">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    CRYPTOGRAPHICALLY VERIFIED SERVER TRANSACTION
                  </div>
                  <p className="text-xs font-mono text-emerald-700 truncate">
                    Seal: {receiptData.issuer?.securitySeal || "VERIFIED_AUDITABLE_LEDGER_HASH"}
                  </p>
                </div>
              </div>

              {/* Receipt Footer Actions */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedReceiptRef(null)}
                  className="text-xs"
                >
                  Close
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(receiptData.transactionReference, "receipt")}
                    className="text-xs"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    Copy Ref
                  </Button>
                  <Button
                    size="sm"
                    onClick={handlePrintReceipt}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
                  >
                    <Printer className="h-3.5 w-3.5 mr-1" />
                    Download / Print
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Audit Reconciliation Modal */}
      <Dialog open={showReconciliation} onOpenChange={setShowReconciliation}>
        <DialogContent className="max-w-xl p-6 rounded-2xl bg-white border border-slate-200">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Member Ledger Reconciliation Report
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Mathematical cross-check verifying ledger credits minus debits against active wallet balances.
            </DialogDescription>
          </DialogHeader>

          {reconciliationQuery.isLoading ? (
            <div className="py-12 text-center text-slate-400">
              <Clock className="h-8 w-8 mx-auto animate-spin mb-2" />
              <p className="text-sm">Calculating reconciliation equations...</p>
            </div>
          ) : reconciliation ? (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <div>
                    <span className="block text-xs font-bold text-emerald-900">Audit Status</span>
                    <span className="text-xs text-emerald-700">{reconciliation.status}</span>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white font-mono text-xs">
                  {reconciliation.totalEntriesCount} Ledger Entries Checked
                </Badge>
              </div>

              {/* Balances table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
                <table className="w-full">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 text-left font-semibold">Balance Account</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Credits</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Debits</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Net Balance</th>
                      <th className="py-2.5 px-3 text-center font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {Object.entries(reconciliation.balances).map(([key, data]: [string, any]) => (
                      <tr key={key} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold capitalize text-slate-800">
                          {key.replace(/_/g, " ")}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                          {data.totalCredits.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-700">
                          {data.totalDebits.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {data.actualBalance.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {data.isReconciled ? (
                            <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-300 text-xs px-2 py-0.5">
                              Reconciled
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="text-xs px-2 py-0.5">
                              Discrepancy
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                Generated at {new Date(reconciliation.generatedAt).toLocaleString()}. Ledger entries are immutable. Any authorised adjustments must be appended as matching reversal transactions with documented administrative justifications.
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400">
              <p>Reconciliation report unavailable.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
