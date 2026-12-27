"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import {
  Heart,
  ShieldCheck,
  Sparkles,
  X,
  CreditCard,
  Coins,
  CheckCircle2,
  Lock,
  Gift,
  Loader2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

const PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000, 25000, 50000];

const CAUSES = [
  { id: "general", label: "General Roxtech Community Charity Impact Fund", desc: "Supports all active community welfare & technology initiatives" },
  { id: "scholarships", label: "Youth Tech & Coding Scholarships", desc: "Funding tech training and coding bootcamps for underprivileged youth" },
  { id: "hardware", label: "Laptops & Hardware for Developers", desc: "Equipping talented young developers with working laptops and tools" },
  { id: "infrastructure", label: "Clean Water & Community Solar Solutions", desc: "Powering community tech hubs and local utility machines" },
];

interface CharityDonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
  userPointsBalance?: number;
  initialCause?: string;
  initialAmount?: number;
}

export function CharityDonationModal({
  isOpen,
  onClose,
  user,
  userPointsBalance = 0,
  initialCause,
  initialAmount = 2500,
}: CharityDonationModalProps) {
  const [amount, setAmount] = useState<string>(String(initialAmount));
  const [customAmount, setCustomAmount] = useState<string>("");
  const [cause, setCause] = useState<string>(initialCause || CAUSES[0].label);
  const [donorName, setDonorName] = useState<string>(user?.name || "");
  const [donorEmail, setDonorEmail] = useState<string>(user?.email || "");
  const [message, setMessage] = useState<string>("");
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [donationMethod, setDonationMethod] = useState<"paystack" | "points">("paystack");

  const utils = trpc.useUtils();

  const charityStatsQuery = trpc.charity.stats.useQuery(undefined, { enabled: isOpen });
  const stats = charityStatsQuery.data;

  // Paystack checkout mutation
  const paystackDonation = trpc.charity.initialize.useMutation({
    onSuccess: (data) => {
      if (data.authorization_url) {
        if (data.mock) {
          toast.success("Thank you! Your generous charity donation has been recorded.", {
            description: "Your support directly empowers community builders and youth across Nigeria.",
          });
          utils.charity.stats.invalidate();
          onClose();
        } else {
          toast.info("Redirecting to Paystack secure donation checkout...");
          window.location.assign(data.authorization_url);
        }
      }
    },
    onError: (err) => {
      toast.error(err.message || "Failed to initiate donation payment");
    },
  });

  // Points donation mutation
  const pointsDonation = trpc.charity.donatePoints.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || "Thank you for donating your Techperty points to charity!");
      utils.charity.stats.invalidate();
      if (utils.member?.home) utils.member.home.invalidate();
      if (utils.member?.rewardsOverview) utils.member.rewardsOverview.invalidate();
      onClose();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to donate points");
    },
  });

  if (!isOpen) return null;

  const currentAmountNum = customAmount.trim() ? parseFloat(customAmount.replace(/,/g, "")) : parseFloat(amount);
  const isValidAmount = !isNaN(currentAmountNum) && currentAmountNum > 0;

  const handlePresetSelect = (preset: number) => {
    setAmount(String(preset));
    setCustomAmount("");
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, "");
    setCustomAmount(val);
  };

  const handleDonate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidAmount) {
      toast.error("Please enter any valid donation amount.");
      return;
    }

    if (donationMethod === "points") {
      if (currentAmountNum > userPointsBalance) {
        toast.error(`You have ${userPointsBalance.toLocaleString()} points available. Please enter a lower amount.`);
        return;
      }
      pointsDonation.mutate({
        points: currentAmountNum,
        cause,
        message,
        isAnonymous,
      });
      return;
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "https://techperty.roxtechnologies.com";
    const callbackUrl = `${origin}/workspace`;

    paystackDonation.mutate({
      amount: currentAmountNum,
      cause,
      donorName: isAnonymous ? "Anonymous Benefactor" : donorName,
      donorEmail,
      message,
      isAnonymous,
      callbackUrl,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="relative overflow-hidden rounded-t-3xl bg-gradient-to-br from-rose-600 via-rose-500 to-orange-500 p-6 text-white sm:p-8 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-rose-100 text-xs font-semibold uppercase tracking-wider">
            <Heart className="h-4 w-4 fill-current text-white animate-pulse" />
            Roxtech Community Giving
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
            Fund a young builder
          </h2>
          <p className="mx-auto sm:mx-0 mt-1.5 text-xs sm:text-sm text-rose-100 leading-relaxed max-w-md">
            100% transparent community giving. Donate <span className="font-semibold text-white">any amount at all</span> to empower underrepresented tech builders, students, and community welfare initiatives.
          </p>

          {/* Quick Stats Pill */}
          {stats && stats.totalAmountRaised > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <Badge className="border-0 bg-white/20 text-white text-xs font-semibold">
                <Coins className="mr-1 h-3.5 w-3.5" />
                ₦{stats.totalAmountRaised.toLocaleString()} Raised
              </Badge>
              <Badge className="border-0 bg-white/20 text-white text-xs font-semibold">
                <Users className="mr-1 h-3.5 w-3.5" />
                {stats.totalDonorsCount} Kind Donors
              </Badge>
            </div>
          )}

          {/* Decorative subtle circles */}
          <div className="pointer-events-none absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        </div>

        {/* Donation Form */}
        <form onSubmit={handleDonate} className="p-6 sm:p-8 space-y-6">
          {/* Method Selector (Paystack vs Points) */}
          {userPointsBalance > 0 && (
            <div className="flex rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setDonationMethod("paystack")}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${donationMethod === "paystack"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                <CreditCard className="inline-block mr-1.5 h-3.5 w-3.5" /> Pay with Paystack (Card / Transfer)
              </button>
              <button
                type="button"
                onClick={() => setDonationMethod("points")}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${donationMethod === "points"
                  ? "bg-white text-rose-600 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                <Sparkles className="inline-block mr-1.5 h-3.5 w-3.5" /> Donate Points ({userPointsBalance.toLocaleString()} pts)
              </button>
            </div>
          )}

          {/* Cause Selection */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-slate-700">
              Select Charity Focus Cause
            </Label>
            <div className="grid gap-2">
              {CAUSES.map((c) => (
                <label
                  key={c.id}
                  onClick={() => setCause(c.label)}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-left transition ${cause === c.label
                    ? "border-rose-400 bg-rose-50/50 ring-1 ring-rose-400/50"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60"
                    }`}
                >
                  <input
                    type="radio"
                    name="cause"
                    checked={cause === c.label}
                    onChange={() => setCause(c.label)}
                    className="mt-1 text-rose-600 focus:ring-rose-500"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{c.label}</div>
                    <div className="text-xs text-slate-500 leading-snug mt-0.5">{c.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Amount Selection */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <Label className="text-xs font-semibold text-slate-700">
                Choose or Enter Any Donation Amount
              </Label>
              <span className="text-xs font-medium text-rose-600">
                Any amount at all is welcomed
              </span>
            </div>

            {/* Preset Amount Chips */}
            <div className="flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((preset) => {
                const isSelected = !customAmount && parseFloat(amount) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${isSelected
                      ? "bg-rose-600 text-white shadow-md shadow-rose-200"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50/50"
                      }`}
                  >
                    ₦{preset.toLocaleString()}
                  </button>
                );
              })}
            </div>

            {/* Custom Amount Input (Any amount at all) */}
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 font-bold text-sm">
                ₦
              </div>
              <Input
                type="text"
                placeholder="Or enter ANY custom amount (e.g. 200, 3500, 75000)..."
                value={customAmount}
                onChange={handleCustomChange}
                className="pl-8 rounded-2xl border-slate-200 text-sm font-semibold focus:border-rose-500 focus:ring-rose-500"
              />
            </div>

            {/* Live display */}
            <div className="rounded-xl bg-slate-50 p-2.5 text-center text-xs text-slate-600">
              Selected Donation:{" "}
              <span className="text-base font-extrabold text-rose-600">
                ₦{isValidAmount ? currentAmountNum.toLocaleString() : "0"}
              </span>{" "}
              {donationMethod === "points" && `(${isValidAmount ? currentAmountNum.toLocaleString() : 0} points)`}
            </div>
          </div>

          {/* Donor Information */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="donor-name" className="text-xs font-semibold text-slate-700">
                  Donor Name
                </Label>
                <Input
                  id="donor-name"
                  placeholder="Your Full Name"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  disabled={isAnonymous}
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="donor-email" className="text-xs font-semibold text-slate-700">
                  Email Address *
                </Label>
                <Input
                  id="donor-email"
                  type="email"
                  placeholder="hi@example.com"
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="donor-msg" className="text-xs font-semibold text-slate-700">
                Optional Message or Prayer (Displayed on Donor Board)
              </Label>
              <Textarea
                id="donor-msg"
                rows={2}
                placeholder="e.g. Keep up the great work inspiring young builders!"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="rounded-xl border-slate-200 text-xs"
              />
            </div>

            {/* Anonymous Toggle */}
            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="anonymous"
                checked={isAnonymous}
                onCheckedChange={(checked) => setIsAnonymous(Boolean(checked))}
              />
              <label
                htmlFor="anonymous"
                className="text-xs font-medium text-slate-600 cursor-pointer select-none"
              >
                Keep my donation anonymous (hide name on public donor list)
              </label>
            </div>
          </div>

          {/* Security & Trust Guarantee */}
          <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-emerald-800">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Processed securely with Paystack · 100% goes to the charity cause</span>
            </div>
            <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          </div>

          {/* Submit Donation Button */}
          <Button
            type="submit"
            disabled={!isValidAmount || paystackDonation.isPending || pointsDonation.isPending}
            className="w-full h-12 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 font-bold text-white shadow-xl shadow-rose-500/25 hover:brightness-105 transition"
          >
            {paystackDonation.isPending || pointsDonation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing donation...
              </>
            ) : (
              <>
                <Heart className="mr-2 h-4 w-4 fill-current" />
                {donationMethod === "points"
                  ? `Donate ${isValidAmount ? currentAmountNum.toLocaleString() : "0"} Points`
                  : `Donate ₦${isValidAmount ? currentAmountNum.toLocaleString() : "0"} to Charity`}
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
