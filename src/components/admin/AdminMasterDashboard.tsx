"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  UserCheck,
  UserPlus,
  CreditCard,
  RefreshCw,
  CircleDollarSign,
  Undo2,
  Coins,
  Award,
  Share2,
  Building2,
  Compass,
  GraduationCap,
  CalendarDays,
  ShoppingBag,
  LifeBuoy,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MasterDashboardKPIs } from "@/lib/admin-constants";
import { toast } from "sonner";

interface AdminMasterDashboardProps {
  onNavigateTab: (tabId: string) => void;
  currentUser?: any;
}

export function AdminMasterDashboard({ onNavigateTab, currentUser }: AdminMasterDashboardProps) {
  const [kpis, setKpis] = useState<MasterDashboardKPIs | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("all");

  useEffect(() => {
    loadKPIs();
  }, [dateRange]);

  const loadKPIs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin?action=kpis&range=${dateRange}`);
      const data = await res.json();
      if (data && data.success && data.kpis) {
        setKpis(data.kpis);
      } else {
        toast.error("Could not load administrative KPIs.");
      }
    } catch (err) {
      console.error("KPI load error:", err);
      toast.error("Network error fetching KPI metrics.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !kpis) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin text-sky-600" />
        <div className="text-sm font-medium text-slate-500">Compiling Master Dashboard Metrics...</div>
      </div>
    );
  }

  const k = kpis || {
    totalMembers: 0,
    activeMembers: 0,
    newRegistrations: 0,
    membershipDistribution: {},
    paidMemberships: 0,
    subscriptionRenewals: 0,
    paymentCollections: 0,
    refunds: 0,
    refundCount: 0,
    pointsIssued: 0,
    rewardsRedeemed: 0,
    referralPerformance: { totalReferrals: 0, topReferrers: [] },
    partnerCount: 0,
    opportunitiesPublished: 0,
    academyEnrolments: 0,
    eventRegistrations: 0,
    marketplaceActivity: { totalAdverts: 0, activeAdverts: 0, cardOrdersCount: 0, cardOrdersVolume: 0 },
    supportTickets: { total: 0, open: 0, inProgress: 0, resolved: 0 },
  };

  const totalMembersSafe = Math.max(1, k.totalMembers);
  const activePercent = Math.round((k.activeMembers / totalMembersSafe) * 100);

  return (
    <div className="space-y-8">
      {/* Top Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
              Executive Governance
            </span>
            <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[10px] font-semibold">
              Live System Active
            </Badge>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Unified Administrative Control Centre
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-2xl">
            Real-time operational intelligence across members, financial transactions, partner networks, learning curricula, and support escalations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Date range filter */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 text-xs">
            <button
              onClick={() => setDateRange("all")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                dateRange === "all" ? "bg-[#071b42] text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setDateRange("30d")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                dateRange === "30d" ? "bg-[#071b42] text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Last 30 Days
            </button>
            <button
              onClick={() => setDateRange("7d")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                dateRange === "7d" ? "bg-[#071b42] text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              7 Days
            </button>
          </div>

          <Button
            onClick={loadKPIs}
            variant="outline"
            size="sm"
            className="rounded-xl border-slate-200 text-xs font-semibold"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* 4 Pillar Hero Summary Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Members */}
        <Card
          onClick={() => onNavigateTab("members")}
          className="group cursor-pointer border-slate-200/90 transition hover:border-purple-300 hover:shadow-lg shadow-xs"
        >
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Members</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600 group-hover:scale-110 transition">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900">{k.totalMembers.toLocaleString()}</div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
              <span className="flex items-center text-emerald-600 font-semibold gap-1">
                <UserCheck className="h-3.5 w-3.5" /> {k.activeMembers} active ({activePercent}%)
              </span>
              <span className="text-purple-600 font-medium">+{k.newRegistrations} new</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Financial Collections */}
        <Card
          onClick={() => onNavigateTab("financial-records")}
          className="group cursor-pointer border-slate-200/90 transition hover:border-emerald-300 hover:shadow-lg shadow-xs"
        >
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Collections</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition">
                <CircleDollarSign className="h-4 w-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-emerald-700">
              ₦{k.paymentCollections.toLocaleString()}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
              <span>{k.paidMemberships} paid active</span>
              {k.refundCount > 0 ? (
                <span className="text-rose-600 font-medium">₦{k.refunds.toLocaleString()} refunded</span>
              ) : (
                <span className="text-emerald-600 font-medium">Zero refunds</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Opportunities & Partners */}
        <Card
          onClick={() => onNavigateTab("opportunities")}
          className="group cursor-pointer border-slate-200/90 transition hover:border-sky-300 hover:shadow-lg shadow-xs"
        >
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Ecosystem</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 group-hover:scale-110 transition">
                <Compass className="h-4 w-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900">{k.opportunitiesPublished}</div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
              <span className="text-sky-700 font-semibold">{k.partnerCount} verified partners</span>
              <span>{k.academyEnrolments} LMS students</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Support Desk */}
        <Card
          onClick={() => onNavigateTab("support")}
          className="group cursor-pointer border-slate-200/90 transition hover:border-teal-300 hover:shadow-lg shadow-xs"
        >
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Support Desk</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 group-hover:scale-110 transition">
                <LifeBuoy className="h-4 w-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900">{k.supportTickets.total}</div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
              <span className="text-amber-600 font-bold">{k.supportTickets.open} tickets open</span>
              <span className="text-emerald-600 font-semibold">{k.supportTickets.resolved} resolved</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comprehensive 17-Metric Control Grid (Section A) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            Complete Master Dashboard KPI Suite (17 Core Operational Metrics)
          </h3>
          <span className="text-xs text-slate-500">All data synced directly from Hostinger MySQL</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {/* 1. Total Members */}
          <div
            onClick={() => onNavigateTab("members")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>1. Total Members</span>
              <Users className="h-4 w-4 text-purple-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{k.totalMembers.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">All registered community accounts</div>
          </div>

          {/* 2. Active Members */}
          <div
            onClick={() => onNavigateTab("members")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>2. Active Members</span>
              <UserCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-700">{k.activeMembers.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-emerald-600 font-semibold">{activePercent}% active last 30d</div>
          </div>

          {/* 3. New Registrations */}
          <div
            onClick={() => onNavigateTab("members")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>3. New Registrations</span>
              <UserPlus className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-blue-700">{k.newRegistrations.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Joined in the last 30 days</div>
          </div>

          {/* 4. Membership Distribution */}
          <div
            onClick={() => onNavigateTab("plans")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>4. Distribution</span>
              <Layers className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900">
              {Object.keys(k.membershipDistribution).length} Active Tiers
            </div>
            <div className="mt-1 text-[11px] text-slate-500 truncate">
              Gold: {k.membershipDistribution["gold"] || 0} · Diamond: {k.membershipDistribution["diamond"] || 0}
            </div>
          </div>

          {/* 5. Paid Memberships */}
          <div
            onClick={() => onNavigateTab("subscriptions")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>5. Paid Memberships</span>
              <CreditCard className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-700">{k.paidMemberships.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Pioneer, Gold & Diamond active</div>
          </div>

          {/* 6. Subscription Renewals */}
          <div
            onClick={() => onNavigateTab("subscriptions")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>6. Sub Renewals</span>
              <RefreshCw className="h-4 w-4 text-sky-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{k.subscriptionRenewals.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Scheduled auto-rebill pipeline</div>
          </div>

          {/* 7. Payment Collections */}
          <div
            onClick={() => onNavigateTab("financial-records")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>7. Payment Collections</span>
              <CircleDollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-700">
              ₦{k.paymentCollections.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-emerald-600">Paystack Verified Collections</div>
          </div>

          {/* 8. Refunds */}
          <div
            onClick={() => onNavigateTab("financial-records")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>8. Refunds</span>
              <Undo2 className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₦{k.refunds.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">{k.refundCount} processed reversals</div>
          </div>

          {/* 9. Points Issued */}
          <div
            onClick={() => onNavigateTab("points")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>9. Points Issued</span>
              <Coins className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-700">{k.pointsIssued.toLocaleString()} pts</div>
            <div className="mt-1 text-[11px] text-slate-400">Circulating rewards treasury</div>
          </div>

          {/* 10. Rewards Redeemed */}
          <div
            onClick={() => onNavigateTab("rewards")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>10. Rewards Redeemed</span>
              <Award className="h-4 w-4 text-orange-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{k.rewardsRedeemed.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Claims & perk redemptions</div>
          </div>

          {/* 11. Referral Performance */}
          <div
            onClick={() => onNavigateTab("referrals")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>11. Referrals</span>
              <Share2 className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-teal-700">
              {k.referralPerformance.totalReferrals.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Affiliate signups recorded</div>
          </div>

          {/* 12. Partner Count */}
          <div
            onClick={() => onNavigateTab("partners")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>12. Partner Count</span>
              <Building2 className="h-4 w-4 text-cyan-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-cyan-800">{k.partnerCount.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Verified commercial merchants</div>
          </div>

          {/* 13. Opportunities Published */}
          <div
            onClick={() => onNavigateTab("opportunities")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>13. Radar Opportunities</span>
              <Compass className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{k.opportunitiesPublished.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-amber-700 font-semibold">Active commercial postings</div>
          </div>

          {/* 14. Academy Enrolments */}
          <div
            onClick={() => onNavigateTab("academy")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>14. Academy Enrolments</span>
              <GraduationCap className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-blue-700">{k.academyEnrolments.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Active student curricula</div>
          </div>

          {/* 15. Event Registrations */}
          <div
            onClick={() => onNavigateTab("events")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>15. Event Registrations</span>
              <CalendarDays className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{k.eventRegistrations.toLocaleString()}</div>
            <div className="mt-1 text-[11px] text-slate-400">Class & webinar attendees</div>
          </div>

          {/* 16. Marketplace Activity */}
          <div
            onClick={() => onNavigateTab("marketplace")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>16. Marketplace Activity</span>
              <ShoppingBag className="h-4 w-4 text-pink-600" />
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900">
              {k.marketplaceActivity.totalAdverts} Ads · {k.marketplaceActivity.cardOrdersCount} Cards
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              ₦{k.marketplaceActivity.cardOrdersVolume.toLocaleString()} Card Orders Vol
            </div>
          </div>

          {/* 17. Support Tickets */}
          <div
            onClick={() => onNavigateTab("support")}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs cursor-pointer transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>17. Support Tickets</span>
              <LifeBuoy className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {k.supportTickets.open} <span className="text-xs text-slate-400 font-normal">Open</span>
            </div>
            <div className="mt-1 text-[11px] text-teal-700 font-medium">
              {k.supportTickets.inProgress} in progress · {k.supportTickets.resolved} resolved
            </div>
          </div>
        </div>
      </div>

      {/* Two Columns: Membership Distribution & Top Referrers */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Tier Distribution Breakdown */}
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-slate-900">Membership Tier Distribution</CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Active members categorized by subscription tier
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {["explorer", "pioneer", "gold", "diamond", "partner"].map((tier) => {
              const count = k.membershipDistribution[tier] || 0;
              const pct = Math.round((count / totalMembersSafe) * 100);
              return (
                <div key={tier} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 capitalize">
                    <span>{tier} Member</span>
                    <span>{count} ({pct}%)</span>
                  </div>
                  <Progress value={pct} className="h-2 bg-slate-100" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Top Referral Performance Leaderboard */}
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-slate-900">Top Referral Performance</CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Affiliates driving new verified registrations
                </CardDescription>
              </div>
              <Badge className="bg-teal-100 text-teal-800 border-0 text-xs">
                {k.referralPerformance.totalReferrals} Total
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {k.referralPerformance.topReferrers.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No referral activity recorded yet</div>
            ) : (
              k.referralPerformance.topReferrers.map((ref, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">{ref.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{ref.code}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-teal-700 text-sm">{ref.count}</span>
                    <span className="text-[10px] text-slate-400 block">referrals</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
