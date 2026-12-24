"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import * as contentActions from "@/actions/content";
import * as memberActions from "@/actions/member";
import * as adminActions from "@/actions/admin";
import * as authActions from "@/actions/auth";
import * as rewardActions from "@/actions/rewards";
import * as adminRewardActions from "@/actions/admin-rewards";
import * as announcementActions from "@/actions/announcements";
import * as charityActions from "@/actions/charity";
import * as advertActions from "@/actions/adverts";
import * as eventActions from "@/actions/events";
import * as cardOrderActions from "@/actions/card-orders";
import * as financialActions from "@/actions/financial-centre";
import * as marketplaceActions from "@/actions/rewards-marketplace";

type QueryOptions<T> = {
  enabled?: boolean;
  initialData?: T;
  retry?: boolean;
  refetchOnWindowFocus?: boolean;
};

type MutationOptions<TData, TVariables> = {
  onSuccess?: (data: TData, variables: TVariables) => unknown;
  onError?: (error: Error, variables: TVariables) => unknown;
};

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

function subscribe(key: string, listener: Listener) {
  if (!listeners.has(key)) {
    listeners.set(key, new Set());
  }
  listeners.get(key)!.add(listener);
  return () => {
    listeners.get(key)?.delete(listener);
  };
}

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
  const prefix = key.split(".")[0];
  if (prefix && prefix !== key) {
    listeners.get(prefix)?.forEach((fn) => fn());
  }
}

function createQueryHook<TInput, TOutput>(
  key: string,
  fetcher: (input: TInput) => Promise<TOutput>
) {
  return function useQuery(input?: TInput, options?: QueryOptions<TOutput>) {
    const { enabled = true, initialData } = options ?? {};
    const [data, setData] = useState<TOutput | undefined>(initialData);
    const [isLoading, setIsLoading] = useState<boolean>(enabled && initialData === undefined);
    const [error, setError] = useState<Error | null>(null);
    const inputRef = useRef(input);
    inputRef.current = input;

    const execute = useCallback(async () => {
      if (!enabled) return;
      try {
        setIsLoading(true);
        setError(null);
        const result = await fetcher(inputRef.current as TInput);
        setData(result);
      } catch (err: any) {
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsLoading(false);
      }
    }, [enabled]);

    useEffect(() => {
      execute();
    }, [execute, JSON.stringify(input)]);

    useEffect(() => {
      return subscribe(key, execute);
    }, [key, execute]);

    return {
      data,
      isLoading,
      isPending: isLoading,
      error,
      refetch: execute,
    };
  };
}

function createMutationHook<TInput, TOutput>(
  invalidateKeys: string[],
  action: (input: TInput) => Promise<TOutput>
) {
  return function useMutation(options?: MutationOptions<TOutput, TInput>) {
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const mutateAsync = useCallback(
      async (variables?: TInput): Promise<TOutput> => {
        setIsPending(true);
        setError(null);
        try {
          const result = await action(variables as TInput);
          invalidateKeys.forEach(notify);
          if (options?.onSuccess) {
            await options.onSuccess(result, variables as TInput);
          }
          return result;
        } catch (err: any) {
          const e = err instanceof Error ? err : new Error(String(err));
          setError(e);
          if (options?.onError) {
            await options.onError(e, variables as TInput);
          }
          throw e;
        } finally {
          setIsPending(false);
        }
      },
      [options]
    );

    const mutate = useCallback(
      (variables?: TInput) => {
        mutateAsync(variables as TInput).catch(() => {});
      },
      [mutateAsync]
    );

    return {
      mutate,
      mutateAsync,
      isPending,
      isLoading: isPending,
      error,
    };
  };
}

function getClientSessionToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  let token = localStorage.getItem("app_session_id") || undefined;
  if (!token) {
    const match = document.cookie.match(/(?:^|; )app_session_id=([^;]+)/);
    if (match) token = decodeURIComponent(match[1]);
  }
  return token;
}

