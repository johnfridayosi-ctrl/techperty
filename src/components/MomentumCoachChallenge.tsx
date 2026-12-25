"use client";

import { useEffect, useRef, useState } from "react";
import { startLogin } from "@/const";
import {
  createInitialChallengeState,
  MomentumChallengeState,
} from "@/lib/momentum-challenge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowRight,
  Award,
  Building2,
  Check,
  Compass,
  Crown,
  Flame,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";

function getClientToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  let token = localStorage.getItem("app_session_id") || undefined;
  if (!token) {
    const match = document.cookie.match(/(?:^|; )app_session_id=([^;]+)/);
    if (match) token = decodeURIComponent(match[1]);
  }
  return token;
}

export function MomentumCoachChallenge({
  demoMode,
  invalidate,
  onNavigate,
}: {
  user?: any;
  demoMode: boolean;
  invalidate?: any;
  onNavigate?: (tab: string) => void;
}) {
  const [state, setState] = useState<MomentumChallengeState>(() =>
    createInitialChallengeState()
  );
  const [loading, setLoading] = useState(!demoMode);
  const [submitting, setSubmitting] = useState(false);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (demoMode) {
      setState(createInitialChallengeState());
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const token = getClientToken();
        const res = await fetch("/api/momentum-challenge", {
          cache: "no-store",
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const json = await res.json().catch(() => null);
        if (!cancelled && res.ok && json?.success && json?.data?.state) {
          setState(json.data.state);
        }
      } catch {
        // Keep default greeting cleanly
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [demoMode]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [state.messages.length]);

  const sendAction = async (payload: {
    actionType: "reply" | "present_day" | "restart";
    message?: string;
  }) => {
    if (demoMode) {
      toast.info("Please sign in to participate and earn Techperty Points.");
      startLogin();
      return;
    }

    try {
      setSubmitting(true);
      const token = getClientToken();
      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `mc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

      const res = await fetch("/api/momentum-challenge", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to send response");
      }

      if (json.data?.state) {
        setState(json.data.state);
      }
      if (payload.actionType === "reply") {
        setInput("");
      }

      const awarded = Number(json.data?.pointsAwarded || 0);
      if (awarded > 0) {
        toast.success(`+${awarded} Techperty Points added to your balance!`);
        try {
          invalidate?.member?.home?.invalidate?.();
          invalidate?.member?.rewardsOverview?.invalidate?.();
          invalidate?.auth?.me?.invalidate?.();
        } catch {}
      }
    } catch (err: any) {
      toast.error(err?.message || "Could not submit your response.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || submitting) return;
    sendAction({ actionType: "reply", message: trimmed });
  };

  const waitingForNextDayReveal =
    !state.awaiting_name &&
    !state.challenge_complete &&
    state.day_presented < state.current_day;

  const activeDayNumber = state.challenge_complete ? 7 : state.current_day;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header & Tracked Variables Strip */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#160731] text-white">
              <Flame className="h-5 w-5 text-purple-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-700">
                  Techperty Momentum Coach
                </span>
                {state.challenge_complete ? (
                  <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[11px] font-semibold">
                    Challenge Complete
                  </Badge>
                ) : (
                  <Badge className="bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-semibold">
                    Day {activeDayNumber} of 7
                  </Badge>
                )}
              </div>
              <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-950">
                7-Day Techperty Momentum Challenge
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                One 5-minute action per day to build practical AI habits, claim perks, and enter the Utility Asset Co-Ownership Draw.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-left">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Challenger
              </div>
              <div className="text-xs font-semibold text-slate-900 flex items-center gap-1 mt-0.5">
                <User className="h-3 w-3 text-purple-600" />
                <span>{state.user_name || "Awaiting name"}</span>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-left">
              <div className="text-[10px] font-medium uppercase tracking-wider text-amber-800">
                Challenge Points
              </div>
              <div className="text-sm font-bold text-slate-950 tabular-nums mt-0.5">
                {state.total_points} / 550 pts
              </div>
            </div>
          </div>
        </div>

        {/* 7-Day Step Progress Bar (progress only — does not reveal future day prompts) */}
        <div className="pt-2 border-t border-slate-100">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
              const isDone = state.completed_days.includes(dayNum);
              const isCurrent =
                !state.challenge_complete &&
                !state.awaiting_name &&
                state.current_day === dayNum;
              return (
                <div
                  key={dayNum}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                    isDone
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : isCurrent
                      ? "border-purple-400 bg-purple-50 text-purple-900"
                      : "border-slate-200/70 bg-slate-50/60 text-slate-400"
                  }`}
                >
                  {isDone ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : !isCurrent ? (
                    <Lock className="h-3 w-3 opacity-60" />
                  ) : null}
                  <span>D{dayNum}</span>
                </div>
              );
            })}
          </div>

          {state.badges.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-slate-500">Unlocked Badges:</span>
              {state.badges.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-xs font-semibold text-purple-800"
                >
                  <ShieldCheck className="h-3 w-3 text-purple-600" />
                  {b}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Coach Thread */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
            <span>Loading your Momentum Coach session...</span>
          </div>
        ) : (
          <>
            <div className="max-h-[460px] overflow-y-auto p-5 sm:p-6 space-y-4 bg-slate-50/40">
              {state.messages.map((msg) => {
                const isCoach = msg.role === "coach";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isCoach ? "justify-start" : "justify-end"}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        isCoach
                          ? "border border-slate-200/80 bg-white text-slate-800"
                          : "bg-[#160731] text-white"
                      }`}
                    >
                      {isCoach && (
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-purple-700">
                          <Sparkles className="h-3 w-3" />
                          <span>Techperty Momentum Coach</span>
                          {msg.day ? <span className="text-slate-400">· Day {msg.day}</span> : null}
                        </div>
                      )}

                      <div>{msg.text}</div>

                      {(msg.pointsAwarded || msg.badgeUnlocked) && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100">
                          {msg.pointsAwarded && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                              <Award className="h-3 w-3 text-amber-600" />
                              +{msg.pointsAwarded} Techperty Points Credited
                            </span>
                          )}
                          {msg.badgeUnlocked && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                              <ShieldCheck className="h-3 w-3 text-purple-600" />
                              {msg.badgeUnlocked}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            {/* Action / Reply Bar */}
            <div className="border-t border-slate-100 bg-white p-4 sm:p-5 space-y-3">
              {demoMode && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
                  <span>
                    Sign in to start the challenge and credit real Techperty Points (+550 pts) &amp; badges to your account.
                  </span>
                  <Button
                    size="sm"
                    onClick={() => startLogin()}
                    className="rounded-full bg-[#160731] hover:bg-purple-900 text-white text-xs shrink-0"
                  >
                    Sign in to begin
                  </Button>
                </div>
              )}

              {/* Contextual shortcuts (Day 5 Partner Perks, Day 7 Ownership/Upgrade) */}
              {!state.awaiting_name && !state.challenge_complete && state.day_presented === 5 && onNavigate && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate("partners")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 transition cursor-pointer"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    Open Partner Perks (GIG Logistics)
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}

              {!state.awaiting_name && !state.challenge_complete && state.day_presented === 7 && onNavigate && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate("machines")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 transition cursor-pointer"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Review Utility Machine Brief
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}

              {state.challenge_complete ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {onNavigate && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => onNavigate("membership")}
                          className="rounded-full bg-[#160731] hover:bg-purple-900 text-white text-xs font-semibold"
                        >
                          <Crown className="mr-1.5 h-3.5 w-3.5 text-amber-300" />
                          Upgrade to Standard or Pro
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onNavigate("partners")}
                          className="rounded-full border-slate-200 text-xs font-semibold"
                        >
                          Claim Partner Perks
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onNavigate("opportunities")}
                          className="rounded-full border-slate-200 text-xs font-semibold"
                        >
                          <Compass className="mr-1.5 h-3.5 w-3.5 text-purple-600" />
                          Opportunity Radar
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ) : waitingForNextDayReveal ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-purple-200 bg-purple-50/50 px-4 py-3">
                  <div className="text-xs text-slate-700">
                    Day {state.current_day - 1} approved! Come back tomorrow or click to reveal Day {state.current_day} when ready.
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={submitting}
                    onClick={() => sendAction({ actionType: "present_day" })}
                    className="rounded-full bg-[#160731] hover:bg-purple-900 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {submitting ? "Loading..." : `Start Day ${state.current_day}`}
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={demoMode || submitting}
                    placeholder={
                      state.awaiting_name
                        ? "Type your name to start Day 1..."
                        : `Write your Day ${activeDayNumber} answer (at least 10 words to verify effort)...`
                    }
                    className="min-h-[54px] max-h-32 resize-none rounded-xl border-slate-200 text-sm flex-1"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit();
                      }
                    }}
                  />
                  <Button
                    type="submit"
                    disabled={demoMode || submitting || !input.trim()}
                    className="h-[54px] rounded-xl bg-[#160731] hover:bg-purple-900 text-white px-5 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <span>Send</span>
                        <Send className="ml-1.5 h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
