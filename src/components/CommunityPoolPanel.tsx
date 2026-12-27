"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  COMMUNITY_POOL_PLANS,
  MAX_POOL_CONTRIBUTION,
  MIN_POOL_CONTRIBUTION,
  NIGERIAN_BANKS,
  POOL_PRESET_AMOUNTS,
  calculatePoolProjection,
  formatNaira,
  type NigerianBankOption,
  type PoolTenorMonths,
} from "@/lib/community-pool-constants";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

interface CommunityPoolPanelProps {
  user?: any;
  demoMode?: boolean;
}

interface PoolContribution {
  id: number;
  reference: string;
  amount: number;
  tenorMonths: PoolTenorMonths;
  profitRate: number;
  expectedProfit: number;
  expectedReturn: number;
  paymentStatus: string;
  poolStatus: string;
  paidAt: string | null;
  maturesAt: string | null;
  notes: string | null;
  payoutReference?: string | null;
  payoutAmount?: number | null;
  payoutMethod?: string | null;
  paidOutAt?: string | null;
  createdAt: string;
}

interface PayoutAccountInfo {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  paystackRecipientCode: string | null;
  autoPayoutEnabled: boolean;
  verified: boolean;
  updatedAt: string | null;
}

function getClientToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  let token = localStorage.getItem("app_session_id") || undefined;
  if (!token) {
    const match = document.cookie.match(/(?:^|; )app_session_id=([^;]+)/);
    if (match) token = decodeURIComponent(match[1]);
  }
  return token;
}