async function restGet<T = any>(url: string): Promise<T> {
  const token = getClientSessionToken();
  const res = await fetch(url, {
    cache: "no-store",
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json.data as T;
}

async function restPost<T = any>(url: string, body: Record<string, any>): Promise<T> {
  const token = getClientSessionToken();
  const idempotencyKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export const trpc = {
  auth: {
    me: {
      useQuery: createQueryHook("auth.me", () => {
        return authActions.getCurrentUserAction(getClientSessionToken());
      }),
    },
    login: {
      useMutation: createMutationHook(["auth.me", "member.home", "admin.management"], async (input: { email: string; password: string }) => {
        const res = await authActions.loginAction(input);
        if (!res.success) {
          throw new Error(res.error || "Login failed");
        }
        return res.user || res;
      }),
    },
    signUp: {
      useMutation: createMutationHook(["auth.me", "member.home"], async (input: { name: string; email: string; password: string; referredByCode?: string }) => {
        const res = await authActions.signUpAction(input);
        if (!res.success) {
          throw new Error(res.error || "Signup failed");
        }
        return res.user || res;
      }),
    },
    logout: {
      useMutation: createMutationHook(["auth.me", "member.home"], () => authActions.logoutAction()),
    },
  },
  content: {
    preview: {
      useQuery: createQueryHook("content.preview", () => contentActions.getPreviewContent()),
    },
    courses: {
      useQuery: createQueryHook("content.courses", (input?: { category?: string }) =>
        contentActions.getCourses(input?.category)
      ),
    },
    community: {
      useQuery: createQueryHook("content.community", (input?: { channel?: string }) =>
        contentActions.getCommunityFeed(input?.channel)
      ),
    },
    thread: {
      useQuery: createQueryHook("content.thread", (input: { postId: number }) =>
        contentActions.getCommunityThread(input?.postId)
      ),
    },
    opportunities: {
      useQuery: createQueryHook("content.opportunities", () => contentActions.getOpportunities()),
    },
    classes: {
      useQuery: createQueryHook("content.classes", () => contentActions.getClasses()),
    },
  },
  member: {
    home: {
      useQuery: createQueryHook("member.home", () => memberActions.getMemberHome(getClientSessionToken())),
    },
    saveProfile: {
      useMutation: createMutationHook(["member.home"], (input: Parameters<typeof memberActions.saveProfile>[0]) =>
        memberActions.saveProfile(input)
      ),
    },
    verifyPhone: {
      useMutation: createMutationHook(["member.home"], (input: { phone: string }) =>
        memberActions.verifyMemberPhone(input.phone)
      ),
    },
    verifyEmail: {
      useMutation: createMutationHook(["member.home"], () =>
        memberActions.verifyMemberEmail()
      ),
    },
    enroll: {
      useMutation: createMutationHook(["member.home", "content.courses"], (input: { courseId: number }) =>
        memberActions.enrollInCourse(input.courseId)
      ),
    },
    registerClass: {
      useMutation: createMutationHook(["member.home", "content.classes"], (input: { classId: number }) =>
        memberActions.registerForClass(input.classId)
      ),
    },
    createPost: {
      useMutation: createMutationHook(["member.home", "content.community"], (input: { title: string; body: string; channel: string }) =>
        memberActions.createPost(input)
      ),
    },
    mentionableUsers: {
      useQuery: createQueryHook("member.mentionableUsers", (input: { query: string }) =>
        memberActions.searchMentionableUsers(input.query)
      ),
    },
    replyToThread: {
      useMutation: createMutationHook(["content.thread", "content.community", "member.home"], (input: {
        postId: number;
        body: string;
        parentCommentId?: number;
        quotedText?: string;
      }) => memberActions.createCommunityReply(input)),
    },
    react: {
      useMutation: createMutationHook(["content.community", "content.thread"], (input: { postId: number }) =>
        memberActions.reactToPost(input.postId)
      ),
    },
    applyOpportunity: {
      useMutation: createMutationHook(["member.home", "content.opportunities"], (input: { opportunityId: number; message?: string }) =>
        memberActions.applyToOpportunity(input.opportunityId, input.message)
      ),
    },
    pledgeOpportunity: {
      useMutation: createMutationHook(["member.home", "content.opportunities"], (input: {
        opportunityId: number;
        pledgedAmount: number;
        participationUnits: number;
        message?: string;
      }) => memberActions.createOpportunityPledge(input)),
    },
    rewards: {
      useQuery: createQueryHook("member.rewards", () => memberActions.getRewardsForUser()),
    },
    redeemReward: {
      useMutation: createMutationHook(
        ["member.rewardsMarketplace", "member.rewards", "member.financialCentre", "member.rewardsOverview", "member.home"],
        (input: Parameters<typeof marketplaceActions.redeemRewardAction>[0]) =>
          marketplaceActions.redeemRewardAction(input)
      ),
    },
    checklist: {
      useQuery: createQueryHook("member.checklist", () => memberActions.getChecklistForUser()),
    },
    updateChecklist: {
      useMutation: createMutationHook(["member.checklist", "member.home"], (input: { itemId: number; completed: boolean }) =>
        memberActions.completeChecklistItem(input.itemId, input.completed)
      ),
    },
    assessment: {
      useMutation: createMutationHook(
        ["member.home", "member.rewards", "member.rewardsOverview"],
        (input: { answers: Record<string, string> }) =>
          memberActions.completeAssessment(input.answers)
      ),
    },
    activateTestSubscription: {
      useMutation: createMutationHook(["member.home"], (input: { planId: number; billingPeriod: "monthly" | "annual" | "lifetime" }) =>
        memberActions.activateTestSubscription(input.planId, input.billingPeriod)
      ),
    },
    initializePaystack: {
      useMutation: createMutationHook(["member.home"], async (input: { planId?: number; planSlug?: string; billingPeriod: "monthly" | "annual" | "lifetime"; callbackUrl: string; clientToken?: string }) => {
        let token = input.clientToken;
        if (!token && typeof window !== "undefined") {
          token = localStorage.getItem("app_session_id") || undefined;
        }

        let res: any = null;
        try {
          res = await memberActions.initializePaystack({ ...input, clientToken: token });
        } catch (serverErr) {
          console.warn("[TRPC] Server action initializePaystack failed, attempting REST API fallback:", serverErr);
        }

        if (!res || !res.authorization_url) {
          try {
            const apiRes = await fetch("/api/paystack/checkout", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                action: "initialize",
                planId: input.planId,
                planSlug: input.planSlug,
                billingPeriod: input.billingPeriod,
                callbackUrl: input.callbackUrl,
                clientToken: token,
              }),
            });
            res = await apiRes.json().catch(() => null);
          } catch (fetchErr) {
            console.error("[TRPC] REST API checkout fallback error:", fetchErr);
          }
        }

        if (res && res.success === false) {
          if (res.needLogin) {
            window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
          }
          throw new Error(res.error || "Could not initialize Paystack checkout.");
        }

        if (!res || !res.authorization_url) {
          throw new Error("Paystack could not create checkout URL. Please try again.");
        }

        return res;
      }),
    },
    initializeMachinePledge: {
      useMutation: createMutationHook(["member.home", "content.opportunities"], async (input: { pledgeId: number; callbackUrl: string }) => {
        const res = await memberActions.initializeMachinePledge(input);
        if (res && res.success === false) {
          if (res.needLogin) {
            window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode: "signin" } }));
          }
          throw new Error(res.error || "Could not initialize pledge payment.");
        }
        return res;
      }),
    },
    verifyPaystack: {
      useMutation: createMutationHook(["member.home", "auth.me", "member.billingDetails"], async (input: { reference: string }) => {
        let res: any = null;
        try {
          res = await memberActions.verifyPaystack(input.reference);
        } catch (serverErr) {
          console.warn("[TRPC] Server action verifyPaystack failed, attempting REST API fallback:", serverErr);
        }

        if (!res || (!res.status && !res.data && !res.success)) {
          try {
            const apiRes = await fetch("/api/paystack/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "verify",
                reference: input.reference,
              }),
            });
            res = await apiRes.json().catch(() => null);
          } catch (fetchErr) {
            console.error("[TRPC] REST API verification fallback error:", fetchErr);
          }
        }

        if (!res || (res.status !== "success" && !res.success && res.data?.status !== "success")) {
          throw new Error(res?.message || res?.error || "Paystack could not verify transaction");
        }

        return res;
      }),
    },
    syncLatestPayment: {
      useMutation: createMutationHook(["member.home", "auth.me", "member.billingDetails"], () =>
        memberActions.syncLatestPaymentAction()
      ),
    },
    billingDetails: {
      useQuery: createQueryHook("member.billingDetails", () =>
        memberActions.getMemberBillingDetails()
      ),
    },
    unsaveCard: {
      useMutation: createMutationHook(["member.billingDetails"], (input: { cardId: number }) =>
        memberActions.unsaveCardAction(input.cardId)
      ),
    },
    setDefaultCard: {
      useMutation: createMutationHook(["member.billingDetails"], (input: { cardId: number }) =>
        memberActions.setDefaultCardAction(input.cardId)
      ),
    },
    rewardsOverview: {
      useQuery: createQueryHook("member.rewardsOverview", () =>
        rewardActions.getMemberRewardsOverview(getClientSessionToken())
      ),
    },
    claimDailyLogin: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.home"],
        async (input?: { clientToken?: string }) => {
          const token = input?.clientToken || getClientSessionToken();
          try {
            return await rewardActions.claimDailyLoginAction(token);
          } catch (serverActionErr: any) {
            console.warn(
              "[TRPC] Server Action claimDailyLoginAction failed, falling back to /api/rewards:",
              serverActionErr?.message
            );
            const res = await fetch("/api/rewards", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({ action: "claimDailyLogin", clientToken: token }),
            });
            const json = await res.json();
            if (!res.ok || json.error) {
              throw new Error(json.error || "Failed to claim daily reward");
            }
            return json;
          }
        }
      ),
    },
    claimTask: {
      useMutation: createMutationHook(["member.rewardsOverview", "member.home"], (input: {
        taskId: number;
        proofText?: string;
        proofUrl?: string;
      }) => rewardActions.claimTaskAction(input)),
    },
    saveBankDetails: {
      useMutation: createMutationHook(["member.rewardsOverview"], (input: {
        bankName: string;
        accountNumber: string;
        accountName: string;
      }) => rewardActions.saveBankDetailsAction(input)),
    },
    requestWithdrawal: {
      useMutation: createMutationHook(["member.rewardsOverview", "member.home"], (input: { amount: number }) =>
        rewardActions.requestWithdrawalAction(input.amount)
      ),
    },
    leaderboard: {
      useQuery: createQueryHook("member.leaderboard", (input?: { year?: number }) =>
        rewardActions.getLeaderboardAction(input?.year)
      ),
    },
    grandChampionsHistory: {
      useQuery: createQueryHook("member.grandChampionsHistory", () =>
        rewardActions.getGrandChampionsHistoryAction()
      ),
    },
    financialCentre: {
      useQuery: createQueryHook("member.financialCentre", (input?: { userId?: number }) => {
        return financialActions.getFinancialCentreSummaryAction(input?.userId);
      }),
    },
    financialLedger: {
      useQuery: createQueryHook("member.financialLedger", (input?: { userId?: number; balanceType?: any }) => {
        return financialActions.getMemberLedgerTransactionsAction({
          userId: input?.userId,
          balanceType: input?.balanceType,
        });
      }),
    },
    transactionReceipt: {
      useQuery: createQueryHook("member.transactionReceipt", (input?: { reference?: string }) => {
        if (!input?.reference) return null;
        return financialActions.getTransactionReceiptDataAction(input.reference);
      }),
    },
    reconciliationReport: {
      useQuery: createQueryHook("member.reconciliationReport", (input?: { userId?: number }) => {
        return financialActions.getReconciliationReportAction(input?.userId);
      }),
    },
    rewardsMarketplace: {
      useQuery: createQueryHook("member.rewardsMarketplace", (input?: { category?: string }) =>
        marketplaceActions.getRewardsMarketplace(input?.category)
      ),
    },
    claimStreakBonus: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.financialCentre", "member.home"],
        async (input: { milestone: 7 | 14 | 30; clientToken?: string }) => {
          const token = input?.clientToken || getClientSessionToken();
          try {
            return await rewardActions.claimStreakBonusAction(input.milestone, token);
          } catch (serverActionErr: any) {
            console.warn(
              "[TRPC] Server Action claimStreakBonusAction failed, falling back to /api/rewards:",
              serverActionErr?.message
            );
            const res = await fetch("/api/rewards", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                action: "claimStreakBonus",
                milestone: input.milestone,
                clientToken: token,
              }),
            });
            const json = await res.json();
            if (!res.ok || json.error) {
              throw new Error(json.error || "Failed to claim streak milestone");
            }
            return json;
          }
        }
      ),
    },
    claimMission: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.financialCentre", "member.home"],
        async (input: { missionId: string; clientToken?: string }) => {
          const token = input?.clientToken || getClientSessionToken();
          try {
            return await rewardActions.claimMissionAction(input.missionId, token);
          } catch (serverActionErr: any) {
            const res = await fetch("/api/rewards", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                action: "claimMission",
                missionId: input.missionId,
                clientToken: token,
              }),
            });
            const json = await res.json();
            if (!res.ok || json.error) {
              throw new Error(json.error || "Failed to claim mission points");
            }
            return json;
          }
        }
      ),
    },
    awardCourseCompletion: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.financialCentre", "member.home"],
        (input: { courseId: number }) => rewardActions.awardCourseCompletionPointsAction(input.courseId)
      ),
    },
    awardEventAttendance: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.financialCentre", "member.home"],
        (input: { classId: number }) => rewardActions.awardEventAttendancePointsAction(input.classId)
      ),
    },
    awardCommunityContribution: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.financialCentre", "member.home"],
        (input: { postId: number }) => rewardActions.awardCommunityContributionPointsAction(input.postId)
      ),
    },
    awardPartnerActivity: {
      useMutation: createMutationHook(
        ["member.rewardsOverview", "member.financialCentre", "member.home"],
        (input: { partnerId: string; partnerName: string }) =>
          rewardActions.awardPartnerActivityPointsAction(input.partnerId, input.partnerName)
      ),
    },
  },
  admin: {
    runRenewals: {
      useMutation: createMutationHook(["admin.management", "member.billingDetails"], () =>
        restPost("/api/admin", { action: "run-renewals" })
      ),
    },
    stats: {
      useQuery: createQueryHook("admin.stats", () => restGet("/api/admin?action=stats")),
    },
    management: {
      useQuery: createQueryHook("admin.management", () => restGet("/api/admin?action=management")),
    },
    createClass: {
      useMutation: createMutationHook(["admin.management", "content.classes"], (input: Parameters<typeof adminActions.adminCreateClass>[0]) =>
        restPost("/api/admin", { action: "create-class", payload: input })
      ),
    },
    updateClass: {
      useMutation: createMutationHook(["admin.management", "content.classes"], (input: { id: number; data: any }) =>
        restPost("/api/admin", { action: "update-class", id: input.id, data: input.data })
      ),
    },
    uploadClassPdf: {
      useMutation: createMutationHook(["admin.management"], (input: Parameters<typeof adminActions.adminUploadClassPdf>[0]) =>
        restPost("/api/admin", { action: "upload-class-pdf", payload: input })
      ),
    },
    createCourse: {
      useMutation: createMutationHook(["admin.management", "content.courses"], (input: Parameters<typeof adminActions.adminCreateCourse>[0]) =>
        restPost("/api/admin", { action: "create-course", payload: input })
      ),
    },
    updateCourse: {
      useMutation: createMutationHook(["admin.management", "content.courses"], (input: { id: number; data: any }) =>
        restPost("/api/admin", { action: "update-course", id: input.id, data: input.data })
      ),
    },
    updateLesson: {
      useMutation: createMutationHook(
        ["admin.management", "content.courses", "member.home"],
        (input: { id: number; data: any }) =>
          restPost("/api/admin", { action: "update-lesson", payload: input })
      ),
    },
    createLesson: {
      useMutation: createMutationHook(
        ["admin.management", "content.courses", "member.home"],
        (input: {
          courseId: number;
          title: string;
          description?: string;
          videoUrl?: string | null;
          durationMinutes?: number;
          orderIndex?: number;
        }) => restPost("/api/admin", { action: "create-lesson", payload: input })
      ),
    },
    deleteLesson: {
      useMutation: createMutationHook(
        ["admin.management", "content.courses", "member.home"],
        (input: { id: number }) => restPost("/api/admin", { action: "delete-lesson", id: input.id })
      ),
    },
    createOpportunity: {
      useMutation: createMutationHook(["admin.management", "content.opportunities"], (input: Parameters<typeof adminActions.adminCreateOpportunity>[0]) =>
        restPost("/api/admin", { action: "create-opportunity", payload: input })
      ),
    },
    updateOpportunity: {
      useMutation: createMutationHook(["admin.management", "content.opportunities"], (input: { id: number; data: any }) =>
        restPost("/api/admin", { action: "update-opportunity", id: input.id, data: input.data })
      ),
    },
    updatePlan: {
      useMutation: createMutationHook(["admin.management", "content.preview"], (input: { id: number; data: any }) =>
        restPost("/api/admin", { action: "update-plan", id: input.id, data: input.data })
      ),
    },
    updateCommunityThread: {
      useMutation: createMutationHook(["admin.management", "content.community", "admin.communityThread"], (input: { postId: number; data: any }) =>
        restPost("/api/admin", { action: "update-community-thread", postId: input.postId, data: input.data })
      ),
    },
    replyToCommunityThread: {
      useMutation: createMutationHook(["admin.management", "admin.communityThread", "content.thread"], (input: {
        postId: number;
        body: string;
        parentCommentId?: number;
        quotedText?: string;
      }) =>
        restPost("/api/admin", {
          action: "reply-community-thread",
          postId: input.postId,
          body: input.body,
          parentCommentId: input.parentCommentId,
          quotedText: input.quotedText,
        })
      ),
    },
    machineManagement: {
      useQuery: createQueryHook("admin.machineManagement", (input: { opportunityId: number }) =>
        restGet(`/api/admin?action=machine-management&opportunityId=${encodeURIComponent(String(input.opportunityId))}`)
      ),
    },
    communityThread: {
      useQuery: createQueryHook("admin.communityThread", (input: { postId: number }) =>
        restGet(`/api/admin?action=community-thread&postId=${encodeURIComponent(String(input.postId))}`)
      ),
    },
    updateOpportunityOwner: {
      useMutation: createMutationHook(["admin.machineManagement"], (input: { pledgeId: number; data: any }) =>
        restPost("/api/admin", { action: "update-opportunity-owner", pledgeId: input.pledgeId, data: input.data })
      ),
    },
    addOpportunityNote: {
      useMutation: createMutationHook(["admin.machineManagement"], (input: { opportunityId: number; note: string }) =>
        restPost("/api/admin", { action: "add-opportunity-note", opportunityId: input.opportunityId, note: input.note })
      ),
    },
    rewardsData: {
      useQuery: createQueryHook("admin.rewardsData", () =>
        restGet("/api/admin?action=rewards-data")
      ),
    },
    processWithdrawal: {
      useMutation: createMutationHook(["admin.rewardsData", "member.rewardsOverview"], (input: {
        requestId: number;
        action: "paid" | "rejected";
        adminNote?: string;
      }) =>
        restPost("/api/admin", {
          action: "process-withdrawal",
          requestId: input.requestId,
          withdrawalAction: input.action,
          adminNote: input.adminNote,
        })
      ),
    },
    createRewardTask: {
      useMutation: createMutationHook(["admin.rewardsData", "member.rewardsOverview"], (input: any) =>
        restPost("/api/admin", { action: "create-reward-task", payload: input })
      ),
    },
    updateRewardTask: {
      useMutation: createMutationHook(["admin.rewardsData", "member.rewardsOverview"], (input: { taskId: number; data: any }) =>
        restPost("/api/admin", { action: "update-reward-task", taskId: input.taskId, data: input.data })
      ),
    },
    deleteRewardTask: {
      useMutation: createMutationHook(["admin.rewardsData", "member.rewardsOverview"], (input: { taskId: number }) =>
        restPost("/api/admin", { action: "delete-reward-task", taskId: input.taskId })
      ),
    },
    reviewTaskSubmission: {
      useMutation: createMutationHook(["admin.rewardsData", "member.rewardsOverview"], (input: {
        submissionId: number;
        status: "approved" | "rejected";
        adminNote?: string;
      }) =>
        restPost("/api/admin", {
          action: "review-task-submission",
          submissionId: input.submissionId,
          status: input.status,
          adminNote: input.adminNote,
        })
      ),
    },
    adjustUserPoints: {
      useMutation: createMutationHook(["admin.rewardsData", "member.rewardsOverview", "member.home"], (input: {
        userId: number;
        amount: number;
        reason: string;
      }) =>
        restPost("/api/admin", {
          action: "adjust-user-points",
          userId: input.userId,
          amount: input.amount,
          reason: input.reason,
        })
      ),
    },
    rewardsCatalogue: {
      useQuery: createQueryHook("admin.rewardsCatalogue", () =>
        restGet("/api/admin?action=rewards-catalogue")
      ),
    },
    redemptions: {
      useQuery: createQueryHook("admin.redemptions", (input?: { status?: string }) =>
        restGet(
          input?.status
            ? `/api/admin?action=redemptions&status=${encodeURIComponent(input.status)}`
            : "/api/admin?action=redemptions"
        )
      ),
    },
    financialAuditReport: {
      useQuery: createQueryHook("admin.financialAuditReport", () =>
        restGet("/api/admin?action=financial-audit-report")
      ),
    },
    createReward: {
      useMutation: createMutationHook(
        ["admin.rewardsCatalogue", "member.rewardsMarketplace"],
        (input: Parameters<typeof marketplaceActions.adminCreateRewardAction>[0]) =>
          restPost("/api/admin", { action: "create-reward", payload: input })
      ),
    },
    updateReward: {
      useMutation: createMutationHook(
        ["admin.rewardsCatalogue", "member.rewardsMarketplace"],
        (input: { id: number; data: any }) =>
          restPost("/api/admin", { action: "update-reward", id: input.id, data: input.data })
      ),
    },
    setRewardStock: {
      useMutation: createMutationHook(
        ["admin.rewardsCatalogue", "member.rewardsMarketplace"],
        (input: { rewardId: number; stock: number }) =>
          restPost("/api/admin", { action: "set-reward-stock", rewardId: input.rewardId, stock: input.stock })
      ),
    },
    updateRedemptionStatus: {
      useMutation: createMutationHook(
        ["admin.redemptions", "admin.financialAuditReport", "member.rewardsMarketplace"],
        (input: Parameters<typeof marketplaceActions.adminUpdateRedemptionStatusAction>[0]) =>
          restPost("/api/admin", { action: "update-redemption-status", payload: input })
      ),
    },
    refundRedemption: {
      useMutation: createMutationHook(
        ["admin.redemptions", "admin.financialAuditReport", "admin.rewardsCatalogue", "member.rewardsMarketplace", "member.financialCentre", "member.rewardsOverview"],
        (input: Parameters<typeof marketplaceActions.adminRefundRedemptionAction>[0]) =>
          restPost("/api/admin", { action: "refund-redemption", payload: input })
      ),
    },
  },
  announcements: {
    list: {
      useQuery: createQueryHook("announcements.list", () =>
        restGet<announcementActions.Announcement[]>("/api/announcements")
      ),
    },
    create: {
      useMutation: createMutationHook(
        ["announcements.list", "member.home"],
        (input: Parameters<typeof announcementActions.createAnnouncement>[0]) =>
          restPost<announcementActions.Announcement>("/api/announcements", { action: "create", ...input })
      ),
    },
    update: {
      useMutation: createMutationHook(
        ["announcements.list", "member.home"],
        (input: Parameters<typeof announcementActions.updateAnnouncement>[0]) =>
          restPost<announcementActions.Announcement>("/api/announcements", { action: "update", ...input })
      ),
    },
    delete: {
      useMutation: createMutationHook(
        ["announcements.list", "member.home"],
        (input: { id: string }) =>
          restPost<{ success: boolean }>("/api/announcements", { action: "delete", id: input.id })
      ),
    },
    togglePin: {
      useMutation: createMutationHook(
        ["announcements.list"],
        (input: { id: string }) =>
          restPost<announcementActions.Announcement>("/api/announcements", { action: "togglePin", id: input.id })
      ),
    },
  },
  charity: {
    stats: {
      useQuery: createQueryHook("charity.stats", () => charityActions.getCharityStats()),
    },
    initialize: {
      useMutation: createMutationHook(
        ["charity.stats"],
        (input: Parameters<typeof charityActions.initializeCharityDonation>[0]) =>
          charityActions.initializeCharityDonation(input)
      ),
    },
    donatePoints: {
      useMutation: createMutationHook(
        ["charity.stats", "member.home", "member.rewardsOverview"],
        (input: Parameters<typeof charityActions.donatePointsToCharity>[0]) =>
          charityActions.donatePointsToCharity(input)
      ),
    },
  },
  adverts: {
    list: {
      useQuery: createQueryHook("adverts.list", () => restGet("/api/adverts?scope=public")),
    },
    adminList: {
      useQuery: createQueryHook("adverts.adminList", () => restGet("/api/adverts?scope=admin")),
    },
    create: {
      useMutation: createMutationHook(
        ["adverts.list", "adverts.adminList"],
        (input: Parameters<typeof advertActions.createAdvert>[0]) =>
          restPost("/api/adverts", { action: "create", ...input })
      ),
    },
    update: {
      useMutation: createMutationHook(
        ["adverts.list", "adverts.adminList"],
        (input: Parameters<typeof advertActions.updateAdvert>[0]) =>
          restPost("/api/adverts", { action: "update", ...input })
      ),
    },
    delete: {
      useMutation: createMutationHook(
        ["adverts.list", "adverts.adminList"],
        (input: Parameters<typeof advertActions.deleteAdvert>[0]) =>
          restPost("/api/adverts", { action: "delete", ...input })
      ),
    },
    toggle: {
      useMutation: createMutationHook(
        ["adverts.list", "adverts.adminList"],
        (input: Parameters<typeof advertActions.toggleAdvertStatus>[0]) =>
          restPost("/api/adverts", { action: "toggle", ...input })
      ),
    },
    click: {
      useMutation: createMutationHook(
        [],
        (input: Parameters<typeof advertActions.recordAdvertClick>[0]) =>
          restPost("/api/adverts", { action: "click", ...input })
      ),
    },
    impression: {
      useMutation: createMutationHook(
        [],
        (input: Parameters<typeof advertActions.recordAdvertImpression>[0]) =>
          restPost("/api/adverts", { action: "impression", ...input })
      ),
    },
  },
  events: {
    list: {
      useQuery: createQueryHook("events.list", () => restGet("/api/events?scope=public")),
    },
    adminList: {
      useQuery: createQueryHook("events.adminList", () => restGet("/api/events?scope=admin")),
    },
    create: {
      useMutation: createMutationHook(
        ["events.list", "events.adminList"],
        (input: Parameters<typeof eventActions.createEventFlyer>[0]) =>
          restPost("/api/events", { action: "create", ...input })
      ),
    },
    update: {
      useMutation: createMutationHook(
        ["events.list", "events.adminList"],
        (input: Parameters<typeof eventActions.updateEventFlyer>[0]) =>
          restPost("/api/events", { action: "update", ...input })
      ),
    },
    toggle: {
      useMutation: createMutationHook(
        ["events.list", "events.adminList"],
        (input: Parameters<typeof eventActions.toggleEventFlyerStatus>[0]) =>
          restPost("/api/events", { action: "toggle", ...input })
      ),
    },
    delete: {
      useMutation: createMutationHook(
        ["events.list", "events.adminList"],
        (input: Parameters<typeof eventActions.deleteEventFlyer>[0]) =>
          restPost("/api/events", { action: "delete", ...input })
      ),
    },
    click: {
      useMutation: createMutationHook(
        [],
        (input: Parameters<typeof eventActions.recordEventFlyerClick>[0]) =>
          restPost("/api/events", { action: "click", ...input })
      ),
    },
  },
  cardOrders: {
    myOrders: {
      useQuery: createQueryHook("cardOrders.myOrders", () => restGet("/api/card-orders?scope=member")),
    },
    adminOrders: {
      useQuery: createQueryHook("cardOrders.adminOrders", () => restGet("/api/card-orders?scope=admin")),
    },
    initialize: {
      useMutation: createMutationHook(
        ["cardOrders.myOrders", "cardOrders.adminOrders"],
        (input: Parameters<typeof cardOrderActions.initializeCardOrder>[0]) =>
          restPost("/api/card-orders", { action: "initialize", ...input })
      ),
    },
    verifyPayment: {
      useMutation: createMutationHook(
        ["cardOrders.myOrders", "cardOrders.adminOrders"],
        (reference: string) => restPost("/api/card-orders", { action: "verify", reference })
      ),
    },
    updateStatus: {
      useMutation: createMutationHook(
        ["cardOrders.myOrders", "cardOrders.adminOrders"],
        (input: Parameters<typeof cardOrderActions.updateCardOrderStatusAdmin>[0]) =>
          restPost("/api/card-orders", { action: "updateStatus", ...input })
      ),
    },
    deleteOrder: {
      useMutation: createMutationHook(
        ["cardOrders.myOrders", "cardOrders.adminOrders"],
        (orderId: string) => restPost("/api/card-orders", { action: "delete", orderId })
      ),
    },
  },
  useUtils: () => ({
    cardOrders: {
      myOrders: { invalidate: () => notify("cardOrders.myOrders") },
      adminOrders: { invalidate: () => notify("cardOrders.adminOrders") },
    },
    adverts: {
      list: { invalidate: () => notify("adverts.list") },
      adminList: { invalidate: () => notify("adverts.adminList") },
    },
    events: {
      list: { invalidate: () => notify("events.list") },
      adminList: { invalidate: () => notify("events.adminList") },
    },
    charity: {
      stats: { invalidate: () => notify("charity.stats") },
    },
    announcements: {
      list: { invalidate: () => notify("announcements.list") },
    },
    auth: {
      me: {
        invalidate: () => notify("auth.me"),
        setData: (_?: any, _val?: any) => notify("auth.me"),
      },
    },
    member: {
      home: { invalidate: () => notify("member.home") },
      checklist: { invalidate: () => notify("member.checklist") },
      rewards: { invalidate: () => notify("member.rewards") },
      rewardsOverview: { invalidate: () => notify("member.rewardsOverview") },
      leaderboard: { invalidate: () => notify("member.leaderboard") },
      billingDetails: { invalidate: () => notify("member.billingDetails") },
      rewardsMarketplace: { invalidate: () => notify("member.rewardsMarketplace") },
      financialCentre: { invalidate: () => notify("member.financialCentre") },
      financialLedger: { invalidate: () => notify("member.financialLedger") },
      reconciliationReport: { invalidate: () => notify("member.reconciliationReport") },
    },
    content: {
      preview: { invalidate: () => notify("content.preview") },
      courses: { invalidate: () => notify("content.courses") },
      community: { invalidate: () => notify("content.community") },
      thread: { invalidate: (_?: any) => notify("content.thread") },
      opportunities: { invalidate: () => notify("content.opportunities") },
      classes: { invalidate: () => notify("content.classes") },
    },
    admin: {
      management: { invalidate: () => notify("admin.management") },
      machineManagement: { invalidate: (_?: any) => notify("admin.machineManagement") },
      communityThread: { invalidate: (_?: any) => notify("admin.communityThread") },
      rewardsData: { invalidate: () => notify("admin.rewardsData") },
      rewardsCatalogue: { invalidate: () => notify("admin.rewardsCatalogue") },
      redemptions: { invalidate: () => notify("admin.redemptions") },
      financialAuditReport: { invalidate: () => notify("admin.financialAuditReport") },
    },
  }),
};
