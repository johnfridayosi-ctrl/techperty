"use client";

import React, { useState, useEffect } from "react";
import {
  LifeBuoy,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserCheck,
  Send,
  Lock,
  ArrowRight,
  MessageSquare,
  ShieldAlert,
  ChevronRight,
  X,
  RefreshCw,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  SupportTicket,
  SupportTicketResponse,
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  TicketCategoryKey,
  TicketStatusKey,
} from "@/lib/admin-constants";
import { toast } from "sonner";

interface AdminSupportCentreProps {
  currentUser?: any;
}

export function AdminSupportCentre({ currentUser }: AdminSupportCentreProps) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Selected Ticket for Modal/Drawer
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadTickets();
  }, [selectedStatus, selectedCategory]);

  const loadTickets = async () => {
    setLoading(true);
    try {
      let url = "/api/admin?action=tickets";
      if (selectedStatus !== "all") url += `&status=${selectedStatus}`;
      if (selectedCategory !== "all") url += `&category=${selectedCategory}`;
      if (searchQuery.trim()) url += `&search=${encodeURIComponent(searchQuery.trim())}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data && data.success && data.tickets) {
        setTickets(data.tickets);
        // Refresh active ticket if open
        if (activeTicket) {
          const updated = data.tickets.find((t: SupportTicket) => t.id === activeTicket.id);
          if (updated) setActiveTicket(updated);
        }
      }
    } catch (err) {
      console.error("Failed to load tickets:", err);
      toast.error("Could not fetch support tickets.");
    } finally {
      setLoading(false);
    }
  };

  const handleTicketAction = async (
    ticketAction: "assign" | "escalate" | "respond" | "resolve" | "close",
    payload: any = {}
  ) => {
    if (!activeTicket) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-ticket",
          ticketId: activeTicket.id,
          ticketAction,
          payload,
        }),
      });

      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        if (ticketAction === "respond") {
          setReplyMessage("");
        }
        loadTickets();
      } else {
        toast.error(data?.error || "Failed to update ticket.");
      }
    } catch (err) {
      toast.error("Network error executing ticket action.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.ticketNumber.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.userName.toLowerCase().includes(q) ||
      t.userEmail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
              <LifeBuoy className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Customer Support & Member Inquiries
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Administrative Support Centre
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Review, assign, escalate, and resolve member tickets across all 12 operational categories.
          </p>
        </div>

        <Button
          onClick={loadTickets}
          variant="outline"
          size="sm"
          className="rounded-xl border-slate-200 text-xs font-semibold"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh Queue
        </Button>
      </div>

      {/* 6 Ticket Status Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        <button
          onClick={() => setSelectedStatus("all")}
          className={`rounded-xl px-3.5 py-2 transition ${
            selectedStatus === "all" ? "bg-[#071b42] text-white shadow-xs" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          All Tickets ({tickets.length})
        </button>

        {TICKET_STATUSES.map((st) => (
          <button
            key={st.key}
            onClick={() => setSelectedStatus(st.key)}
            className={`rounded-xl px-3.5 py-2 transition ${
              selectedStatus === "key" ? "bg-[#071b42] text-white shadow-xs" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Search & Category Filter Ribbon */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ticket #, subject, or member email..."
            className="pl-10 h-10 text-xs sm:text-sm rounded-xl border-slate-200"
          />
        </div>

        {/* 12 Categories Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Category:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="all">All 12 Categories</option>
            {TICKET_CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tickets List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      ) : filteredTickets.length === 0 ? (
        <Card className="border-slate-200 p-12 text-center space-y-3">
          <LifeBuoy className="h-10 w-10 mx-auto text-slate-400" />
          <div className="text-base font-bold text-slate-900">No support tickets found</div>
          <p className="text-xs text-slate-500">
            There are currently no tickets matching the selected filters.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket) => {
            const statusConfig = TICKET_STATUSES.find((s) => s.key === ticket.status) || TICKET_STATUSES[0];
            const isUrgent = ticket.priority === "urgent" || ticket.priority === "high";

            return (
              <Card
                key={ticket.id}
                onClick={() => setActiveTicket(ticket)}
                className={`group cursor-pointer border-slate-200/90 transition hover:border-teal-400 hover:shadow-md shadow-xs ${
                  ticket.status === "open" ? "border-l-4 border-l-blue-500" : ""
                }`}
              >
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {ticket.ticketNumber}
                      </span>
                      <Badge className={`border text-xs uppercase font-bold px-2 py-0.5 ${statusConfig.color}`}>
                        {statusConfig.label}
                      </Badge>
                      <Badge variant="outline" className="text-xs border-slate-200 text-slate-600 capitalize px-2 py-0.5 font-medium">
                        {ticket.category.replace("_", " ")}
                      </Badge>
                      {isUrgent && (
                        <Badge className="bg-rose-500 text-white text-xs font-bold px-2 py-0.5">
                          {ticket.priority.toUpperCase()}
                        </Badge>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-teal-700 transition">
                      {ticket.subject}
                    </h4>

                    <p className="text-xs text-slate-600 line-clamp-1">
                      {ticket.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                      <span>From: <strong className="text-slate-700">{ticket.userName}</strong> ({ticket.userEmail})</span>
                      <span>·</span>
                      <span>Assigned to: <strong className="text-slate-700">{ticket.assignedToAdminName || "Unassigned"}</strong></span>
                      <span>·</span>
                      <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="ghost" size="sm" className="rounded-xl text-xs text-teal-700 font-semibold group-hover:bg-teal-50">
                      Open Ticket <ChevronRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Active Ticket Details Drawer / Modal */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm overflow-y-auto">
          <Card className="w-full max-w-2xl border-slate-200 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/70">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {activeTicket.ticketNumber}
                    </span>
                    <Badge className="bg-teal-100 text-teal-800 border-0 text-xs font-semibold px-2 py-0.5 capitalize">
                      {activeTicket.category.replace("_", " ")}
                    </Badge>
                    <Badge className="bg-slate-200 text-slate-800 border-0 text-xs uppercase font-bold px-2 py-0.5">
                      {activeTicket.status}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg font-bold text-slate-900">{activeTicket.subject}</CardTitle>
                  <CardDescription className="text-xs text-slate-600">
                    Opened by {activeTicket.userName} ({activeTicket.userEmail}) on {new Date(activeTicket.createdAt).toLocaleString()}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setActiveTicket(null)} className="rounded-xl">
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Action Buttons: Assign, Escalate, Resolve, Close */}
              <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-200/60">
                <Button
                  onClick={() => handleTicketAction("assign", { adminName: currentUser?.name || "Admin" })}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs h-8"
                >
                  <UserCheck className="mr-1 h-3.5 w-3.5 text-indigo-600" /> Assign to Me
                </Button>

                <Button
                  onClick={() => handleTicketAction("escalate")}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs h-8 text-rose-700 hover:bg-rose-50"
                >
                  <AlertTriangle className="mr-1 h-3.5 w-3.5 text-rose-600" /> Escalate
                </Button>

                <Button
                  onClick={() => handleTicketAction("resolve")}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs h-8 text-emerald-700 hover:bg-emerald-50"
                >
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-emerald-600" /> Mark Resolved
                </Button>

                <Button
                  onClick={() => handleTicketAction("close")}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs h-8 text-slate-600 hover:bg-slate-100"
                >
                  Close Ticket
                </Button>
              </div>
            </CardHeader>

            {/* Conversation History */}
            <CardContent className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {/* Original User Message */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs">
                  <span className="font-bold text-slate-800">{activeTicket.userName} (Original Inquiry)</span>
                  <span>{new Date(activeTicket.createdAt).toLocaleTimeString()}</span>
                </div>
                <p className="text-slate-800 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {activeTicket.message}
                </p>
              </div>

              {/* Thread Responses */}
              {activeTicket.responses && activeTicket.responses.map((resp) => (
                <div
                  key={resp.id}
                  className={`rounded-2xl p-4 space-y-1.5 ${
                    resp.isInternalNote
                      ? "border border-amber-200 bg-amber-50/70 text-amber-950"
                      : "border border-sky-100 bg-sky-50/60 text-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold flex items-center gap-1.5">
                      {resp.isInternalNote && <Lock className="h-3 w-3 text-amber-700" />}
                      {resp.senderName} ({resp.senderRole})
                    </span>
                    <span className="text-slate-400">{new Date(resp.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                    {resp.message}
                  </p>
                </div>
              ))}
            </CardContent>

            {/* Response Composer */}
            <div className="border-t border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Add Administrative Response:</span>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="rounded"
                  />
                  <span>Internal Staff Note Only</span>
                </label>
              </div>

              <Textarea
                rows={3}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder={isInternalNote ? "Enter confidential internal note..." : "Write official reply to member..."}
                className="rounded-xl border-slate-200 text-xs"
              />

              <Button
                onClick={() => handleTicketAction("respond", { message: replyMessage, isInternalNote })}
                disabled={actionLoading || !replyMessage.trim()}
                className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white font-semibold text-xs h-10"
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                {isInternalNote ? "Save Internal Note" : "Send Response to Member"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
