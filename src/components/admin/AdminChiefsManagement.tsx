"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { formatNairaWhole, formatUsd } from "@/lib/chiefs-constants";

interface AdminSeatRow {
  seatNumber: number;
  seatTitle: string;
  governancePortfolio: string;
  status: string;
  userId: number | null;
  memberName: string | null;
  memberEmail: string | null;
  membershipCode: string | null;
  donationUsd: number;
  donationNgn: number;
  securedAt: string | null;
}

interface AdminInterestRow {
  id: number;
  seatNumber: number;
  seatTitle: string;
  userId: number;
  memberName: string;
  memberEmail: string;
  membershipCode: string;
  userTier: string;
  pledgeStatement: string | null;
  motivationNote: string | null;
  status: "pending" | "approved" | "rejected";
  adminNotes: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export function AdminChiefsManagement() {
  const [seats, setSeats] = useState<AdminSeatRow[]>([]);
  const [interests, setInterests] = useState<AdminInterestRow[]>([]);
  const [config, setConfig] = useState<{ donationUsd: number; donationNgn: number; fxRate: number }>({
    donationUsd: 2000,
    donationNgn: 3200000,
    fxRate: 1600,
  });
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [assignSeatNum, setAssignSeatNum] = useState<number>(5);
  const [assignEmail, setAssignEmail] = useState<string>("");
  const [assigning, setAssigning] = useState(false);

  const getToken = () =>
    typeof window !== "undefined" ? localStorage.getItem("app_session_id") || undefined : undefined;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const res = await fetch("/api/chiefs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: "admin_overview", clientToken: token }),
      });
      const json = await res.json();
      if (json?.success) {
        setSeats(json.seats || []);
        setInterests(json.interests || []);
        if (json.config) setConfig(json.config);
      } else {
        toast.error(json?.error || "Could not load Council of 12 Chiefs data.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to fetch Council of 12 Chiefs overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReview = async (interestId: number, decision: "approved" | "rejected") => {
    setReviewingId(interestId);
    try {
      const token = getToken();
      const res = await fetch("/api/chiefs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "admin_review",
          interestId,
          decision,
          adminNotes: notesById[interestId] || undefined,
          clientToken: token,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error || "Failed to update interest request.");
        return;
      }
      toast.success(json.message);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Action failed.");
    } finally {
      setReviewingId(null);
    }
  };

