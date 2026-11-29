"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  Shield,
  ShieldAlert,
  Coins,
  Crown,
  Ban,
  CheckCircle2,
  RefreshCw,
  MoreVertical,
  X,
  Plus,
  Minus,
  Edit2,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_ROLES, AdminRoleKey } from "@/lib/admin-constants";
import { toast } from "sonner";

interface AdminMembersManagementProps {
  currentUser?: any;
}

export function AdminMembersManagement({ currentUser }: AdminMembersManagementProps) {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");

  // Action Modals State
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"role" | "tier" | "points" | "suspend" | null>(null);

  // Form Inputs
  const [selectedRole, setSelectedRole] = useState<AdminRoleKey>("support_agent");
  const [selectedTier, setSelectedTier] = useState<string>("gold");
  const [pointsDelta, setPointsDelta] = useState<number>(50);
  const [actionReason, setActionReason] = useState("");
  const [actionSubmitting, setActionSubmitting] = useState(false);

  useEffect(() => {
    loadMembers();
  }, [roleFilter, tierFilter]);

  const loadMembers = async () => {
    setLoading(true);
    try {
      let url = "/api/admin?action=members";
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      if (roleFilter !== "all") url += `&role=${roleFilter}`;
      if (tierFilter !== "all") url += `&tier=${tierFilter}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data && data.success && data.members) {
        setMembers(data.members);
      }
    } catch (err) {
      console.error("Load members error:", err);
      toast.error("Could not fetch members directory.");
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteAction = async () => {
    if (!selectedUser || !actionType) return;
    setActionSubmitting(true);

    try {
      let body: any = {};
      if (actionType === "role") {
        body = { action: "update-role", userId: selectedUser.id, newRole: selectedRole };
      } else if (actionType === "tier") {
        if (!actionReason.trim()) {
          toast.error("Please provide a reason for the tier adjustment.");
          setActionSubmitting(false);
          return;
        }
        body = { action: "adjust-tier", userId: selectedUser.id, newTier: selectedTier, reason: actionReason };
      } else if (actionType === "points") {
        if (!actionReason.trim()) {
          toast.error("Please provide an audit reason for points adjustment.");
          setActionSubmitting(false);
          return;
        }
        body = { action: "adjust-points", userId: selectedUser.id, pointsDelta, reason: actionReason };
      } else if (actionType === "suspend") {
        body = {
          action: "toggle-suspension",
          userId: selectedUser.id,
          isSuspended: !selectedUser.isSuspended,
          reason: actionReason || "Administrative safety action",
        };
      }

      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        setActionType(null);
        setSelectedUser(null);
        setActionReason("");
        loadMembers();
      } else {
        toast.error(data?.error || "Action could not be completed.");
      }
    } catch (err) {
      toast.error("Network error executing member action.");
    } finally {
      setActionSubmitting(false);
    }
  };

  const filteredMembers = members.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.name?.toLowerCase().includes(q) ||
      m.email?.toLowerCase().includes(q) ||
      m.referralCode?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
              <Users className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
              Identity & Access Management
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Members & Role-Based Access Control
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage member privileges, assign staff roles, adjust membership tiers, manage points balances, and govern account standing.
          </p>
        </div>

        <Button
          onClick={loadMembers}
          variant="outline"
          size="sm"
          className="rounded-xl border-slate-200 text-xs font-semibold"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh Members
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member by name, email, or code..."
            className="pl-10 h-10 text-xs sm:text-sm rounded-xl border-slate-200 bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="all">All Roles</option>
            {ADMIN_ROLES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
            <option value="member">Standard Member</option>
          </select>

          {/* Tier Filter */}
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="all">All Tiers</option>
            <option value="free">Explorer (Free)</option>
            <option value="pioneer">Pioneer</option>
            <option value="gold">Gold</option>
            <option value="diamond">Diamond</option>
            <option value="partner">Partner</option>
          </select>
        </div>
      </div>

      {/* Members Table */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <RefreshCw className="h-8 w-8 animate-spin text-sky-600" />
        </div>
      ) : filteredMembers.length === 0 ? (
        <Card className="border-slate-200 p-12 text-center space-y-3">
          <Users className="h-10 w-10 mx-auto text-slate-400" />
          <div className="text-base font-bold text-slate-900">No members found</div>
          <p className="text-xs text-slate-500">Try adjusting your search criteria or role filters.</p>
        </Card>
      ) : (
        <Card className="border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="p-3.5 pl-5">Member</th>
                  <th className="p-3.5">Tier</th>
                  <th className="p-3.5">Assigned Role</th>
                  <th className="p-3.5">Points</th>
                  <th className="p-3.5">Standing</th>
                  <th className="p-3.5">Joined</th>
                  <th className="p-3.5 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((m) => {
                  const roleDef = ADMIN_ROLES.find((r) => r.key === m.adminRole);
                  const isOwner = m.email === "johnosifriday@gmail.com" || m.email === "johnfridayosi@gmail.com";

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5 pl-5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-800 font-bold text-xs">
                            {m.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {m.name}
                              {isOwner && (
                                <Badge className="bg-purple-600 text-white text-[9px] font-bold px-1.5 py-0">
                                  OWNER
                                </Badge>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">{m.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <Badge variant="outline" className="text-[10px] uppercase font-bold text-slate-700 capitalize">
                          {m.membershipTier}
                        </Badge>
                      </td>

                      <td className="p-3.5">
                        <Badge className={`text-[10px] font-semibold border-0 ${roleDef?.badge || "bg-slate-100 text-slate-700"}`}>
                          {roleDef?.label || "Standard Member"}
                        </Badge>
                      </td>

                      <td className="p-3.5 font-bold text-slate-900">
                        {m.points.toLocaleString()} pts
                      </td>

                      <td className="p-3.5">
                        {m.isSuspended ? (
                          <Badge className="bg-rose-100 text-rose-800 border-rose-200 text-[10px] font-bold">
                            Suspended
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                            Active
                          </Badge>
                        )}
                      </td>

                      <td className="p-3.5 text-slate-400 text-[11px]">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </td>

                      <td className="p-3.5 pr-5 text-right space-x-1">
                        <Button
                          onClick={() => {
                            setSelectedUser(m);
                            setSelectedRole((m.adminRole as AdminRoleKey) || "support_agent");
                            setActionType("role");
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px] text-indigo-700 font-semibold"
                        >
                          Role
                        </Button>

                        <Button
                          onClick={() => {
                            setSelectedUser(m);
                            setSelectedTier(m.membershipTier || "gold");
                            setActionType("tier");
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px] text-sky-700 font-semibold"
                        >
                          Tier
                        </Button>

                        <Button
                          onClick={() => {
                            setSelectedUser(m);
                            setPointsDelta(50);
                            setActionType("points");
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px] text-amber-700 font-semibold"
                        >
                          Pts
                        </Button>

                        <Button
                          onClick={() => {
                            setSelectedUser(m);
                            setActionType("suspend");
                          }}
                          variant="ghost"
                          size="sm"
                          className={`h-7 px-2 text-[11px] font-semibold ${
                            m.isSuspended ? "text-emerald-700" : "text-rose-700"
                          }`}
                        >
                          {m.isSuspended ? "Unsuspend" : "Suspend"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Action Modal (Role, Tier, Points, Suspend) */}
      {selectedUser && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md border-slate-200 shadow-2xl">
            <CardHeader className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    {actionType === "role" && "Update Administrative Role"}
                    {actionType === "tier" && "Modify Membership Tier"}
                    {actionType === "points" && "Adjust Member Points Balance"}
                    {actionType === "suspend" && (selectedUser.isSuspended ? "Reactivate Account" : "Suspend Account")}
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Member: {selectedUser.name} ({selectedUser.email})
                  </CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setActionType(null)} className="rounded-xl">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              {/* Role Picker */}
              {actionType === "role" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Select Role:</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as AdminRoleKey)}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-semibold bg-white"
                  >
                    {ADMIN_ROLES.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400">
                    Granular permissions are strictly enforced based on the chosen role.
                  </p>
                </div>
              )}

              {/* Tier Picker */}
              {actionType === "tier" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Select Membership Tier:</label>
                    <select
                      value={selectedTier}
                      onChange={(e) => setSelectedTier(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2 text-xs font-semibold bg-white capitalize"
                    >
                      <option value="free">Explorer (Free)</option>
                      <option value="pioneer">Pioneer</option>
                      <option value="gold">Gold</option>
                      <option value="diamond">Diamond</option>
                      <option value="partner">Partner</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Reason / Justification:</label>
                    <Input
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Executive scholarship upgrade..."
                      className="text-xs rounded-xl"
                    />
                  </div>
                </div>
              )}

              {/* Points Adjuster */}
              {actionType === "points" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Points Adjustment (Positive to Add, Negative to Deduct):
                    </label>
                    <Input
                      type="number"
                      value={pointsDelta}
                      onChange={(e) => setPointsDelta(Number(e.target.value))}
                      className="text-xs rounded-xl font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Audit Reason:</label>
                    <Input
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Bounty prize, hackathon victory..."
                      className="text-xs rounded-xl"
                    />
                  </div>
                </div>
              )}

              {/* Suspend Confirmation */}
              {actionType === "suspend" && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    {selectedUser.isSuspended
                      ? "Are you sure you want to lift the suspension for this member? Normal platform access will be restored."
                      : "Suspending this account will restrict the member from logging in or executing actions."}
                  </p>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Suspension Reason:</label>
                    <Input
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Terms of service violation..."
                      className="text-xs rounded-xl"
                    />
                  </div>
                </div>
              )}

              <Button
                onClick={handleExecuteAction}
                disabled={actionSubmitting}
                className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white font-semibold text-xs h-10"
              >
                {actionSubmitting ? "Executing..." : "Confirm & Save Changes"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
