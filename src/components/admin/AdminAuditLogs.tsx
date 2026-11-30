"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  Clock,
  User,
  Key,
  DollarSign,
  Award,
  UserX,
  FileText,
  Terminal,
  Calendar,
  Layers,
} from "lucide-react";
import { AdminAuditLog } from "@/lib/admin-constants";

export function AdminAuditLogs() {
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [actionTypeFilter, setActionTypeFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      let url = "/api/admin?action=audit-logs";
      if (categoryFilter !== "all") url += `&category=${encodeURIComponent(categoryFilter)}`;
      if (actionTypeFilter !== "all") url += `&type=${encodeURIComponent(actionTypeFilter)}`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.success) {
        setLogs(json.logs || []);
      } else {
        toast.error(json.error || "Failed to load audit logs.");
      }
    } catch (err: any) {
      toast.error(err.message || "Network error loading audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [categoryFilter, actionTypeFilter]);

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery) return true;
    const term = searchQuery.toLowerCase();
    return (
      log.adminName.toLowerCase().includes(term) ||
      log.adminEmail.toLowerCase().includes(term) ||
      log.targetEntity.toLowerCase().includes(term) ||
      log.details.toLowerCase().includes(term)
    );
  });

  const getActionBadge = (actionType: string) => {
    switch (actionType) {
      case "financial_adjustment":
        return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-semibold px-2 py-0.5">Financial Adj</Badge>;
      case "points_adjustment":
        return <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-semibold px-2 py-0.5">Points Adj</Badge>;
      case "membership_change":
        return <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-semibold px-2 py-0.5">Membership Change</Badge>;
      case "account_suspension":
        return <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-xs font-semibold px-2 py-0.5">Suspension</Badge>;
      case "permission_change":
        return <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-xs font-semibold px-2 py-0.5">RBAC Change</Badge>;
      case "partner_approval":
        return <Badge className="bg-cyan-50 text-cyan-700 border-cyan-200 text-xs font-semibold px-2 py-0.5">Partner Approval</Badge>;
      case "commission_approval":
        return <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-xs font-semibold px-2 py-0.5">Commission</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-xs font-semibold px-2 py-0.5">{actionType}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
              Security & Compliance
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Immutable Administrative Audit Logs
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cryptographically timestamped trail of sensitive administrative operations, financial adjustments, permission alterations, and suspensions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin text-slate-600" : ""}`} />
            Refresh Logs
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by admin name, email, target, or details..."
            className="pl-9 rounded-xl border-slate-200 text-xs bg-white"
          />
        </div>

        <div>
          <select
            value={actionTypeFilter}
            onChange={(e) => setActionTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
          >
            <option value="all">All Sensitive Action Types</option>
            <option value="financial_adjustment">Financial Adjustments & Refunds</option>
            <option value="points_adjustment">Points & Loyalty Adjustments</option>
            <option value="membership_change">Membership Tier Changes</option>
            <option value="permission_change">Role & Permission Changes (RBAC)</option>
            <option value="account_suspension">Account Suspensions / Reactivations</option>
            <option value="partner_approval">Partner Approvals & Audits</option>
            <option value="commission_approval">Commission Approvals</option>
          </select>
        </div>

        <div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
          >
            <option value="all">All Functional Categories</option>
            <option value="Finance & Payments">Finance & Payments</option>
            <option value="Wallet Ledger">Wallet Ledger</option>
            <option value="Member Management">Member Management</option>
            <option value="Customer Support">Customer Support</option>
            <option value="Platform Configuration">Platform Configuration</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-slate-900">
              Audit Trail Ledger ({filteredLogs.length} events)
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              All events record administrator identity, IP address, target entity, and exact change details.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12 text-xs text-slate-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin text-slate-600" /> Fetching audit ledger...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No audit records match the current filter selection.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/70 transition cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {getActionBadge(log.actionType)}
                      <span className="font-semibold text-slate-900 text-xs">{log.targetEntity}</span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-medium text-slate-600">{log.category}</span>
                    </div>

                    <div className="text-xs text-slate-700 line-clamp-2 max-w-3xl">
                      {log.details}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3 text-slate-400" />
                        <strong>{log.adminName}</strong> ({log.adminEmail})
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Terminal className="h-3 w-3 text-slate-400" />
                        IP: {log.ipAddress || "127.0.0.1"}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs text-slate-500 font-mono flex items-center gap-1 justify-end">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : "Date N/A"}
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-blue-600 mt-1">
                      View Audit Details →
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Audit Log Details Dialog */}
      <Dialog open={Boolean(selectedLog)} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Administrative Audit Event Details
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-mono">
              Event ID: {selectedLog?.id}
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-4 py-2 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                <div>
                  <span className="text-slate-500 block">Administrator:</span>
                  <span className="font-semibold text-slate-900">{selectedLog.adminName}</span>
                  <span className="text-slate-500 text-xs block">{selectedLog.adminEmail}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">IP / Network:</span>
                  <span className="font-mono text-slate-800">{selectedLog.ipAddress || "127.0.0.1"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Action Type:</span>
                  <div className="mt-0.5">{getActionBadge(selectedLog.actionType)}</div>
                </div>
                <div>
                  <span className="text-slate-500 block">Timestamp:</span>
                  <span className="font-mono text-slate-800">
                    {selectedLog.createdAt ? new Date(selectedLog.createdAt).toISOString() : "N/A"}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-600 font-semibold block mb-1">Target Entity / Subject:</span>
                <div className="rounded-xl border border-slate-200 bg-white p-2.5 font-medium text-slate-900">
                  {selectedLog.targetEntity}
                </div>
              </div>

              <div>
                <span className="text-slate-600 font-semibold block mb-1">Detailed Change Payload:</span>
                <div className="rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-3 font-mono text-xs whitespace-pre-wrap leading-relaxed">
                  {selectedLog.details}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setSelectedLog(null)}
              className="rounded-xl bg-slate-900 text-white text-xs"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
