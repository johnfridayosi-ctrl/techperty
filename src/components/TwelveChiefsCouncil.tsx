"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Landmark,
  Lock,
  RefreshCw,
  Scale,
  ScrollText,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  formatNairaWhole,
  formatUsd,
  resolveMemberCode,
  type ChiefSeatInterestRecord,
  type ChiefSeatRecord,
} from "@/lib/chiefs-constants";

interface TwelveChiefsCouncilProps {
  user?: any;
  demoMode?: boolean;
  invalidate?: any;
}

interface ChiefsOverviewState {
  seats: ChiefSeatRecord[];
  myInterests: ChiefSeatInterestRecord[];
  summary: {
    totalSeats: number;
    occupiedCount: number;
    vacantCount: number;
    canSeeAmount: boolean;
    donationUsd: number | null;
    donationNgn: number | null;
    fxRate: number | null;
    totalEndowmentUsd: number | null;
  };
  currentUserSeat: ChiefSeatRecord | null;
  currentUserCode: string | null;
}

export function TwelveChiefsCouncil({
  user,
  demoMode = false,
  invalidate,
}: TwelveChiefsCouncilProps) {
  const [data, setData] = useState<ChiefsOverviewState | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  // Modal state
  const [selectedSeat, setSelectedSeat] = useState<ChiefSeatRecord | null>(null);
  const [pledgeStatement, setPledgeStatement] = useState("");
  const [motivationNote, setMotivationNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const getToken = () =>
    typeof window !== "undefined" ? localStorage.getItem("app_session_id") || undefined : undefined;

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const res = await fetch("/api/chiefs", {
        method: "GET",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.success && Array.isArray(json.seats)) {
        setData({
          seats: json.seats,
          myInterests: json.myInterests || [],
          summary: json.summary,
          currentUserSeat: json.currentUserSeat || null,
          currentUserCode: json.currentUserCode || null,
        });
      }
    } catch (err) {
      console.error("[TwelveChiefs] Load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Verify Paystack return if URL contains a rox_chief_ reference
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("reference") || params.get("trxref") || params.get("ref");
    if (!ref || !ref.startsWith("rox_chief_")) return;

    let cancelled = false;
    (async () => {
      setVerifying(true);
      try {
        const token = getToken();
        const res = await fetch("/api/chiefs", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            action: "verify",
            reference: ref,
            clientToken: token,
          }),
        });
        const json = await res.json();
        if (!cancelled) {
          if (json?.success) {
            toast.success(
              `Royal Investiture Confirmed! Chair ${json.seatNumber} (${json.membershipCode}) is now seated on the Council of 12 Chiefs.`
            );
            await fetchOverview();
            invalidate?.member?.home?.invalidate?.();
          } else {
            toast.error(json?.error || "Could not verify Council seat settlement.");
          }
          params.delete("reference");
          params.delete("trxref");
          params.delete("ref");
          params.delete("chiefs_status");
          params.delete("seat");
          const nextQuery = params.toString();
          const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
          window.history.replaceState({}, "", nextUrl);
        }
      } catch (err: any) {
        if (!cancelled) {
          toast.error(err?.message || "Verification check encountered an error.");
        }
      } finally {
        if (!cancelled) setVerifying(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fetchOverview, invalidate]);

  const handleOpenSeat = (seat: ChiefSeatRecord) => {
    const existingInterest = (data?.myInterests || []).find((i) => i.seatNumber === seat.seatNumber);
    setPledgeStatement(existingInterest?.pledgeStatement || "");
    setMotivationNote(existingInterest?.motivationNote || "");
    setSelectedSeat(seat);
  };

  const handleSubmitInterest = async () => {
    if (!selectedSeat || selectedSeat.status === "occupied") return;
    if (demoMode) {
      toast.info("Please sign in to submit an interest request for a Council seat.");
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      return;
    }

    setSubmitting(true);
    try {
      const token = getToken();
      const res = await fetch("/api/chiefs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "express_interest",
          seatNumber: selectedSeat.seatNumber,
          pledgeStatement: pledgeStatement.trim() || undefined,
          motivationNote: motivationNote.trim() || undefined,
          clientToken: token,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        if (json?.needLogin) {
          window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
        }
        toast.error(json?.error || "Unable to submit interest request.");
        return;
      }

      toast.success(
        json.message ||
          `Interest request submitted for Chair ${selectedSeat.seatNumber}. Endowment terms will be revealed once confirmed by Administration.`
      );
      setSelectedSeat(null);
      await fetchOverview();
    } catch (err: any) {
      toast.error(err?.message || "Unexpected error while submitting interest request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSecureSeat = async () => {
    if (!selectedSeat || selectedSeat.status === "occupied") return;
    if (demoMode) {
      toast.info("Please sign in to complete your Council seat endowment.");
      window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
      return;
    }

    setSubmitting(true);
    try {
      const token = getToken();
      const callbackUrl = `${window.location.origin}/workspace?tab=chiefs`;
      const res = await fetch("/api/chiefs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "initialize",
          seatNumber: selectedSeat.seatNumber,
          pledgeStatement: pledgeStatement.trim() || undefined,
          callbackUrl,
          clientToken: token,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        if (json?.needLogin) {
          window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
        }
        toast.error(json?.error || "Unable to initiate seat settlement.");
        return;
      }

      if (json.authorization_url) {
        toast.loading("Redirecting to Paystack to complete seat endowment…");
        window.location.assign(json.authorization_url);
      } else {
        toast.error("Paystack checkout URL was not returned.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Unexpected error while initiating settlement.");
    } finally {
      setSubmitting(false);
    }
  };

  const seats = data?.seats || [];
  const myInterests = data?.myInterests || [];
  const summary = data?.summary || {
    totalSeats: 12,
    occupiedCount: 0,
    vacantCount: 12,
    canSeeAmount: false,
    donationUsd: null,
    donationNgn: null,
    fxRate: null,
    totalEndowmentUsd: null,
  };
  const currentUserSeat = data?.currentUserSeat || null;
  const memberCodePreview =
    data?.currentUserCode || resolveMemberCode({ id: user?.id, referralCode: user?.referralCode });

  const selectedSeatInterest = selectedSeat
    ? myInterests.find((i) => i.seatNumber === selectedSeat.seatNumber) || null
    : null;
  const approvedInterests = myInterests.filter((i) => i.status === "approved");

  return (
    <div className="space-y-8">
      {/* Imperial Royal Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#0e0620] via-[#1c0c3d] to-[#080414] p-6 sm:p-9 text-white shadow-2xl">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-24 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-200">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              <span>Ecosystem Sovereign Governance</span>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              <span>12 Regal Chairs</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Council of the 12 Chiefs
            </h1>

            <p className="text-sm leading-relaxed text-purple-100/90">
              The 12 Chiefs sit at the royal council table as esteemed{" "}
              <strong className="text-amber-200">co-decision makers</strong> in the Rox Tech &amp;
              Techperty ecosystem. Honored and respected across the community, each Chair is marked by
              its holder&apos;s permanent Membership Code and secured through an exclusive
              stewardship endowment disclosed upon Administration confirmation.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0 w-full lg:w-auto lg:min-w-[340px]">
            <div className="rounded-2xl border border-amber-300/30 bg-white/5 p-3.5 backdrop-blur-xs">
              <div className="text-xs font-medium text-amber-200/80">Council Attendance</div>
              <div className="mt-1 text-xl font-extrabold text-white">
                {summary.occupiedCount} / 12 Seated
              </div>
              <div className="mt-0.5 text-xs text-purple-200/80">
                {summary.vacantCount} Regal {summary.vacantCount === 1 ? "Chair" : "Chairs"} Open
              </div>
            </div>

            <div className="rounded-2xl border border-amber-300/30 bg-white/5 p-3.5 backdrop-blur-xs">
              <div className="text-xs font-medium text-amber-200/80">
                {summary.canSeeAmount ? "Confirmed Endowment" : "Seat Qualification"}
              </div>
              {summary.canSeeAmount && summary.donationUsd !== null ? (
                <>
                  <div className="mt-1 text-xl font-extrabold text-amber-300">
                    {formatUsd(summary.donationUsd)} USD
                  </div>
                  <div className="mt-0.5 text-xs text-purple-200/80">
                    ≈ {formatNairaWhole(summary.donationNgn || 0)} via Paystack
                  </div>
                </>
              ) : (
                <>
                  <div className="mt-1 text-base sm:text-lg font-extrabold text-amber-300 flex items-center gap-1.5">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>By Approval</span>
                  </div>
                  <div className="mt-0.5 text-xs text-purple-200/80">
                    Terms revealed after Admin confirmation
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Personalized Recognition Ribbon if Member is already seated */}
        {currentUserSeat && (
          <div className="relative z-10 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-300/50 bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-purple-500/20 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-md">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  Honored Ecosystem Co-Decision Maker
                </div>
                <div className="text-sm font-bold text-white">
                  You hold {currentUserSeat.seatTitle} · Code{" "}
                  <span className="font-mono text-amber-300">{currentUserSeat.membershipCode}</span>
                </div>
              </div>
            </div>
            <Badge className="w-fit border border-amber-300/60 bg-amber-400 text-slate-950 font-bold text-xs">
              Seated on Chair #{currentUserSeat.seatNumber}
            </Badge>
          </div>
        )}

        {/* Approved Seat Banner revealing endowment terms to confirmed applicants */}
        {!currentUserSeat && approvedInterests.length > 0 && summary.donationUsd !== null && (
          <div className="relative z-10 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 shadow-md">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                  Administration Confirmed Your Interest Request
                </div>
                <div className="text-sm font-bold text-white">
                  Chair {String(approvedInterests[0].seatNumber).padStart(2, "0")} approved · Required
                  Endowment: <span className="text-amber-300">{formatUsd(summary.donationUsd)} USD</span>{" "}
                  ({formatNairaWhole(summary.donationNgn || 0)})
                </div>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => {
                const targetSeat = seats.find(
                  (s) => s.seatNumber === approvedInterests[0].seatNumber
                );
                if (targetSeat) handleOpenSeat(targetSeat);
              }}
              className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shrink-0"
            >
              Complete Seat Endowment
            </Button>
          </div>
        )}
      </div>

      {/* Verification indicator */}
      {verifying && (
        <Card className="border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-3 text-sm font-semibold text-amber-950">
            <RefreshCw className="h-4 w-4 animate-spin text-amber-700" />
            Verifying your Council Seat settlement with Paystack…
          </div>
        </Card>
      )}

      {/* THE REGAL 12-SEAT ROUND COUNCIL TABLE */}
      <Card className="overflow-hidden border-2 border-amber-400/40 bg-gradient-to-b from-[#130829] via-[#0c051c] to-[#070311] text-white shadow-2xl">
        <CardHeader className="border-b border-amber-400/20 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-amber-200">
              <Landmark className="h-5 w-5 text-amber-400 shrink-0" />
              <span>The Regal Council Table &amp; 12 Sovereign Seats</span>
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-purple-200/80 mt-1">
              Click any open throne to submit an interest request (endowment details are revealed once
              Administration confirms your request), or click a seated Chief&apos;s chair to view
              their dossier.
            </CardDescription>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchOverview}
            disabled={loading}
            className="w-fit rounded-xl border-amber-400/40 bg-white/5 text-amber-200 hover:bg-white/10 hover:text-white text-xs font-semibold"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Table
          </Button>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 lg:p-8">
          {/* DESKTOP / LARGE TABLET INTERACTIVE 12-SEAT POLAR TABLE */}
          <div className="hidden lg:block">
            <div className="relative mx-auto w-full max-w-[1140px] h-[760px] rounded-[36px] border border-amber-400/20 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.12)_0%,rgba(88,28,135,0.18)_45%,rgba(7,3,17,0.95)_85%)] shadow-inner">
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] h-[76%] rounded-full border border-dashed border-amber-300/20" />

              {/* Spoke Lines from Center to All 12 Seats */}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 1000 700"
                preserveAspectRatio="none"
              >
                {seats.map((seat) => {
                  const angle = ((seat.seatNumber - 1) / 12) * Math.PI * 2 - Math.PI / 2;
                  const x2 = 500 + 390 * Math.cos(angle);
                  const y2 = 350 + 270 * Math.sin(angle);
                  return (
                    <line
                      key={`spoke-${seat.seatNumber}`}
                      x1="500"
                      y1="350"
                      x2={x2}
                      y2={y2}
                      stroke={
                        seat.status === "occupied"
                          ? "rgba(251, 191, 36, 0.45)"
                          : "rgba(192, 132, 252, 0.22)"
                      }
                      strokeWidth={seat.status === "occupied" ? "2" : "1.2"}
                      strokeDasharray={seat.status === "occupied" ? undefined : "5 5"}
                    />
                  );
                })}
              </svg>

              {/* CENTRAL REGAL TABLE */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex h-[228px] w-[336px] flex-col items-center justify-center rounded-[999px] border-4 border-amber-400/80 bg-gradient-to-br from-[#2b0f1b] via-[#1c0932] to-[#0f051d] p-6 text-center shadow-[0_0_70px_rgba(245,158,11,0.28)] ring-4 ring-amber-300/15">
                <div className="pointer-events-none absolute inset-2.5 rounded-[999px] border border-amber-300/40" />

                <div className="relative z-10 flex flex-col items-center space-y-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-md border border-amber-200">
                    <img
                      src="/techperty-logo.png"
                      alt="Techperty Seal"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">
                    Council of Chiefs
                  </div>
                  <div className="text-sm font-bold text-white leading-tight">
                    Co-Decision Table
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
                    <Crown className="h-3.5 w-3.5 text-amber-300" />
                    <span>{summary.occupiedCount} / 12 Chiefs Seated</span>
                  </div>
                </div>
              </div>

              {/* 12 REGAL SEATS ARRANGED AROUND THE TABLE */}
              {seats.map((seat) => {
                const angle = ((seat.seatNumber - 1) / 12) * Math.PI * 2 - Math.PI / 2;
                const leftPct = 50 + 40 * Math.cos(angle);
                const topPct = 50 + 39 * Math.sin(angle);
                const isOccupied = seat.status === "occupied";
                const isPending = seat.status === "pending";
                const isApprovedForMe = seat.myInterestStatus === "approved";
                const isInterestPendingForMe = seat.myInterestStatus === "pending";

                return (
                  <button
                    key={seat.seatNumber}
                    type="button"
                    onClick={() => handleOpenSeat(seat)}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 z-20 w-[174px] rounded-2xl border p-2.5 text-left transition-all duration-200 hover:scale-105 hover:z-30 cursor-pointer ${
                      seat.isCurrentUser
                        ? "border-2 border-amber-300 bg-gradient-to-b from-amber-500/30 via-[#2a124d] to-[#120726] shadow-[0_0_28px_rgba(251,191,36,0.45)]"
                        : isOccupied
                        ? "border-amber-400/80 bg-gradient-to-b from-[#2b1350] via-[#1b0b36] to-[#0e051f] shadow-[0_8px_24px_rgba(245,158,11,0.2)]"
                        : isApprovedForMe
                        ? "border-2 border-emerald-400 bg-gradient-to-b from-emerald-950/80 via-[#160b33] to-[#0d051f] shadow-[0_0_22px_rgba(16,185,129,0.3)]"
                        : "border-dashed border-amber-300/40 bg-[#14082b]/90 hover:border-amber-300 hover:bg-[#1e0c3f]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 px-2 py-0.5 text-xs font-bold text-amber-200">
                        <Crown
                          className={`h-3 w-3 shrink-0 ${
                            isOccupied ? "text-amber-300" : "text-purple-300"
                          }`}
                        />
                        Seat {String(seat.seatNumber).padStart(2, "0")}
                      </span>

                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          isOccupied
                            ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                            : isApprovedForMe
                            ? "bg-emerald-400 text-slate-950 font-bold"
                            : isInterestPendingForMe || isPending
                            ? "bg-amber-500/20 text-amber-200"
                            : "bg-white/10 text-purple-200"
                        }`}
                      >
                        {isOccupied
                          ? "Seated"
                          : isApprovedForMe
                          ? "Approved"
                          : isInterestPendingForMe
                          ? "In Review"
                          : isPending
                          ? "Held"
                          : "Open"}
                      </span>
                    </div>

                    {isOccupied ? (
                      <div className="mt-2 space-y-1">
                        <div className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-2 py-1 text-center font-mono text-xs font-extrabold tracking-wider text-amber-200 truncate">
                          {seat.membershipCode}
                        </div>
                        <div className="text-xs font-semibold text-white truncate text-center">
                          {seat.memberName}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1 text-center">
                        <div className="rounded-lg border border-dashed border-purple-300/30 bg-white/5 px-2 py-1 font-mono text-xs font-semibold text-purple-200/80">
                          {isApprovedForMe && seat.donationUsd
                            ? `${formatUsd(seat.donationUsd)} Approved`
                            : "Awaiting Code"}
                        </div>
                        <div className="text-xs font-bold text-amber-300 group-hover:text-amber-200">
                          {isApprovedForMe
                            ? "Complete Endowment"
                            : isInterestPendingForMe
                            ? "Awaiting Admin"
                            : isPending
                            ? "Checkout Active"
                            : "Request Seat"}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MOBILE / TABLET SYMMETRICAL 12-SEAT ROYAL VIEW */}
          <div className="lg:hidden space-y-5">
            <div className="rounded-3xl border-2 border-amber-400/60 bg-gradient-to-br from-[#2b0f1b] via-[#1c0932] to-[#0f051d] p-5 text-center shadow-xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-md border border-amber-200">
                <img
                  src="/techperty-logo.png"
                  alt="Techperty Seal"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="mt-2.5 text-xs font-extrabold uppercase tracking-widest text-amber-300">
                The Regal Council Table
              </div>
              <div className="text-base font-bold text-white mt-0.5">
                {summary.occupiedCount} of 12 Sovereign Seats Occupied
              </div>
              <p className="text-xs text-purple-200/80 mt-1">
                Tap any chair below to inspect a Chief&apos;s membership code or request an open
                throne.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {seats.map((seat) => {
                const isOccupied = seat.status === "occupied";
                const isPending = seat.status === "pending";
                const isApprovedForMe = seat.myInterestStatus === "approved";
                const isInterestPendingForMe = seat.myInterestStatus === "pending";
                return (
                  <button
                    key={seat.seatNumber}
                    type="button"
                    onClick={() => handleOpenSeat(seat)}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                      seat.isCurrentUser
                        ? "border-2 border-amber-300 bg-gradient-to-br from-amber-500/25 via-[#251047] to-[#120726]"
                        : isOccupied
                        ? "border-amber-400/70 bg-gradient-to-br from-[#251047] to-[#120726]"
                        : isApprovedForMe
                        ? "border-2 border-emerald-400 bg-gradient-to-br from-emerald-950/70 to-[#120726]"
                        : "border-dashed border-amber-300/40 bg-[#14082b]/90 hover:border-amber-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
                        <Crown className="h-4 w-4 text-amber-300 shrink-0" />
                        Chair {String(seat.seatNumber).padStart(2, "0")}
                      </span>
                      <Badge
                        className={
                          isOccupied
                            ? "border-0 bg-emerald-500/20 text-emerald-200 text-xs"
                            : isApprovedForMe
                            ? "border-0 bg-emerald-400 text-slate-950 font-bold text-xs"
                            : isInterestPendingForMe || isPending
                            ? "border-0 bg-amber-500/20 text-amber-200 text-xs"
                            : "border-0 bg-white/10 text-purple-200 text-xs"
                        }
                      >
                        {isOccupied
                          ? "Seated"
                          : isApprovedForMe
                          ? "Approved"
                          : isInterestPendingForMe
                          ? "In Review"
                          : isPending
                          ? "Held"
                          : "Open Seat"}
                      </Badge>
                    </div>

                    <div className="mt-1.5 text-xs font-semibold text-purple-100 truncate">
                      {seat.seatTitle}
                    </div>

                    {isOccupied ? (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-2">
                        <span className="text-xs font-bold text-white truncate">
                          {seat.memberName}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-amber-200 shrink-0">
                          {seat.membershipCode}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-dashed border-purple-300/30 bg-white/5 px-3 py-2">
                        <span className="text-xs text-purple-200/80">
                          {isApprovedForMe && seat.donationUsd
                            ? `${formatUsd(seat.donationUsd)} Approved`
                            : "Code slot open"}
                        </span>
                        <span className="text-xs font-bold text-amber-300 shrink-0">
                          {isApprovedForMe
                            ? "Proceed to Pay"
                            : isInterestPendingForMe
                            ? "Under Review"
                            : "Request Seat"}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* PROTOCOL OF RESPECT & CO-DECISION GOVERNANCE PILLARS */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-white shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Scale className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-950">Ecosystem Co-Decision Authority</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              The 12 Chiefs convene with executive stewards to weigh in on flagship initiatives,
              ecosystem expansions, machinery deployments, and governance priorities.
            </p>
          </CardContent>
        </Card>

        <Card className="border-purple-200/80 bg-gradient-to-br from-purple-50/70 via-white to-white shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-800">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-950">Community Respect &amp; Honor</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Every seated Chief is accorded distinguished respect throughout the community, with their
              official Membership Code enshrined around the Council Table and on their Passport.
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-amber-300">
              <Award className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-950">Admin-Confirmed Seat Endowment</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              {summary.canSeeAmount && summary.donationUsd !== null
                ? `Your request has been confirmed. Securing an approved throne requires a ${formatUsd(summary.donationUsd)} USD (${formatNairaWhole(summary.donationNgn || 0)}) Paystack endowment.`
                : "Securing an open throne begins by submitting a Seat Interest Request. Endowment terms and settlement checkout are privately revealed only after Administration confirms your request."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* OFFICIAL COUNCIL SEAT DIRECTORY (ALL 12 SEATS & MEMBERSHIP CODES) */}
      <Card className="border-slate-200/90 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-950">
            <ScrollText className="h-4 w-4 text-purple-700" />
            Official Roster &amp; Membership Codes of the 12 Chiefs
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Complete ledger of all 12 Royal Council chairs, portfolios, seated membership codes, and
            availability.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">Seat</th>
                  <th className="py-3 px-4 font-bold">Regal Title &amp; Mandate</th>
                  <th className="py-3 px-4 font-bold">Membership Code</th>
                  <th className="py-3 px-4 font-bold">Seated Chief</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {seats.map((seat) => {
                  const isOccupied = seat.status === "occupied";
                  const isPending = seat.status === "pending";
                  const isApprovedForMe = seat.myInterestStatus === "approved";
                  const isInterestPendingForMe = seat.myInterestStatus === "pending";
                  return (
                    <tr
                      key={`roster-${seat.seatNumber}`}
                      className={seat.isCurrentUser ? "bg-amber-50/70" : "hover:bg-slate-50/70"}
                    >
                      <td className="py-3 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Crown
                            className={`h-3.5 w-3.5 ${
                              isOccupied ? "text-amber-500" : "text-slate-400"
                            }`}
                          />
                          Chair {String(seat.seatNumber).padStart(2, "0")}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{seat.seatTitle}</div>
                        <div className="text-xs text-slate-500">{seat.governancePortfolio}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isOccupied ? (
                          <span className="inline-flex items-center rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-900">
                            {seat.membershipCode}
                          </span>
                        ) : (
                          <span className="text-xs italic text-slate-400">Available</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {isOccupied ? (
                          <div className="flex items-center gap-1.5">
                            <span>{seat.memberName}</span>
                            {seat.isCurrentUser && (
                              <Badge className="bg-amber-500 text-slate-950 font-bold text-xs">
                                You
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isOccupied ? (
                          <Badge className="border-0 bg-emerald-100 text-emerald-800 font-semibold text-xs">
                            Occupied · Honored
                          </Badge>
                        ) : isApprovedForMe ? (
                          <Badge className="border-0 bg-emerald-600 text-white font-semibold text-xs">
                            Approved for Checkout
                          </Badge>
                        ) : isInterestPendingForMe ? (
                          <Badge className="border-0 bg-amber-100 text-amber-800 font-semibold text-xs">
                            Interest Under Review
                          </Badge>
                        ) : isPending ? (
                          <Badge className="border-0 bg-amber-100 text-amber-800 font-semibold text-xs">
                            Checkout Held
                          </Badge>
                        ) : (
                          <Badge className="border border-slate-200 bg-white text-slate-600 text-xs">
                            Vacant
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant={isOccupied ? "outline" : isApprovedForMe ? "default" : "outline"}
                          onClick={() => handleOpenSeat(seat)}
                          className={
                            isOccupied
                              ? "rounded-xl border-slate-200 text-xs"
                              : isApprovedForMe
                              ? "rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                              : "rounded-xl border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-xs"
                          }
                        >
                          {isOccupied
                            ? "View Dossier"
                            : isApprovedForMe && seat.donationUsd
                            ? `Endow ${formatUsd(seat.donationUsd)}`
                            : isInterestPendingForMe
                            ? "Review Status"
                            : "Request Seat"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* SEAT INVESTITURE / INTEREST / DOSSIER MODAL */}
      {selectedSeat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm overflow-y-auto">
          <Card className="w-full max-w-lg border-2 border-amber-400/60 bg-white shadow-2xl overflow-hidden my-auto">
            <div className="bg-gradient-to-r from-[#160731] via-[#2b1055] to-[#120626] p-5 text-white border-b border-amber-400/30">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-md">
                    <Crown className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Council Chair {String(selectedSeat.seatNumber).padStart(2, "0")} of 12
                    </div>
                    <h3 className="text-lg font-extrabold text-white">{selectedSeat.seatTitle}</h3>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedSeat(null)}
                  className="rounded-xl text-purple-200 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {selectedSeat.status === "occupied" ? (
              <CardContent className="p-6 space-y-5">
                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 text-center space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Chief Membership Code
                  </div>
                  <div className="font-mono text-2xl font-extrabold tracking-widest text-slate-950">
                    {selectedSeat.membershipCode}
                  </div>
                  <div className="text-sm font-bold text-purple-900">
                    Chief {selectedSeat.memberName}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-slate-500 font-medium">Governance Portfolio</div>
                    <div className="mt-1 font-bold text-slate-900">
                      {selectedSeat.governancePortfolio}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-slate-500 font-medium">Seat Secured</div>
                    <div className="mt-1 font-bold text-slate-900">
                      {selectedSeat.securedAt
                        ? new Date(selectedSeat.securedAt).toLocaleDateString("en-NG", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })
                        : "Confirmed"}
                    </div>
                  </div>
                </div>

                {selectedSeat.pledgeStatement && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-4 space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-purple-800">
                      Stewardship Decree
                    </div>
                    <p className="text-sm italic text-slate-700 leading-relaxed">
                      &ldquo;{selectedSeat.pledgeStatement}&rdquo;
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    {selectedSeat.amountRevealed && selectedSeat.donationUsd
                      ? `Endowed with ${formatUsd(selectedSeat.donationUsd)} USD · Honored Co-Decision Maker`
                      : "Verified Stewardship Seat · Honored Ecosystem Co-Decision Maker"}
                  </span>
                </div>
              </CardContent>
            ) : selectedSeat.myInterestStatus === "approved" &&
              selectedSeat.amountRevealed &&
              selectedSeat.donationUsd ? (
              /* APPROVED BY ADMIN: NOW REVEAL AMOUNT & PAYSTACK CHECKOUT */
              <CardContent className="p-6 space-y-4">
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-950">
                    <div className="font-bold">Interest Confirmed by Administration</div>
                    <div className="mt-0.5">
                      Your request for Chair {selectedSeat.seatNumber} has been approved. Complete the
                      endowment below to take your seat permanently.
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-950">
                    <span>Confirmed Seat Endowment</span>
                    <span className="text-base font-extrabold text-amber-800">
                      {formatUsd(selectedSeat.donationUsd)} USD
                    </span>
                  </div>
                  <div className="text-xs text-amber-900/90">
                    Settled via secure Paystack checkout at{" "}
                    <strong>
                      {formatNairaWhole(selectedSeat.donationNgn || summary.donationNgn || 0)} NGN
                    </strong>
                    {summary.fxRate ? ` (rate: ₦${summary.fxRate.toLocaleString()}/USD)` : ""}.
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-700">
                      Membership Code to be Engraved
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Displayed permanently on Seat #{selectedSeat.seatNumber}
                    </div>
                  </div>
                  <span className="rounded-lg border border-purple-200 bg-white px-3 py-1.5 font-mono text-sm font-extrabold text-purple-900">
                    {memberCodePreview}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Chief Governance Decree / Ecosystem Vision (Optional)
                  </label>
                  <Textarea
                    value={pledgeStatement}
                    onChange={(e) => setPledgeStatement(e.target.value)}
                    placeholder="Share a brief stewardship vision as an Ecosystem Co-Decision Maker..."
                    rows={2}
                    maxLength={400}
                    className="rounded-xl border-slate-200 text-xs"
                  />
                </div>

                {currentUserSeat ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                    You already occupy Chair {currentUserSeat.seatNumber} (
                    {currentUserSeat.membershipCode}). Each Chief holds one Council chair.
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedSeat(null)}
                      className="rounded-xl text-xs font-semibold sm:w-auto"
                    >
                      Cancel
                    </Button>
                    <Button
                      disabled={submitting || selectedSeat.pendingHoldActive}
                      onClick={handleSecureSeat}
                      className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20"
                    >
                      <Crown className="mr-1.5 h-4 w-4" />
                      {submitting
                        ? "Connecting to Paystack…"
                        : selectedSeat.pendingHoldActive
                        ? "Seat Reservation Currently Held"
                        : `Donate ${formatUsd(selectedSeat.donationUsd)} & Secure Chair ${selectedSeat.seatNumber}`}
                    </Button>
                  </div>
                )}
              </CardContent>
            ) : selectedSeat.myInterestStatus === "pending" ? (
              /* PENDING ADMIN REVIEW: AMOUNT HIDDEN */
              <CardContent className="p-6 space-y-4">
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                  <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 space-y-1">
                    <div className="font-bold">Interest Request Pending Admin Confirmation</div>
                    <p>
                      Your application for Chair {selectedSeat.seatNumber} is currently under review
                      by Ecosystem Administration. The confidential seat endowment amount and Paystack
                      settlement link will be revealed here immediately once confirmed.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-700">Applicant Membership Code</div>
                    <div className="text-slate-500 mt-0.5">
                      Submitted on{" "}
                      {selectedSeatInterest?.createdAt
                        ? new Date(selectedSeatInterest.createdAt).toLocaleDateString("en-NG", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Recently"}
                    </div>
                  </div>
                  <span className="rounded-lg border border-purple-200 bg-white px-3 py-1.5 font-mono text-sm font-extrabold text-purple-900">
                    {memberCodePreview}
                  </span>
                </div>

                <Button
                  variant="outline"
                  onClick={() => setSelectedSeat(null)}
                  className="w-full rounded-xl text-xs font-semibold"
                >
                  Close
                </Button>
              </CardContent>
            ) : (
              /* INITIAL / REJECTED INTEREST REQUEST FORM: AMOUNT HIDDEN */
              <CardContent className="p-6 space-y-4">
                {selectedSeat.myInterestStatus === "rejected" && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 space-y-1">
                    <div className="font-bold">Previous Request Was Declined</div>
                    {selectedSeatInterest?.adminNotes && (
                      <div>Admin Note: {selectedSeatInterest.adminNotes}</div>
                    )}
                    <div>You may update your statement and submit a new interest request below.</div>
                  </div>
                )}

                <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-4 flex items-start gap-3">
                  <Lock className="h-4 w-4 text-purple-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-purple-950 space-y-1">
                    <div className="font-bold">Confidential Stewardship Endowment</div>
                    <p className="text-purple-900/90">
                      To preserve the dignity and exclusivity of the Council, seat endowment terms
                      are only disclosed privately after Ecosystem Administration reviews and confirms
                      your interest request.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-700">
                      Membership Code for Seat Reservation
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Will be linked to Chair #{selectedSeat.seatNumber} upon approval &amp; investiture
                    </div>
                  </div>
                  <span className="rounded-lg border border-purple-200 bg-white px-3 py-1.5 font-mono text-sm font-extrabold text-purple-900">
                    {memberCodePreview}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Why do you wish to join the Council of 12 Chiefs? *
                  </label>
                  <Textarea
                    value={motivationNote}
                    onChange={(e) => setMotivationNote(e.target.value)}
                    placeholder="Briefly share your background, leadership contributions, or ecosystem commitment..."
                    rows={3}
                    maxLength={600}
                    className="rounded-xl border-slate-200 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Chief Governance Decree / Vision Statement (Optional)
                  </label>
                  <Textarea
                    value={pledgeStatement}
                    onChange={(e) => setPledgeStatement(e.target.value)}
                    placeholder="Your formal stewardship motto or focus for this Council chair..."
                    rows={2}
                    maxLength={400}
                    className="rounded-xl border-slate-200 text-xs"
                  />
                </div>

                {currentUserSeat ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                    You already occupy Chair {currentUserSeat.seatNumber} (
                    {currentUserSeat.membershipCode}). Each Chief holds one Council chair.
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedSeat(null)}
                      className="rounded-xl text-xs font-semibold sm:w-auto"
                    >
                      Cancel
                    </Button>
                    <Button
                      disabled={submitting || !motivationNote.trim()}
                      onClick={handleSubmitInterest}
                      className="flex-1 rounded-xl bg-[#071b42] hover:bg-[#0c2961] text-white font-bold text-xs shadow-md"
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      {submitting
                        ? "Submitting Request…"
                        : `Submit Interest Request for Chair ${selectedSeat.seatNumber}`}
                    </Button>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