export function CommunityPoolPanel({ user, demoMode = false }: CommunityPoolPanelProps) {
  const [tenorMonths, setTenorMonths] = useState<PoolTenorMonths>(9);
  const [amountInput, setAmountInput] = useState<string>("10000");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPoolOpen, setIsPoolOpen] = useState(false);
  const [poolStats, setPoolStats] = useState({
    totalPoolVolume: 0,
    totalExpectedPayout: 0,
    activePositionsCount: 0,
    activeContributorsCount: 0,
  });
  const [myContributions, setMyContributions] = useState<PoolContribution[]>([]);
  const [banks, setBanks] = useState<NigerianBankOption[]>(NIGERIAN_BANKS);
  const [savedPayoutAccount, setSavedPayoutAccount] = useState<PayoutAccountInfo | null>(null);
  const [bankCode, setBankCode] = useState<string>(NIGERIAN_BANKS[0].code);
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [accountName, setAccountName] = useState<string>("");
  const [autoPayoutEnabled, setAutoPayoutEnabled] = useState<boolean>(true);
  const [resolvingAccount, setResolvingAccount] = useState<boolean>(false);
  const [savingAccount, setSavingAccount] = useState<boolean>(false);

  const loadPoolData = async () => {
    try {
      setLoading(true);
      const token = getClientToken();
      const res = await fetch("/api/community-pool", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setIsPoolOpen(Boolean(data.isPoolOpen));
        if (data.poolStats) setPoolStats(data.poolStats);
        if (Array.isArray(data.myContributions)) setMyContributions(data.myContributions);
        if (Array.isArray(data.banks) && data.banks.length > 0) setBanks(data.banks);
        if (data.payoutAccount) {
          setSavedPayoutAccount(data.payoutAccount);
          if (data.payoutAccount.bankCode) setBankCode(data.payoutAccount.bankCode);
          if (data.payoutAccount.accountNumber) setAccountNumber(data.payoutAccount.accountNumber);
          if (data.payoutAccount.accountName) setAccountName(data.payoutAccount.accountName);
          setAutoPayoutEnabled(Boolean(data.payoutAccount.autoPayoutEnabled));
        }
      }
    } catch (err) {
      console.warn("[CommunityPoolPanel] Load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPoolData();
    const onUpdated = () => loadPoolData();
    window.addEventListener("community-pool-updated", onUpdated);
    return () => window.removeEventListener("community-pool-updated", onUpdated);
  }, [user?.id]);

  const parsedAmount = useMemo(() => {
    const cleaned = amountInput.replace(/,/g, "").trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : 0;
  }, [amountInput]);

  const amountError = useMemo(() => {
    if (!amountInput.trim()) return "Enter a contribution amount between ₦100 and ₦200,000,000.";
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return "Enter a valid numeric amount.";
    if (parsedAmount < MIN_POOL_CONTRIBUTION) {
      return `Minimum contribution is ${formatNaira(MIN_POOL_CONTRIBUTION)}.`;
    }
    if (parsedAmount > MAX_POOL_CONTRIBUTION) {
      return `Maximum contribution is ${formatNaira(MAX_POOL_CONTRIBUTION)}.`;
    }
    return null;
  }, [amountInput, parsedAmount]);

  const projection = useMemo(() => {
    return calculatePoolProjection(parsedAmount > 0 ? parsedAmount : 0, tenorMonths);
  }, [parsedAmount, tenorMonths]);

  const myActiveTotal = useMemo(() => {
    return myContributions
      .filter((c) => c.paymentStatus === "paid")
      .reduce((sum, c) => sum + c.amount, 0);
  }, [myContributions]);

  const myExpectedProfitTotal = useMemo(() => {
    return myContributions
      .filter((c) => c.paymentStatus === "paid")
      .reduce((sum, c) => sum + c.expectedProfit, 0);
  }, [myContributions]);

  const handleContributePaystack = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPoolOpen) {
      toast.info("The Community Pool is currently frozen. New contributions will resume once reopened by an administrator.");
      return;
    }

    if (demoMode || !user) {
      toast.info("Please sign in to contribute to the Community Pool via Paystack.");
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      return;
    }

    if (amountError) {
      toast.error(amountError);
      return;
    }

    setSubmitting(true);
    try {
      const token = getClientToken();
      const callbackUrl = `${window.location.origin}/workspace?tab=opportunities&pool=1`;

      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "initialize",
          amount: parsedAmount,
          tenorMonths,
          notes,
          callbackUrl,
          clientToken: token,
        }),
      });

      const data = await res.json().catch(() => null);
      if (data?.needLogin) {
        toast.info(data.error || "Please sign in to continue.");
        window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
        return;
      }

      if (!res.ok || !data?.success || !data?.authorization_url) {
        toast.error(data?.error || "Could not launch Paystack checkout.");
        return;
      }

      toast.loading("Redirecting to Paystack secure checkout...");
      window.location.assign(data.authorization_url);
    } catch (err: any) {
      toast.error(err?.message || "Network error initializing Paystack checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPending = async (reference: string) => {
    setVerifyingRef(reference);
    try {
      const token = getClientToken();
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: "verify", reference, clientToken: token }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        toast.success("Paystack payment verified! Your Community Pool position is now active.");
        await loadPoolData();
      } else {
        toast.error(data?.error || "Payment has not been confirmed yet.");
        await loadPoolData();
      }
    } catch {
      toast.error("Could not verify transaction.");
    } finally {
      setVerifyingRef(null);
    }
  };

  const handleResolveAccount = async () => {
    if (demoMode || !user) {
      toast.info("Please sign in to verify your bank account.");
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      return;
    }
    if (!/^\d{10}$/.test(accountNumber.trim())) {
      toast.error("Enter a valid 10-digit Nigerian bank account number first.");
      return;
    }
    setResolvingAccount(true);
    try {
      const token = getClientToken();
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "resolve_account",
          bankCode,
          accountNumber: accountNumber.trim(),
          clientToken: token,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.accountName) {
        setAccountName(data.accountName);
        toast.success(`Account verified: ${data.accountName}`);
      } else {
        toast.info(data?.error || "Could not auto-verify account name; you may enter it manually.");
      }
    } catch {
      toast.error("Network error verifying bank account.");
    } finally {
      setResolvingAccount(false);
    }
  };

  const handleSavePayoutAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demoMode || !user) {
      toast.info("Please sign in to save your payout withdrawal account.");
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      return;
    }
    if (!/^\d{10}$/.test(accountNumber.trim())) {
      toast.error("Nigerian bank account number must be exactly 10 digits.");
      return;
    }
    if (!accountName.trim()) {
      toast.error("Please enter or verify the account holder name.");
      return;
    }

    const selectedBank = banks.find((b) => b.code === bankCode) || banks[0];
    setSavingAccount(true);
    try {
      const token = getClientToken();
      const res = await fetch("/api/community-pool", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "save_payout_account",
          bankCode: selectedBank.code,
          bankName: selectedBank.name,
          accountNumber: accountNumber.trim(),
          accountName: accountName.trim(),
          autoPayoutEnabled,
          clientToken: token,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        toast.success(data.message || "Withdrawal account saved for automatic payouts.");
        await loadPoolData();
      } else {
        toast.error(data?.error || "Could not save withdrawal account.");
      }
    } catch {
      toast.error("Network error saving withdrawal account.");
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <div className="space-y-6">
      {!isPoolOpen && (
        <div className="rounded-2xl border border-amber-300/90 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 border border-amber-200">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-amber-950">
                  Community Pool Currently Frozen
                </h3>
                <Badge className="bg-amber-200/90 text-amber-950 border-amber-300 text-[11px] font-bold">
                  Admin Paused
                </Badge>
              </div>
              <p className="mt-1 text-xs text-amber-900/90 leading-relaxed max-w-3xl">
                New 9-month (12% profit) and 12-month (15% profit) contributions are temporarily paused by administration. Existing active positions and payout bank settings below remain unaffected.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-purple-200/80 bg-white shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">Total Pool Contributed</div>
              <div className="mt-1 text-xl sm:text-2xl font-black text-slate-950 truncate">
                {formatNaira(poolStats.totalPoolVolume)}
              </div>
              <div className="mt-1 text-xs text-emerald-700 font-medium">
                {poolStats.activeContributorsCount} active contributor{poolStats.activeContributorsCount === 1 ? "" : "s"}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <Wallet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-200/80 bg-white shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">Yield Plans</div>
              <div className="mt-1 text-xl sm:text-2xl font-black text-emerald-700">
                12% / 15%
              </div>
              <div className="mt-1 text-xs text-slate-500">9 Months (12%) · 12 Months (15%)</div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200/80 bg-white shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">Contribution Limits</div>
              <div className="mt-1 text-lg sm:text-xl font-black text-slate-950">
                ₦100 – ₦200M
              </div>
              <div className="mt-1 text-xs text-slate-500">Min ₦100 · Max ₦200,000,000</div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-cyan-200/80 bg-white shadow-xs">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">Your Active Pool</div>
              <div className="mt-1 text-xl sm:text-2xl font-black text-purple-900 truncate">
                {formatNaira(myActiveTotal)}
              </div>
              <div className="mt-1 text-xs text-emerald-700 font-semibold">
                Expected Profit: +{formatNaira(myExpectedProfitTotal)}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-800">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Two-Column Pool Builder & Projection */}
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Contribution Form */}
        <Card className="border-purple-200/90 bg-white shadow-sm">
          <CardHeader className="border-b border-purple-100/80 bg-gradient-to-r from-purple-50/70 via-white to-cyan-50/40 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg sm:text-xl font-extrabold text-slate-950 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-600 shrink-0" />
                  <span>Contribute to Community Pool</span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-600 mt-1">
                  Select a 9-month (12% profit) or 12-month (15% profit) tenor and complete contribution securely via Paystack.
                </CardDescription>
              </div>
              <Badge
                className={
                  isPoolOpen
                    ? "bg-emerald-100 text-emerald-800 border-emerald-200 text-xs font-bold px-2.5 py-1"
                    : "bg-amber-100 text-amber-900 border-amber-200 text-xs font-bold px-2.5 py-1"
                }
              >
                {isPoolOpen ? "Paystack Secured" : "Frozen by Admin"}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-6">
            <form onSubmit={handleContributePaystack} className="space-y-5">
              {/* Step 1: Select Tenor Plan */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  1. Choose Contribution Duration &amp; Profit Tier
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([9, 12] as PoolTenorMonths[]).map((months) => {
                    const plan = COMMUNITY_POOL_PLANS[months];
                    const selected = tenorMonths === months;
                    return (
                      <button
                        key={months}
                        type="button"
                        onClick={() => setTenorMonths(months)}
                        className={`relative rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                          selected
                            ? "border-purple-600 bg-gradient-to-br from-purple-50 via-white to-indigo-50/60 ring-2 ring-purple-500/25 shadow-sm"
                            : "border-slate-200 bg-white hover:border-purple-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-slate-950">{plan.tenorMonths} Months</span>
                          <Badge
                            className={`text-xs font-bold px-2.5 py-0.5 ${
                              selected
                                ? "bg-purple-700 text-white"
                                : "bg-emerald-100 text-emerald-800 border-emerald-200"
                            }`}
                          >
                            {plan.badge}
                          </Badge>
                        </div>
                        <p className="mt-2 text-xs text-slate-600 leading-relaxed">{plan.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Contribution Amount */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="pool-amount" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    2. Contribution Amount (NGN)
                  </label>
                  <span className="text-xs font-medium text-slate-500">
                    Min: ₦100 · Max: ₦200,000,000
                  </span>
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                    ₦
                  </span>
                  <Input
                    id="pool-amount"
                    type="number"
                    min={MIN_POOL_CONTRIBUTION}
                    max={MAX_POOL_CONTRIBUTION}
                    step="any"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="Enter amount (100 - 200,000,000)"
                    className="h-12 pl-8 rounded-xl border-purple-200 text-base font-bold text-slate-950 focus-visible:ring-purple-500"
                    required
                  />
                </div>

                {amountError && (
                  <p className="text-xs font-semibold text-rose-600">{amountError}</p>
                )}

                {/* Preset Quick Amounts */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {POOL_PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(String(preset))}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        parsedAmount === preset
                          ? "border-purple-600 bg-purple-700 text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300 hover:bg-purple-50"
                      }`}
                    >
                      {formatNaira(preset)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Optional Note */}
              <div className="space-y-1.5">
                <label htmlFor="pool-notes" className="text-xs font-semibold text-slate-700 block">
                  3. Contribution Purpose / Reference Note (Optional)
                </label>
                <Textarea
                  id="pool-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Q4 Community Pool allocation for 12-month target"
                  className="rounded-xl border-slate-200 text-xs min-h-[70px]"
                  maxLength={500}
                />
              </div>

              <Button
                type="submit"
                disabled={!isPoolOpen || submitting || Boolean(amountError)}
                className={`w-full h-12 rounded-xl font-bold text-sm shadow-md ${
                  !isPoolOpen
                    ? "bg-slate-200 text-slate-600 shadow-none cursor-not-allowed hover:bg-slate-200"
                    : "bg-gradient-to-r from-purple-700 via-violet-700 to-indigo-700 hover:brightness-110 text-white shadow-purple-500/20 cursor-pointer"
                }`}
              >
                {!isPoolOpen ? (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Community Pool Frozen — Contributions Paused
                  </>
                ) : submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting to Paystack...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    {demoMode
                      ? "Sign in to Contribute via Paystack"
                      : `Contribute ${parsedAmount > 0 ? formatNaira(parsedAmount) : ""} via Paystack`}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Live Return Summary Card */}
        <div className="space-y-5">
          <Card className="border-0 bg-gradient-to-br from-[#16062d] via-[#280c4f] to-[#120426] text-white shadow-xl">
            <CardHeader className="pb-3 border-b border-white/10">
              <CardTitle className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-emerald-400" />
                <span>Projected Pool Return</span>
              </CardTitle>
              <CardDescription className="text-xs text-purple-200">
                Real-time payout breakdown for your selected amount and tenor.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-purple-200">Principal Amount</span>
                  <span className="font-bold text-white text-sm">
                    {formatNaira(projection.principal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-purple-200">Lock-in Tenor</span>
                  <span className="font-bold text-cyan-300">{projection.tenorMonths} Months</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-purple-200">Profit Rate</span>
                  <Badge className="bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 text-xs font-bold px-2 py-0.5">
                    +{projection.profitPct}% Profit
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-purple-200">Projected Profit</span>
                  <span className="font-extrabold text-emerald-300 text-sm">
                    +{formatNaira(projection.expectedProfit)}
                  </span>
                </div>
                <div className="pt-3 border-t border-white/15 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Total Maturity Payout
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-amber-300">
                    {formatNaira(projection.expectedReturn)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-purple-100 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Calendar className="h-4 w-4 text-cyan-300 shrink-0" />
                  <span>
                    Estimated Maturity:{" "}
                    {projection.maturesAt.toLocaleDateString("en-NG", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-purple-200/90 leading-relaxed">
                  <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Contributions are verified via Paystack webhooks and recorded on the Techperty financial ledger with immutable transaction references.
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Automatic Payout Withdrawal Account Form */}
          <Card className="border-purple-200/90 bg-white shadow-xs">
            <CardHeader className="pb-3 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-purple-700 shrink-0" />
                  <span>Withdrawal Account (Auto-Payout)</span>
                </CardTitle>
                {savedPayoutAccount && (
                  <Badge
                    className={`text-xs font-bold px-2 py-0.5 ${
                      savedPayoutAccount.verified
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-purple-100 text-purple-800 border-purple-200"
                    }`}
                  >
                    {savedPayoutAccount.verified ? "Paystack Verified" : "Saved"}
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs text-slate-600">
                Add your bank account to receive automatic payouts (principal + 12% or 15% profit) at maturity.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5">
              <form onSubmit={handleSavePayoutAccount} className="space-y-3.5">
                <div>
                  <label htmlFor="pool-bank" className="text-xs font-semibold text-slate-700 block mb-1">
                    Bank Name
                  </label>
                  <select
                    id="pool-bank"
                    value={bankCode}
                    onChange={(e) => setBankCode(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none focus:border-purple-400"
                  >
                    {banks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pool-acct-num" className="text-xs font-semibold text-slate-700 block mb-1">
                    10-Digit Account Number
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="pool-acct-num"
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="0123456789"
                      className="h-10 rounded-xl border-slate-200 text-xs font-mono font-bold"
                      required
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={resolvingAccount || accountNumber.length !== 10}
                      onClick={handleResolveAccount}
                      className="h-10 rounded-xl border-purple-200 text-xs font-semibold text-purple-800 hover:bg-purple-50 shrink-0"
                    >
                      {resolvingAccount ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Verify"}
                    </Button>
                  </div>
                </div>

                <div>
                  <label htmlFor="pool-acct-name" className="text-xs font-semibold text-slate-700 block mb-1">
                    Account Holder Name
                  </label>
                  <Input
                    id="pool-acct-name"
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Full name on bank account"
                    className="h-10 rounded-xl border-slate-200 text-xs font-semibold"
                    required
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-purple-50/50 p-3 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPayoutEnabled}
                    onChange={(e) => setAutoPayoutEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-purple-300 text-purple-700 focus:ring-purple-500"
                  />
                  <span className="font-medium">
                    Enable automatic payout to this account upon investment maturity
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={savingAccount}
                  className="w-full h-10 rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs font-bold cursor-pointer"
                >
                  {savingAccount ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Saving Account...
                    </>
                  ) : (
                    <>
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      {savedPayoutAccount ? "Update Withdrawal Account" : "Save Withdrawal Account"}
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Member Contributions Ledger */}
      <Card className="border-purple-200/80 bg-white shadow-xs overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>My Community Pool Contributions ({myContributions.length})</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-600 mt-0.5">
                Track active pool positions, profit yields, maturity dates, and Paystack verification receipts.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadPoolData}
              disabled={loading}
              className="rounded-xl border-purple-200 text-xs font-semibold"
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          {demoMode ? (
            <div className="rounded-2xl border border-dashed border-purple-200 bg-purple-50/40 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-900">Sign in to track your Community Pool contributions</p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Your confirmed Paystack deposits, 9-month (12%) and 12-month (15%) maturity dates, and receipts appear here.
              </p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-purple-600" />
              Loading your pool contributions...
            </div>
          ) : myContributions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center space-y-2">
              <Wallet className="mx-auto h-8 w-8 text-purple-400" />
              <div className="text-sm font-bold text-slate-900">No pool contributions yet</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Use the calculator above to contribute from ₦100 up to ₦200,000,000 for 9 months (12% profit) or 12 months (15% profit).
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {myContributions.map((item) => {
                const isPaid = item.paymentStatus === "paid";
                const isPaidOut = item.poolStatus === "paid_out";
                const isMatured = item.poolStatus === "matured";
                const isPending = item.paymentStatus === "pending";
                const profitPct = Math.round(item.profitRate * 100);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            className={`text-xs font-bold px-2.5 py-0.5 ${
                              isPaidOut
                                ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                                : isMatured
                                ? "bg-cyan-100 text-cyan-800 border-cyan-200"
                                : isPaid
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                : isPending
                                ? "bg-amber-100 text-amber-800 border-amber-200"
                                : "bg-rose-100 text-rose-800 border-rose-200"
                            }`}
                          >
                            {isPaidOut
                              ? "Paid Out"
                              : isMatured
                              ? "Matured · Payout Due"
                              : isPaid
                              ? "Active Position"
                              : isPending
                              ? "Pending Paystack"
                              : "Cancelled / Failed"}
                          </Badge>
                          <Badge variant="outline" className="text-xs font-semibold border-purple-200 text-purple-800">
                            {item.tenorMonths} Months · {profitPct}% Profit
                          </Badge>
                        </div>
                        <div className="mt-1.5 font-mono text-xs text-slate-500 truncate">
                          Ref: {item.reference}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-black text-slate-950">
                          {formatNaira(item.amount)}
                        </div>
                        <div className="text-xs font-bold text-emerald-700">
                          +{formatNaira(item.expectedProfit)} profit
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-white border border-slate-200/70 p-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Expected Maturity Return</span>
                        <span className="font-extrabold text-purple-900">
                          {formatNaira(item.expectedReturn)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">Maturity Date</span>
                        <span className="font-semibold text-slate-800 flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3 text-purple-600" />
                          {item.maturesAt
                            ? new Date(item.maturesAt).toLocaleDateString("en-NG", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "Upon confirmation"}
                        </span>
                      </div>
                    </div>

                    {isPaidOut && item.payoutReference && (
                      <div className="rounded-xl bg-indigo-50 border border-indigo-200/70 px-3 py-2 text-xs text-indigo-900 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">
                          Disbursed {formatNaira(item.payoutAmount || item.expectedReturn)}
                          {savedPayoutAccount ? ` to ${savedPayoutAccount.bankName} (${savedPayoutAccount.accountNumber})` : ""}
                        </span>
                        <span className="font-mono text-indigo-700">{item.payoutReference}</span>
                      </div>
                    )}

                    {isPending && (
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={verifyingRef === item.reference}
                          onClick={() => handleVerifyPending(item.reference)}
                          className="rounded-xl border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-semibold"
                        >
                          {verifyingRef === item.reference ? (
                            <>
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              Verifying...
                            </>
                          ) : (
                            "Verify Paystack Payment"
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