  const handleAssignSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignEmail.trim()) {
      toast.error("Please enter the member's email address.");
      return;
    }
    setAssigning(true);
    try {
      const token = getToken();
      const res = await fetch("/api/chiefs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "admin_assign",
          seatNumber: assignSeatNum,
          memberEmail: assignEmail.trim(),
          clientToken: token,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error || "Could not assign seat.");
        return;
      }
      toast.success(json.message);
      setAssignEmail("");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Seat assignment failed.");
    } finally {
      setAssigning(false);
    }
  };

  const pendingCount = interests.filter((i) => i.status === "pending").length;
  const approvedCount = interests.filter((i) => i.status === "approved").length;
  const occupiedCount = seats.filter((s) => s.status === "occupied").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            <Crown className="h-3.5 w-3.5 text-amber-700" />
            <span>Sovereign Governance Control</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Council of 12 Chiefs &amp; Interest Approvals
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            The seat endowment ({formatUsd(config.donationUsd)} USD /{" "}
            {formatNairaWhole(config.donationNgn)}) stays hidden from members until you confirm
            their interest request.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadData}
          disabled={loading}
          className="rounded-xl text-xs font-semibold w-fit"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-4">
            <div className="text-xs font-semibold text-amber-900">Pending Interest Requests</div>
            <div className="mt-1 text-2xl font-extrabold text-amber-700">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="p-4">
            <div className="text-xs font-semibold text-emerald-900">Confirmed (Amount Revealed)</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700">{approvedCount}</div>
          </CardContent>
        </Card>
        <Card className="border-purple-200 bg-purple-50/50">
          <CardContent className="p-4">
            <div className="text-xs font-semibold text-purple-900">Occupied Council Seats</div>
            <div className="mt-1 text-2xl font-extrabold text-purple-800">{occupiedCount} / 12</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="text-xs font-semibold text-slate-600">Configured Seat Endowment</div>
            <div className="mt-1 text-xl font-extrabold text-slate-900">
              {formatUsd(config.donationUsd)} USD
            </div>
            <div className="text-xs text-slate-500">
              {formatNairaWhole(config.donationNgn)} (₦{config.fxRate.toLocaleString()}/USD)
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Interest Requests Queue */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base font-bold text-slate-900">
            Member Seat Interest Requests
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Confirming a request immediately reveals the {formatUsd(config.donationUsd)} endowment
            terms and Paystack checkout to that applicant.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-4">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading Council requests…
            </div>
          ) : interests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No Chief seat interest requests submitted yet.
            </div>
          ) : (
            interests.map((req) => (
              <div
                key={req.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  req.status === "pending"
                    ? "border-amber-300 bg-amber-50/40"
                    : req.status === "approved"
                    ? "border-emerald-200 bg-emerald-50/30"
                    : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-[#071b42] text-white font-bold text-xs">
                      Chair {String(req.seatNumber).padStart(2, "0")}
                    </Badge>
                    <span className="font-bold text-sm text-slate-950">{req.memberName}</span>
                    <span className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-900">
                      {req.membershipCode}
                    </span>
                    <Badge variant="outline" className="text-xs capitalize">
                      {req.userTier} tier
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    {req.status === "pending" && (
                      <Badge className="bg-amber-500 text-slate-950 font-bold text-xs">
                        <Clock className="mr-1 h-3 w-3" /> Pending Review
                      </Badge>
                    )}
                    {req.status === "approved" && (
                      <Badge className="bg-emerald-600 text-white font-bold text-xs">
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Confirmed · Amount Revealed
                      </Badge>
                    )}
                    {req.status === "rejected" && (
                      <Badge className="bg-rose-100 text-rose-800 border border-rose-200 text-xs">
                        <XCircle className="mr-1 h-3 w-3" /> Declined
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="text-xs text-slate-500">
                  {req.seatTitle} · {req.memberEmail} · Requested{" "}
                  {new Date(req.createdAt).toLocaleDateString("en-NG", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>

                {req.motivationNote && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                    <span className="font-bold text-slate-900">Motivation: </span>
                    {req.motivationNote}
                  </div>
                )}

                {req.pledgeStatement && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-3 text-xs italic text-slate-700">
                    <span className="font-bold not-italic text-purple-900">Governance Decree: </span>
                    &ldquo;{req.pledgeStatement}&rdquo;
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <Input
                    value={notesById[req.id] ?? req.adminNotes ?? ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Optional admin note..."
                    className="rounded-xl text-xs bg-white flex-1"
                  />
                  {req.status !== "approved" && (
                    <Button
                      size="sm"
                      disabled={reviewingId === req.id}
                      onClick={() => handleReview(req.id, "approved")}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs whitespace-nowrap"
                    >
                      <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                      Confirm &amp; Reveal {formatUsd(config.donationUsd)}
                    </Button>
                  )}
                  {req.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={reviewingId === req.id}
                      onClick={() => handleReview(req.id, "rejected")}
                      className="rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold whitespace-nowrap"
                    >
                      Decline
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Direct Admin Seat Assignment */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base font-bold text-slate-900">
            Direct Chair Assignment
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Directly seat a member by email on any of the 12 Council Chairs.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={handleAssignSeat} className="flex flex-col sm:flex-row gap-3">
            <select
              value={assignSeatNum}
              onChange={(e) => setAssignSeatNum(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 sm:w-64"
            >
              {seats.map((s) => (
                <option key={`opt-seat-${s.seatNumber}`} value={s.seatNumber}>
                  Chair {String(s.seatNumber).padStart(2, "0")} · {s.seatTitle}
                </option>
              ))}
            </select>
            <Input
              type="email"
              value={assignEmail}
              onChange={(e) => setAssignEmail(e.target.value)}
              placeholder="member@email.com"
              className="rounded-xl text-xs flex-1"
            />
            <Button
              type="submit"
              disabled={assigning}
              className="rounded-xl bg-[#071b42] hover:bg-[#0d2a64] text-white font-bold text-xs whitespace-nowrap"
            >
              <Crown className="mr-1.5 h-3.5 w-3.5 text-amber-300" />
              {assigning ? "Assigning…" : "Assign Seat"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 12 Council Chairs Ledger */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base font-bold text-slate-900">
            All 12 Council Chairs Status
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">Chair</th>
                  <th className="py-3 px-4 font-bold">Title</th>
                  <th className="py-3 px-4 font-bold">Membership Code</th>
                  <th className="py-3 px-4 font-bold">Seated Chief</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {seats.map((seat) => (
                  <tr key={`admin-seat-${seat.seatNumber}`}>
                    <td className="py-2.5 px-4 font-bold">
                      Chair {String(seat.seatNumber).padStart(2, "0")}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-800">{seat.seatTitle}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-amber-800">
                      {seat.membershipCode || "—"}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {seat.memberName ? `${seat.memberName} (${seat.memberEmail || ""})` : "Vacant"}
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge
                        className={
                          seat.status === "occupied"
                            ? "bg-emerald-100 text-emerald-800 border-0 text-xs"
                            : seat.status === "pending"
                            ? "bg-amber-100 text-amber-800 border-0 text-xs"
                            : "bg-slate-100 text-slate-600 border-0 text-xs"
                        }
                      >
                        {seat.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
