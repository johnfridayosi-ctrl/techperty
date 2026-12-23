"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Headphones,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  UserCheck,
  XCircle,
} from "lucide-react";
import { PARTNER_CATEGORIES } from "@/lib/partner-constants";

function getAuthHeaders(extra?: Record<string, string>) {
  const token = typeof window !== "undefined" ? localStorage.getItem("app_session_id") : null;
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export default function AdminPartnersManagement() {
  const [partners, setPartners] = useState<any[]>([]);
  const [redemptions, setRedemptions] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"partners" | "audit" | "issues" | "tickets">("partners");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Issue Resolution Modal
  const [resolvingIssue, setResolvingIssue] = useState<any | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [isResolving, setIsResolving] = useState(false);

  // Ticket Reply Modal
  const [replyingTicket, setReplyingTicket] = useState<any | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState("");
  const [isReplying, setIsReplying] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/partners?action=admin_overview", {
        cache: "no-store",
        credentials: "include",
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to load partner management data.");
      }
      setPartners(data.partners || []);
      setRedemptions(data.redemptions || []);
      setIssues(data.issues || []);
      setTickets(data.tickets || []);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to load partner management data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update Partner Status
  const handleUpdateStatus = async (partnerId: number, status: string) => {
    try {
      const apiRes = await fetch("/api/partners", {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ action: "admin_update_status", partnerId, status }),
      });
      const res = await apiRes.json().catch(() => null);
      if (apiRes.ok && res?.success) {
        toast.success(res.message);
        loadData();
      } else {
        toast.error(res?.error || "Failed to update partner status.");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Toggle Verification Status
  const handleToggleVerification = async (partnerId: number, current: string) => {
    const nextStatus = current === "featured" ? "verified" : current === "verified" ? "registered" : "featured";
    try {
      const apiRes = await fetch("/api/partners", {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "admin_update_status",
          partnerId,
          verificationStatus: nextStatus,
        }),
      });
      const res = await apiRes.json().catch(() => null);
      if (apiRes.ok && res?.success) {
        toast.success(`Partner marked as ${nextStatus.toUpperCase()}`);
        loadData();
      } else {
        toast.error(res?.error || "Failed to update verification status.");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Resolve Issue
  const handleResolveIssue = async () => {
    if (!resolvingIssue) return;
    setIsResolving(true);
    try {
      const apiRes = await fetch("/api/partners", {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "admin_resolve_issue",
          issueId: resolvingIssue.id,
          adminNote,
        }),
      });
      const res = await apiRes.json().catch(() => null);
      if (apiRes.ok && res?.success) {
        toast.success(res.message);
        setResolvingIssue(null);
        setAdminNote("");
        loadData();
      } else {
        toast.error(res?.error || "Failed to resolve issue.");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsResolving(false);
    }
  };

  // Reply Support Ticket
  const handleReplyTicket = async () => {
    if (!replyingTicket || !ticketReplyText.trim()) return;
    setIsReplying(true);
    try {
      const apiRes = await fetch("/api/partners", {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "admin_reply_ticket",
          ticketId: replyingTicket.id,
          adminReply: ticketReplyText,
          status: "resolved",
        }),
      });
      const res = await apiRes.json().catch(() => null);
      if (apiRes.ok && res?.success) {
        toast.success(res.message);
        setReplyingTicket(null);
        setTicketReplyText("");
        loadData();
      } else {
        toast.error(res?.error || "Failed to reply to support ticket.");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsReplying(false);
    }
  };

  const filteredPartners = partners.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.businessName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Partner & Ecosystem Management</h2>
          <p className="text-xs text-slate-500">
            Verify merchant businesses, review member claims, manage offers, and audit redemptions.
          </p>
        </div>

        <Button onClick={loadData} variant="outline" size="sm" className="rounded-xl gap-1.5 self-start">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Registry
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "partners", label: `Partners Directory (${partners.length})`, icon: Building2 },
          { id: "audit", label: `Redemption Audit (${redemptions.length})`, icon: FileSpreadsheet },
          { id: "issues", label: `Reported Issues (${issues.filter((i) => i.status === "pending").length})`, icon: ShieldAlert },
          { id: "tickets", label: `Support Tickets (${tickets.filter((t) => t.status === "open").length})`, icon: Headphones },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PARTNERS LIST */}
      {activeTab === "partners" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search partners..."
                className="pl-9 h-10 rounded-xl text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="pending">Pending Approval</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <Card className="rounded-2xl border-slate-200 overflow-hidden shadow-sm bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-4">Partner Business</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Verification</th>
                    <th className="p-4">Account Status</th>
                    <th className="p-4">Offers / Claims</th>
                    <th className="p-4 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPartners.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-4">
                        <div className="font-bold text-slate-900 text-sm">{p.businessName}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{p.location}</span>
                          {p.manager && (
                            <span className="text-purple-700">
                              (Manager: {p.manager.email})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 capitalize font-medium text-slate-700">
                        {p.category.replace(/_/g, " ")}
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => handleToggleVerification(p.id, p.verificationStatus)}
                          className="cursor-pointer"
                          title="Click to cycle status: Registered -> Featured -> Verified"
                        >
                          {p.verificationStatus === "featured" ? (
                            <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-white border-0 text-xs px-2 py-0.5 gap-1">
                              <Sparkles className="h-3 w-3" />
                              Featured
                            </Badge>
                          ) : p.verificationStatus === "verified" ? (
                            <Badge className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-0 text-xs px-2 py-0.5 gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Verified
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-slate-300 text-slate-600 text-xs px-2 py-0.5">
                              Registered
                            </Badge>
                          )}
                        </button>
                      </td>
                      <td className="p-4">
                        <Badge
                          className={`text-xs px-2 py-0.5 border-0 font-semibold ${
                            p.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : p.status === "suspended"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-slate-600">
                        {p._count.offers} active • {p._count.redemptions} redeemed
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {p.status === "active" ? (
                          <Button
                            onClick={() => handleUpdateStatus(p.id, "suspended")}
                            size="sm"
                            variant="outline"
                            className="text-rose-600 hover:bg-rose-50 rounded-xl text-xs h-8"
                          >
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleUpdateStatus(p.id, "active")}
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs h-8"
                          >
                            Activate
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: AUDIT TRAIL */}
      {activeTab === "audit" && (
        <Card className="rounded-2xl border-slate-200 overflow-hidden shadow-sm bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4">Voucher Reference</th>
                  <th className="p-4">Partner Venue</th>
                  <th className="p-4">Member Account</th>
                  <th className="p-4">Benefit Granted</th>
                  <th className="p-4">Savings Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {redemptions.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-4 font-mono font-bold text-purple-900">{r.voucherCode}</td>
                    <td className="p-4 font-semibold text-slate-900">{r.partner?.businessName}</td>
                    <td className="p-4">
                      <div className="font-medium text-slate-800">{r.user?.name || "Member"}</div>
                      <div className="text-xs text-slate-500">{r.user?.referralCode} ({r.user?.membershipTier})</div>
                    </td>
                    <td className="p-4 text-slate-700">{r.offer?.title}</td>
                    <td className="p-4 font-bold text-emerald-700">₦{(r.savingsAmount || 0).toLocaleString()}</td>
                    <td className="p-4">
                      <Badge className={r.status === "redeemed" ? "bg-emerald-100 text-emerald-800 border-0" : "bg-cyan-100 text-cyan-800 border-0"}>
                        {r.status}
                      </Badge>
                    </td>
                    <td className="p-4 text-slate-500">{new Date(r.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: REPORTED ISSUES */}
      {activeTab === "issues" && (
        <div className="space-y-3">
          {issues.map((i) => (
            <Card key={i.id} className="rounded-2xl border-slate-200 bg-white p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">Partner: {i.partner?.businessName}</span>
                    <Badge variant={i.status === "pending" ? "destructive" : "default"} className="text-xs px-2 py-0.5 font-semibold">
                      {i.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-500">Reported by: {i.user?.name} ({i.user?.email})</span>
                </div>
                <span className="text-xs text-slate-500">{new Date(i.createdAt).toLocaleDateString()}</span>
              </div>

              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900">
                <strong className="block text-xs uppercase font-bold text-rose-800 mb-1">
                  Category: {i.issueCategory.replace(/_/g, " ")}
                </strong>
                {i.description}
              </div>

              {i.adminNote && (
                <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border">
                  <strong>Admin Resolution:</strong> {i.adminNote}
                </div>
              )}

              {i.status === "pending" && (
                <Button
                  onClick={() => {
                    setResolvingIssue(i);
                    setAdminNote("");
                  }}
                  size="sm"
                  className="rounded-xl text-xs bg-slate-900 text-white"
                >
                  Resolve Issue
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* TAB 4: SUPPORT TICKETS */}
      {activeTab === "tickets" && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id} className="rounded-2xl border-slate-200 bg-white p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{t.subject}</span>
                    <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5 capitalize">
                      {t.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-purple-700 font-medium">Partner: {t.partner?.businessName}</span>
                </div>
                <span className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</span>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                {t.message}
              </p>

              {t.adminReply && (
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-900">
                  <strong className="block text-xs text-purple-700 mb-0.5">Response:</strong>
                  {t.adminReply}
                </div>
              )}

              <Button
                onClick={() => {
                  setReplyingTicket(t);
                  setTicketReplyText(t.adminReply || "");
                }}
                size="sm"
                variant="outline"
                className="rounded-xl text-xs"
              >
                {t.adminReply ? "Update Reply" : "Send Reply"}
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Resolve Issue Modal */}
      {resolvingIssue && (
        <Dialog open={Boolean(resolvingIssue)} onOpenChange={() => setResolvingIssue(null)}>
          <DialogContent className="max-w-md rounded-3xl p-6">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">Resolve Partner Issue</DialogTitle>
              <DialogDescription className="text-xs">
                Add an internal note or communication summary resolving this report.
              </DialogDescription>
            </DialogHeader>

            <div className="py-2 text-xs space-y-2">
              <label className="font-bold text-slate-700">Resolution Note</label>
              <Textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="e.g. Contacted venue manager; voucher honored and refunded."
                rows={3}
                className="rounded-xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button onClick={() => setResolvingIssue(null)} variant="ghost" className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button
                onClick={handleResolveIssue}
                disabled={isResolving}
                className="rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                {isResolving ? "Resolving..." : "Mark as Resolved"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Reply Ticket Modal */}
      {replyingTicket && (
        <Dialog open={Boolean(replyingTicket)} onOpenChange={() => setReplyingTicket(null)}>
          <DialogContent className="max-w-md rounded-3xl p-6">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">Reply to Partner Inquiry</DialogTitle>
              <DialogDescription className="text-xs">
                Partner: {replyingTicket.partner?.businessName}
              </DialogDescription>
            </DialogHeader>

            <div className="py-2 text-xs space-y-2">
              <label className="font-bold text-slate-700">Response Message</label>
              <Textarea
                value={ticketReplyText}
                onChange={(e) => setTicketReplyText(e.target.value)}
                placeholder="Enter response message to partner..."
                rows={4}
                className="rounded-xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button onClick={() => setReplyingTicket(null)} variant="ghost" className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button
                onClick={handleReplyTicket}
                disabled={isReplying}
                className="rounded-xl bg-purple-700 text-white text-xs font-bold"
              >
                {isReplying ? "Sending..." : "Send Response"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
