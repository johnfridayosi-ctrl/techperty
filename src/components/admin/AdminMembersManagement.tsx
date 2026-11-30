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
  UserCheck,
  ShieldCheck,
  Award,
  Layers,
  Sparkles,
  ArrowRight,
  UserPlus,
  UserMinus,
  Check,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_ROLES, AdminRoleKey } from "@/lib/admin-constants";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ADMIN_ROLES, ALL_ROLES_WITH_MEMBER, AdminRoleKey, ROLE_PERMISSIONS } from "@/lib/admin-constants";
import { toast } from "sonner";

interface AdminMembersManagementProps {
  currentUser?: any;
}

export function AdminMembersManagement({ currentUser }: AdminMembersManagementProps) {
  const [activeTab, setActiveTab] = useState<"directory" | "managers">("directory");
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
  const [selectedRole, setSelectedRole] = useState<string>("support_agent");
  const [selectedTier, setSelectedTier] = useState<string>("gold");
  const [pointsDelta, setPointsDelta] = useState<number>(50);
  const [actionReason, setActionReason] = useState("");
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // Dedicated "Assign Manager at Level" Modal State
  const [assigningLevel, setAssigningLevel] = useState<any | null>(null);
  const [managerSearchTerm, setManagerSearchTerm] = useState("");
  const [targetManagerUser, setTargetManagerUser] = useState<any | null>(null);
  const [managerAssignNotes, setManagerAssignNotes] = useState("");
  const [savingManagerAssignment, setSavingManagerAssignment] = useState(false);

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
        body = {
          action: "update-role",
          userId: selectedUser.id,
          newRole: selectedRole,
          notes: actionReason || "Administrative role assignment",
        };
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
        toast.success(data.message || "Action executed successfully.");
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

  // Save Manager at Specific Level
  const handleSaveManagerAtLevel = async () => {
    if (!assigningLevel || !targetManagerUser) {
      toast.error("Please search and select a member to designate as manager.");
      return;
    }

    setSavingManagerAssignment(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-role",
          userId: targetManagerUser.id,
          newRole: assigningLevel.key,
          notes: managerAssignNotes || `Assigned as ${assigningLevel.label} (Level ${assigningLevel.level})`,
        }),
      });

      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message || `Manager saved: ${targetManagerUser.name} is now ${assigningLevel.label}.`);
        setAssigningLevel(null);
        setTargetManagerUser(null);
        setManagerSearchTerm("");
        setManagerAssignNotes("");
        loadMembers();
      } else {
        toast.error(data?.error || "Failed to save manager assignment.");
      }
    } catch (err) {
      toast.error("Network error while saving manager assignment.");
    } finally {
      setSavingManagerAssignment(false);
    }
  };

  // Revoke Manager Role Back to Member
  const handleRevokeManager = async (user: any) => {
    if (!confirm(`Revoke manager privileges for ${user.name}? They will be returned to Standard Member status.`)) {
      return;
    }

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-role",
          userId: user.id,
          newRole: "member",
          notes: "Manager privileges revoked by administrator",
        }),
      });

      const data = await res.json();
      if (data && data.success) {
        toast.success(`${user.name} has been returned to Standard Member.`);
        loadMembers();
      } else {
        toast.error(data?.error || "Failed to revoke manager role.");
      }
    } catch (err) {
      toast.error("Error revoking manager role.");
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

  // Filter candidates for manager assignment picker
  const managerCandidates = members.filter((m) => {
    if (!managerSearchTerm.trim()) return true;
    const q = managerSearchTerm.toLowerCase();
    return m.name?.toLowerCase().includes(q) || m.email?.toLowerCase().includes(q);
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
            Members & Managerial Hierarchy
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage member privileges, assign staff roles, adjust membership tiers, manage points balances, and govern account standing.
            Assign and save managers at every organizational level, govern role-based permissions, and manage member standings.
          </p>
        </div>

        <Button
          onClick={loadMembers}
          variant="outline"
          size="sm"
          className="rounded-xl border-slate-200 text-xs font-semibold"
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadMembers}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin text-sky-600" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Sub-Tabs: Members Directory vs Managers at Every Level */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab("directory")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${activeTab === "directory"
            ? "bg-[#071b42] text-white shadow-sm"
            : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh Members
        </Button>
        <Users className="h-3.5 w-3.5" /> All Members Directory ({members.length})
      </button>

      <button
        onClick={() => setActiveTab("managers")}
        className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${activeTab === "managers"
          ? "bg-[#071b42] text-white shadow-sm"
          : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
      >
        <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
        Managers at Every Level (10 Hierarchy Tiers)
      </button>
    </div>

      {/* Search and Filters */ }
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
    {/* TAB 1: MEMBERS DIRECTORY */}
    {activeTab === "directory" && (
      <div className="space-y-4">
        {/* Search & Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member name, email, referral code..."
              className="pl-9 rounded-xl border-slate-200 text-xs bg-white"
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
            <div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
              >
                <option value="all">All Administrative Roles & Members</option>
                <option value="member">Standard Members Only</option>
                {ADMIN_ROLES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label} (Level {r.level})
                  </option>
                ))}
              </select>
            </div>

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
        <div>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none capitalize"
          >
            <option value="all">All Membership Tiers</option>
            <option value="free">Free / Explorer</option>
            <option value="gold">Gold</option>
            <option value="diamond">Diamond</option>
            <option value="obsidian">Obsidian</option>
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
                {/* Members Table */ }
                {
                  loading ? (
                    <div className="flex items-center justify-center p-12 text-xs text-slate-500">
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin text-sky-600" /> Fetching members directory...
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
                              <th className="p-3.5">Assigned Manager Level</th>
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
                                {m.name ? m.name.charAt(0).toUpperCase() : "U"}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                  {m.name}
                                  {isOwner && (
                                    <Badge className="bg-purple-600 text-white text-xs font-bold px-2 py-0.5">
                                      OWNER
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500">{m.email}</div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <Badge variant="outline" className="text-xs uppercase font-bold text-slate-700 capitalize px-2 py-0.5">
                              {m.membershipTier}
                            </Badge>
                          </td>

                          <td className="p-3.5">
                            {roleDef ? (
                              <Badge className={`text-xs font-semibold border-0 px-2 py-0.5 ${roleDef.badge}`}>
                                Level {roleDef.level} · {roleDef.label}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs bg-slate-50 text-slate-600 border-slate-200 px-2 py-0.5">
                                Standard Member
                              </Badge>
                            )}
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

                          <td className="p-3.5">
                            {m.isSuspended ? (
                              <Badge className="bg-rose-100 text-rose-800 border-rose-200 text-xs font-bold px-2 py-0.5">
                                Suspended
                              </Badge>
                            ) : (
                              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-xs font-bold px-2 py-0.5">
                                Active
                              </Badge>
                            )}
                          </td>

                          <td className="p-3.5 text-slate-500 text-xs">
                            {m.createdAt ? new Date(m.createdAt).toLocaleDateString() : "—"}
                          </td>

                          <td className="p-3.5 pr-5 text-right space-x-1">
                            <Button
                              onClick={() => {
                                setSelectedUser(m);
                                setSelectedRole(m.adminRole || "member");
                                setActionType("role");
                              }}
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs text-indigo-700 font-semibold border-indigo-200 hover:bg-indigo-50 rounded-lg"
                            >
                              Assign Role
                            </Button>

                            <Button
                              onClick={() => {
                                setSelectedUser(m);
                                setSelectedTier(m.membershipTier || "gold");
                                setActionType("tier");
                              }}
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-sky-700 font-semibold"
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
                              className="h-7 px-2 text-xs text-amber-700 font-semibold"
                            >
                              Points
                            </Button>

                            <Button
                              onClick={() => {
                                setSelectedUser(m);
                                setActionType("suspend");
                              }}
                              variant="ghost"
                              size="sm"
                              className={`h-7 px-2 text-xs font-semibold ${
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
        </div>
      </div>
    </Card>

          {/* List of All 10 Managerial Levels */ }
  <div className="grid grid-cols-1 gap-4">
    {ADMIN_ROLES.map((role) => {
      // Find all members who currently hold this role
      const assignedMembers = members.filter((m) => m.adminRole === role.key);

      return (
        <Card key={role.key} className="border-slate-200 shadow-xs hover:border-slate-300 transition">
          <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Badge className={`text-xs font-bold px-2.5 py-1 ${role.badge}`}>
                  Level {role.level}
                </Badge>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    {role.label}
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    {role.description}
                  </CardDescription>
                </div>
              </div>

              <Button
                size="sm"
                onClick={() => {
                  setAssigningLevel(role);
                  setTargetManagerUser(null);
                  setManagerSearchTerm("");
                  setManagerAssignNotes("");
                }}
                className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs font-semibold shrink-0 shadow-xs"
              >
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Assign & Save Manager
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-4 sm:p-5">
            <div className="text-xs font-semibold text-slate-700 mb-2.5 flex items-center justify-between">
              <span>Currently Designated Managers ({assignedMembers.length}):</span>
            </div>

            {assignedMembers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-500">
                No manager currently assigned to {role.label}. Click "+ Assign & Save Manager" to designate a member.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {assignedMembers.map((mgr) => {
                  const isOwner = mgr.email === "johnosifriday@gmail.com" || mgr.email === "johnfridayosi@gmail.com";

                  return (
                    <div
                      key={mgr.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:shadow-xs transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200">
                          {mgr.name ? mgr.name.charAt(0).toUpperCase() : "M"}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-xs truncate flex items-center gap-1">
                            <span>{mgr.name}</span>
                            {isOwner && (
                              <Badge className="bg-purple-600 text-white text-[8px] font-bold px-1 py-0">
                                OWNER
                              </Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{mgr.email}</div>
                        </div>
                      </div>

                      {!isOwner && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevokeManager(mgr)}
                          className="h-7 text-[11px] text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 rounded-lg shrink-0"
                          title="Revoke manager role back to Standard Member"
                        >
                          Revoke
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      );
    })}
  </div>
        </div >
      )
}

                  <CardContent className="p-4 sm:p-5">
                    <div className="text-xs font-semibold text-slate-700 mb-2.5 flex items-center justify-between">
                      <span>Currently Designated Managers ({assignedMembers.length}):</span>
                    </div>

                    {assignedMembers.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-500">
                        No manager currently assigned to {role.label}. Click "+ Assign & Save Manager" to designate a member.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {assignedMembers.map((mgr) => {
                          const isOwner = mgr.email === "johnosifriday@gmail.com" || mgr.email === "johnfridayosi@gmail.com";

                          return (
                            <div
                              key={mgr.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:shadow-xs transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200">
                                  {mgr.name ? mgr.name.charAt(0).toUpperCase() : "M"}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 text-xs truncate flex items-center gap-1">
                                    <span>{mgr.name}</span>
                                    {isOwner && (
                                      <Badge className="bg-purple-600 text-white text-xs font-bold px-2 py-0.5">
                                        OWNER
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-xs text-slate-500 truncate">{mgr.email}</div>
                                </div>
                              </div>

                              {!isOwner && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRevokeManager(mgr)}
                                  className="h-7 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 rounded-lg shrink-0"
                                  title="Revoke manager role back to Standard Member"
                                >
                                  Revoke
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-4">
          {/* Role Picker */}
          {actionType === "role" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Select Role:</label>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Select Managerial Level / Role:</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as AdminRoleKey)}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-semibold bg-white"
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold bg-white"
                  >
                    <option value="member">Standard Member (No Management Access)</option>
                    {ADMIN_ROLES.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                        Level {r.level} · {r.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400">
                    Granular permissions are strictly enforced based on the chosen role.
                  </p>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200/60 leading-relaxed">
                    {selectedRole === "member"
                      ? "Standard member with no administrative or managerial permissions."
                      : ADMIN_ROLES.find((r) => r.key === selectedRole)?.description}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">
                      Assignment Justification / Audit Notes:
                    </label>
                    <Input
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Designating as Finance Administrator for Q4"
                      className="rounded-xl border-slate-200 text-xs"
                    />
                  </div>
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
                      <option value="obsidian">Obsidian</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Reason / Justification:</label>
                    <Input
                    <label className="text-xs font-semibold text-slate-700">Reason for Tier Adjustment *:</label>
                    <Textarea
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Executive scholarship upgrade..."
                      className="text-xs rounded-xl"
                      placeholder="e.g., Executive promotional upgrade, annual partner sponsorship"
                      className="rounded-xl border-slate-200 text-xs"
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Points Adjuster */}
              {/* Points Adjustment */}
              {actionType === "points" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Points Adjustment (Positive to Add, Negative to Deduct):
                      Points Delta (Positive to Add, Negative to Deduct):
                    </label>
                    <Input
                      type="number"
                      value={pointsDelta}
                      onChange={(e) => setPointsDelta(Number(e.target.value))}
                      className="text-xs rounded-xl font-bold"
                      className="rounded-xl border-slate-200 text-xs"
                    />
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setPointsDelta(50)} className="text-xs h-7">
                        +50
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setPointsDelta(100)} className="text-xs h-7">
                        +100
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setPointsDelta(-50)} className="text-xs h-7 text-rose-600">
                        -50
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Audit Reason:</label>
                    <Input
                    <label className="text-xs font-semibold text-slate-700">Audit Justification *:</label>
                    <Textarea
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Bounty prize, hackathon victory..."
                      className="text-xs rounded-xl"
                      placeholder="e.g. Compensation for platform testing mission completion"
                      className="rounded-xl border-slate-200 text-xs"
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Suspend Confirmation */}
              {/* Suspension */}
              {actionType === "suspend" && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    {selectedUser.isSuspended
                      ? "Are you sure you want to lift the suspension for this member? Normal platform access will be restored."
                      : "Suspending this account will restrict the member from logging in or executing actions."}
                      ? "Reactivating this account will restore access to community modules, opportunity submissions, and the marketplace."
                      : "Suspending this account immediately terminates active sessions and blocks all platform interactions."}
                  </p>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Suspension Reason:</label>
                    <Input
                    <label className="text-xs font-semibold text-slate-700">Audit Reason:</label>
                    <Textarea
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="e.g. Terms of service violation..."
                      className="text-xs rounded-xl"
                      placeholder="State reason for suspension / reactivation..."
                      className="rounded-xl border-slate-200 text-xs"
                      rows={2}
                    />
                  </div>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex justify-end gap-2 border-t border-slate-100 p-4">
              <Button variant="ghost" size="sm" onClick={() => setActionType(null)} className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteAction}
                disabled={actionSubmitting}
                className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white font-semibold text-xs h-10"
                className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs font-semibold"
              >
                {actionSubmitting ? "Executing..." : "Confirm & Save Changes"}
                {actionSubmitting ? "Saving Changes..." : "Save Manager Assignment"}
              </Button>
            </CardContent>
            </CardFooter>
      </Card>
    </div>
  )
}

{/* Dedicated Dialog: Assign Manager at Specific Level */ }
<Dialog open={Boolean(assigningLevel)} onOpenChange={(open) => !open && setAssigningLevel(null)}>
  <DialogContent className="max-w-md">
    <DialogHeader>
      <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
        <UserPlus className="h-5 w-5 text-blue-600" />
        Assign {assigningLevel?.label}
      </DialogTitle>
      <DialogDescription className="text-xs text-slate-500">
        Designate and save a manager for <strong>{assigningLevel?.label} (Level {assigningLevel?.level})</strong>.
      </DialogDescription>
    </DialogHeader>

          {assigningLevel && (
            <div className="space-y-4 py-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70 text-slate-600">
                <div className="font-semibold text-slate-800 text-xs mb-1">Scope of Authority:</div>
                <p className="leading-relaxed text-xs">{assigningLevel.description}</p>
              </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            1. Search Registered Member:
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={managerSearchTerm}
              onChange={(e) => setManagerSearchTerm(e.target.value)}
              placeholder="Type name or email to search..."
              className="pl-8 h-9 rounded-xl border-slate-200 text-xs"
            />
          </div>
        </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  2. Select Member Candidate:
                </label>
                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                  {managerCandidates.slice(0, 15).map((candidate) => (
                    <div
                      key={candidate.id}
                      onClick={() => setTargetManagerUser(candidate)}
                      className={`flex items-center justify-between p-2.5 cursor-pointer transition ${
                        targetManagerUser?.id === candidate.id ? "bg-blue-50/80 font-bold" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-slate-900 truncate">{candidate.name}</div>
                        <div className="text-xs text-slate-500 truncate">{candidate.email}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant="outline" className="text-xs text-slate-600 px-2 py-0.5">
                          {candidate.adminRole || "member"}
                        </Badge>
                        {targetManagerUser?.id === candidate.id && (
                          <Check className="h-4 w-4 text-blue-600" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    {candidate.adminRole || "member"}
                  </Badge>
                  {targetManagerUser?.id === candidate.id && (
                    <Check className="h-4 w-4 text-blue-600" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

              {targetManagerUser && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-emerald-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs uppercase font-bold tracking-wider block text-emerald-600">Selected Candidate</span>
                    <span className="font-bold text-xs">{targetManagerUser.name}</span> ({targetManagerUser.email})
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  3. Assignment Notes / Terms (Optional):
                </label>
                <Input
                  value={managerAssignNotes}
                  onChange={(e) => setManagerAssignNotes(e.target.value)}
                  placeholder="e.g. Appointed as Lead Opportunity Manager"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          </div>
        )}

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            3. Assignment Notes / Terms (Optional):
          </label>
          <Input
            value={managerAssignNotes}
            onChange={(e) => setManagerAssignNotes(e.target.value)}
            placeholder="e.g. Appointed as Lead Opportunity Manager"
            className="rounded-xl border-slate-200 text-xs"
          />
        </div>
      </div>
    )}

    <DialogFooter className="gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setAssigningLevel(null)}
        className="rounded-xl text-xs"
      >
        Cancel
      </Button>
      <Button
        size="sm"
        onClick={handleSaveManagerAtLevel}
        disabled={savingManagerAssignment || !targetManagerUser}
        className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs font-semibold"
      >
        {savingManagerAssignment ? "Saving Manager..." : "Save Manager Assignment"}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
    </div >
  );
}
