"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireUser } from "@/lib/session";
import { awardDailyLogin, awardPointsCapped, POINTS } from "@/lib/points";
import { ensureStarterContent, withClassCalendarLink } from "@/lib/starter-content";
import { ensureUserLoyaltyAccount, getUserPointsBreakdown } from "@/actions/rewards";
import {
  BUSINESS_QUESTIONS,
  DAILY_LOGIN_POINTS,
  rateBusiness,
  REWARD_CAP,
  scoreBusinessAnswers,
  type BusinessAnswers,
} from "@shared/rewards";
import { extractMentionHandles, mentionHandle } from "@/lib/mentions";
import { handleSuccessfulPlanPayment, unsaveCard, processSubscriptionRenewals } from "@/lib/paystack";
import { getChiefStatusForUser } from "@/actions/chiefs";
import { revalidatePath } from "next/cache";

export async function getMemberHome(clientToken?: string) {
  try {
    await ensureStarterContent();
    let user = clientToken ? await getCurrentUser(clientToken) : null;
    if (!user) user = await getCurrentUser();
    if (!user) return null;

    const [
      dbUser,
      profile,
      pointAccount,
      activeSubscription,
      enrollmentRows,
      registrationRows,
      posts,
      opportunities,
      notifications,
      recentPoints,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          openId: true,
          name: true,
          email: true,
          role: true,
          membershipTier: true,
          referralCode: true,
          createdAt: true,
          updatedAt: true,
          lastSignedIn: true,
        },
      }).catch(() => null),
      prisma.profile.findUnique({ where: { userId: user.id } }).catch(() => null),
      ensureUserLoyaltyAccount(user.id).then((r) => r.pointsAccount).catch(() => null),
      prisma.subscription.findFirst({
        where: { userId: user.id, status: "active" },
        include: { plan: true },
      }).catch(() => null),
      prisma.enrollment.findMany({
        where: { userId: user.id },
        include: {
          course: {
            include: {
              lessons: {
                orderBy: { orderIndex: "asc" },
              },
            },
          },
        },
        orderBy: { enrolledAt: "desc" },
        take: 6,
      }).catch(() => []),
      prisma.classRegistration.findMany({
        where: { userId: user.id },
        include: { class: true },
        orderBy: { class: { startsAt: "asc" } },
        take: 5,
      }).catch(() => []),
      prisma.post.findMany({
        where: { status: "published" },
        orderBy: [{ isPinned: "desc" }, { lastActivityAt: "desc" }],
        take: 6,
      }).catch(() => []),
      prisma.utilityOpportunity.findMany({
        where: { status: "open_for_applications" },
        orderBy: { createdAt: "desc" },
        take: 3,
      }).catch(() => []),
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 5,
      }).catch(() => []),
      prisma.pointsLedger.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 6,
      }).catch(() => []),
    ]);

    const [pointsBreakdown, chiefSeat] = await Promise.all([
      getUserPointsBreakdown(user.id, pointAccount).catch(() => null),
      getChiefStatusForUser(user.id).catch(() => null),
    ]);

    return {
      user: dbUser ? {
        ...dbUser,
        emailVerified: (dbUser as any).emailVerified ?? user.emailVerified ?? false,
        phoneVerified: (dbUser as any).phoneVerified ?? user.phoneVerified ?? false,
      } : user,
      profile,
      chiefSeat,
      points: pointAccount ?? { balance: 0, lifetimeEarned: 0 },
      pointsBreakdown,
      recentPoints: recentPoints || [],
      subscription: activeSubscription ? { subscription: activeSubscription, plan: activeSubscription.plan } : null,
      enrollments: (enrollmentRows || []).map((e: any) => ({ enrollment: e, course: e.course })),
      registrations: (registrationRows || []).map((r: any) => ({
        registration: r,
        class: r.class ? withClassCalendarLink(r.class) : null,
      })),
      posts: posts || [],
      opportunities: opportunities || [],
      notifications: notifications || [],
    };
  } catch (err) {
    console.error("[Member] getMemberHome error:", err);
    return null;
  }
}

export async function saveProfile(input: {
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  location?: string;
  bio?: string;
  interests?: string;
  skills?: string;
  education?: string;
  occupation?: string;
  businessName?: string;
  businessStage?: string;
  learningGoals?: string;
  businessChallenges?: string;
  preferredTechnologies?: string;
  coOwnershipInterest?: boolean;
}) {
  const user = await requireUser();

  const coreFields = [
    input.fullName,
    input.avatarUrl,
    input.phone,
    input.location,
    input.bio,
    input.interests,
    input.skills,
    input.education,
    input.occupation,
    input.businessName || input.businessStage,
  ];
  const filled = coreFields.filter((f) => Boolean(f && typeof f === "string" && f.trim().length > 0)).length;
  const completionPct = Math.min(100, Math.max(15, Math.round((filled / coreFields.length) * 100)));

  const profile = await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      fullName: input.fullName,
      avatarUrl: input.avatarUrl,
      phone: input.phone,
      location: input.location,
      bio: input.bio,
      interests: input.interests,
      skills: input.skills,
      education: input.education,
      occupation: input.occupation,
      businessName: input.businessName,
      businessStage: input.businessStage,
      learningGoals: input.learningGoals,
      businessChallenges: input.businessChallenges,
      preferredTechnologies: input.preferredTechnologies,
      coOwnershipInterest: input.coOwnershipInterest ?? false,
      completionPct,
    },
    update: {
      fullName: input.fullName,
      avatarUrl: input.avatarUrl,
      phone: input.phone,
      location: input.location,
      bio: input.bio,
      interests: input.interests,
      skills: input.skills,
      education: input.education,
      occupation: input.occupation,
      businessName: input.businessName,
      businessStage: input.businessStage,
      learningGoals: input.learningGoals,
      businessChallenges: input.businessChallenges,
      preferredTechnologies: input.preferredTechnologies,
      coOwnershipInterest: input.coOwnershipInterest ?? false,
      completionPct,
    },
  });

  if (input.fullName && input.fullName.trim()) {
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: { name: input.fullName.trim() },
        select: { id: true },
      });
    } catch {
      await prisma.$executeRawUnsafe(
        "UPDATE users SET name = ? WHERE id = ?",
        input.fullName.trim(),
        user.id
      ).catch(() => {});
    }
  }

  revalidatePath("/workspace");
  return profile;
}

export async function verifyMemberPhone(phone: string) {
  const user = await requireUser();
  const cleanedPhone = phone.trim();

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { phoneVerified: true },
      select: { id: true },
    });
  } catch {
    await prisma.$executeRawUnsafe(
      "UPDATE users SET phoneVerified = 1 WHERE id = ?",
      user.id
    ).catch(() => {});
  }

  if (cleanedPhone) {
    await prisma.profile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        fullName: user.name || "Member",
        phone: cleanedPhone,
      },
      update: {
        phone: cleanedPhone,
      },
    });
  }

  revalidatePath("/workspace");
  return { success: true };
}

export async function verifyMemberEmail() {
  const user = await requireUser();

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
      select: { id: true },
    });
  } catch {
    await prisma.$executeRawUnsafe(
      "UPDATE users SET emailVerified = 1 WHERE id = ?",
      user.id
    ).catch(() => {});
  }

  revalidatePath("/workspace");
  return { success: true };
}

export async function enrollInCourse(courseId: number) {
  const user = await requireUser();

  const existing = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId: user.id,
        courseId,
      },
    },
  });

  await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId: user.id,
        courseId,
      },
    },
    create: {
      userId: user.id,
      courseId,
      status: "active",
      progressPct: 0,
    },
    update: {
      status: "active",
    },
  });

  if (!existing) {
    await awardPointsCapped(user.id, POINTS.courseStart, "Started a course", `course-start:${user.id}:${courseId}`);
  }

  revalidatePath("/workspace");
  return true;
}

export async function registerForClass(classId: number) {
  const user = await requireUser();

  await prisma.classRegistration.upsert({
    where: {
      userId_classId: {
        userId: user.id,
        classId,
      },
    },
    create: {
      userId: user.id,
      classId,
      status: "registered",
    },
    update: {
      status: "registered",
    },
  });

  revalidatePath("/workspace");
  return true;
}

export async function createPost(input: { title: string; body: string; channel: string }) {
  const user = await requireUser();

  const post = await prisma.post.create({
    data: {
      title: input.title,
      body: input.body,
      channel: input.channel,
      authorId: user.id,
      isOfficial: false,
      isStarter: false,
      status: "published",
    },
  });

  const sourceKey = `conversation:${post.id}`;
  const pointsAwarded = await awardPointsCapped(user.id, POINTS.conversationStart, "Started a community conversation", sourceKey);

  revalidatePath("/workspace");
  return { postId: post.id, pointsAwarded };
}

export async function searchMentionableUsers(query: string) {
  const user = await requireUser();
  const normalized = query.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  if (!normalized) return [];

  const head = normalized.split(/[._-]/)[0] || normalized;

  const users = await prisma.user.findMany({
    where: {
      id: { not: user.id },
      OR: [
        { name: { contains: head } },
        { email: { contains: head } },
      ],
    },
    select: { id: true, name: true, email: true },
    take: 12,
  });

  return users
    .map((u) => ({ ...u, handle: mentionHandle(u) }))
    .filter(
      (u) =>
        u.handle.includes(normalized) ||
        (u.name || "").toLowerCase().includes(head) ||
        (u.email || "").toLowerCase().includes(head)
    )
    .slice(0, 8);
}

export async function createCommunityReply(input: {
  postId: number;
  body: string;
  parentCommentId?: number;
  quotedText?: string;
}) {
  const user = await requireUser();

  const post = await prisma.post.findUnique({
    where: { id: input.postId },
    select: { id: true, isLocked: true },
  });

  if (!post) throw new Error("Conversation not found");
  if (post.isLocked) throw new Error("This conversation is locked by an administrator.");

  let validParentId: number | undefined;
  if (input.parentCommentId) {
    const parent = await prisma.comment.findFirst({
      where: {
        id: input.parentCommentId,
        postId: input.postId,
        status: "published",
      },
    });
    if (!parent) throw new Error("The reply target is no longer available.");
    validParentId = input.parentCommentId;
  }

  const comment = await prisma.comment.create({
    data: {
      postId: input.postId,
      authorId: user.id,
      parentCommentId: validParentId,
      quotedText: input.quotedText?.trim().slice(0, 600) || null,
      body: input.body,
      status: "published",
    },
  });

  const handles = extractMentionHandles(input.body);
  if (handles.length > 0) {
    for (const handle of handles) {
      const head = handle.split(/[._-]/)[0] || handle;
      const candidates = await prisma.user.findMany({
        where: {
          id: { not: user.id },
          OR: [
            { name: { contains: head } },
            { email: { contains: head } },
          ],
        },
        take: 20,
      });

      const matched = candidates.find((cand) => mentionHandle(cand) === handle);
      if (matched) {
        await prisma.commentMention.upsert({
          where: {
            commentId_mentionedUserId: {
              commentId: comment.id,
              mentionedUserId: matched.id,
            },
          },
          create: {
            commentId: comment.id,
            mentionedUserId: matched.id,
            handle,
          },
          update: { handle },
        });

        await prisma.notification.create({
          data: {
            userId: matched.id,
            title: "You were mentioned in Community",
            body: `You were mentioned in a reply: @${handle}`,
          },
        });
      }
    }
  }

  await prisma.post.update({
    where: { id: input.postId },
    data: {
      commentsCount: { increment: 1 },
      lastActivityAt: new Date(),
    },
  });

  revalidatePath("/workspace");
  return true;
}

export async function reactToPost(postId: number) {
  const user = await requireUser();

  const existing = await prisma.postReaction.findUnique({
    where: {
      postId_userId_reaction: {
        postId,
        userId: user.id,
        reaction: "like",
      },
    },
  });

  if (!existing) {
    await prisma.postReaction.create({
      data: {
        postId,
        userId: user.id,
        reaction: "like",
      },
    });
    await prisma.post.update({
      where: { id: postId },
      data: { likesCount: { increment: 1 } },
    });
  }

  revalidatePath("/workspace");
  return true;
}

export async function applyToOpportunity(opportunityId: number, message?: string) {
  const user = await requireUser();

  const app = await prisma.opportunityApplication.upsert({
    where: {
      opportunityId_userId: {
        opportunityId,
        userId: user.id,
      },
    },
    create: {
      opportunityId,
      userId: user.id,
      message,
      status: "submitted",
    },
    update: {
      message,
      status: "submitted",
    },
  });

  await prisma.opportunityPledge.upsert({
    where: {
      applicationId: app.id,
    },
    create: {
      opportunityId,
      applicationId: app.id,
      userId: user.id,
      status: "interested",
    },
    update: {
      updatedAt: new Date(),
    },
  });

  await prisma.notification.create({
    data: {
      userId: user.id,
      title: "Expression of interest received",
      body: "Your application is recorded for review. No funds or ownership have been accepted.",
    },
  });

  revalidatePath("/workspace");
  return true;
}

export async function createOpportunityPledge(input: {
  opportunityId: number;
  pledgedAmount: number;
  participationUnits: number;
  message?: string;
}) {
  const user = await requireUser();

  const opp = await prisma.utilityOpportunity.findUnique({
    where: { id: input.opportunityId },
  });

  if (!opp || opp.status === "closed") throw new Error("Opportunity is not open");

  const app = await prisma.opportunityApplication.upsert({
    where: {
      opportunityId_userId: {
        opportunityId: input.opportunityId,
        userId: user.id,
      },
    },
    create: {
      opportunityId: input.opportunityId,
      userId: user.id,
      message: input.message,
      status: "submitted",
    },
    update: {
      message: input.message,
      status: "submitted",
    },
  });

  const pledge = await prisma.opportunityPledge.upsert({
    where: {
      applicationId: app.id,
    },
    create: {
      opportunityId: input.opportunityId,
      applicationId: app.id,
      userId: user.id,
      pledgedAmount: input.pledgedAmount,
      participationUnits: input.participationUnits,
      status: "submitted",
      paymentStatus: "unpaid",
    },
    update: {
      pledgedAmount: input.pledgedAmount,
      participationUnits: input.participationUnits,
      status: "submitted",
      updatedAt: new Date(),
    },
  });

  revalidatePath("/workspace");
  return [pledge];
}

export async function getRewardsForUser() {
  await ensureStarterContent();
  const user = await requireUser();

  const [account, rewards, ledger, earnedSum] = await Promise.all([
    ensureUserLoyaltyAccount(user.id).then((r) => r.pointsAccount).catch(() => null),
    prisma.reward.findMany({ where: { status: "available" } }),
    prisma.pointsLedger.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.pointsLedger.aggregate({
      where: { userId: user.id },
      _sum: { amount: true },
    }),
  ]);

  const acc = account ?? { balance: 0, lifetimeEarned: 0 };
  const lifetime = Math.min(
    REWARD_CAP,
    Math.max(Number(acc.lifetimeEarned ?? 0), Number(earnedSum._sum.amount ?? 0), Number(acc.balance ?? 0))
  );

  return {
    account: { ...acc, lifetimeEarned: lifetime },
    rewards,
    ledger,
    rewardCap: REWARD_CAP,
    remaining: Math.max(0, REWARD_CAP - lifetime),
  };
}

export async function redeemReward(rewardId: number) {
  const user = await requireUser();

  const [reward, account] = await Promise.all([
    prisma.reward.findUnique({ where: { id: rewardId } }),
    prisma.pointsAccount.findUnique({ where: { userId: user.id } }),
  ]);

  if (!reward || !account || account.balance < reward.cost || reward.availability <= 0) {
    return false;
  }

  await prisma.$transaction([
    prisma.pointsAccount.update({
      where: { userId: user.id },
      data: { balance: { decrement: reward.cost } },
    }),
    prisma.reward.update({
      where: { id: rewardId },
      data: { availability: { decrement: 1 } },
    }),
    prisma.pointsLedger.create({
      data: {
        userId: user.id,
        amount: -reward.cost,
        reason: `Redeemed ${reward.name}`,
        sourceKey: `reward:${user.id}:${rewardId}:${Date.now()}`,
      },
    }),
    prisma.rewardRedemption.create({
      data: {
        userId: user.id,
        rewardId,
        reference: `RDM-LEGACY-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
        pointsDeducted: reward.cost,
        status: "pending",
      },
    }),
  ]);

  revalidatePath("/workspace");
  return true;
}

export async function getChecklistForUser() {
  await ensureStarterContent();
  const user = await requireUser();

  const items = await prisma.checklistItem.findMany({
    orderBy: { id: "asc" },
    include: {
      progress: {
        where: { userId: user.id },
      },
    },
  });

  return items.map((item) => ({
    item,
    progress: item.progress[0] ?? null,
  }));
}

export async function completeChecklistItem(itemId: number, completed: boolean) {
  const user = await requireUser();

  await prisma.checklistProgress.upsert({
    where: {
      userId_itemId: {
        userId: user.id,
        itemId,
      },
    },
    create: {
      userId: user.id,
      itemId,
      completed,
    },
    update: {
      completed,
    },
  });

  revalidatePath("/workspace");
  return true;
}

export async function completeAssessment(answers: BusinessAnswers) {
  const user = await requireUser();

  const normalizedAnswers = Object.fromEntries(
    BUSINESS_QUESTIONS.map((q) => [q.id, answers[q.id]?.trim() ?? ""])
  );
  const score = scoreBusinessAnswers(normalizedAnswers);
  const rating = rateBusiness(score);

  // Check if user already claimed questionnaire points previously
  const existingLedger = await prisma.pointsLedger.findUnique({
    where: { sourceKey: `business-assessment:${user.id}:v1` },
  }).catch(() => null);

  const pointsAwarded = await awardPointsCapped(
    user.id,
    score,
    "Business readiness questionnaire",
    `business-assessment:${user.id}:v1`
  );

  const alreadyClaimed = Boolean(existingLedger && pointsAwarded === 0);

  const result =
    rating === "Exceptional readiness"
      ? "Your idea has strong evidence, a defined customer, and a credible path to action. Protect the basics and run the next test."
      : rating === "Strong potential"
        ? "Your business shows useful clarity. Strengthen the weakest answer with one customer conversation or measurable test."
        : rating === "Promising idea"
          ? "There is a workable starting point. Focus on validating the problem, customer, and payment path before scaling."
          : "Your next win is validation: speak to a specific customer, test the problem, and write down what you learn.";

  await prisma.businessAssessment.create({
    data: {
      userId: user.id,
      answers: JSON.stringify(normalizedAnswers),
      result,
      score,
      rating,
      pointsAwarded,
    },
  });

  // Sync completion with milestone task "Complete Business Readiness Assessment"
  try {
    const task = await prisma.rewardTask.findFirst({
      where: { title: "Complete Business Readiness Assessment" },
    });
    if (task) {
      const existingSubmission = await prisma.userTaskSubmission.findFirst({
        where: { userId: user.id, taskId: task.id },
      });
      if (!existingSubmission) {
        await prisma.userTaskSubmission.create({
          data: {
            userId: user.id,
            taskId: task.id,
            status: "approved",
            pointsAwarded: pointsAwarded > 0 ? pointsAwarded : 50,
          },
        });
      }
    }
  } catch (err) {
    console.warn("[Assessment] Task completion sync notice:", err);
  }

  revalidatePath("/workspace");
  return {
    score,
    rating,
    result,
    pointsAwarded,
    alreadyClaimed,
    maxScore: BUSINESS_QUESTIONS.length * 25,
    rewardCap: REWARD_CAP,
  };
}

export async function activateTestSubscription(planId: number, billingPeriod: "monthly" | "annual" | "lifetime") {
  const user = await requireUser();

  const plan = await prisma.membershipPlan.findUnique({
    where: { id: planId },
  });
  if (!plan) throw new Error("Plan not found");

  const isLifetime = billingPeriod === "lifetime" || (plan.slug || "").toLowerCase() === "lifetime";
  const resolvedPeriod: "monthly" | "annual" | "lifetime" = isLifetime ? "lifetime" : billingPeriod;
  let renewsAt: Date | null = null;
  if (!isLifetime) {
    renewsAt = new Date();
    renewsAt.setMonth(renewsAt.getMonth() + (resolvedPeriod === "annual" ? 12 : 1));
  }

  // Cancel any active subscriptions
  await prisma.subscription.updateMany({
    where: { userId: user.id, status: "active" },
    data: { status: "canceled", canceledAt: new Date() },
  });

  const sub = await prisma.subscription.create({
    data: {
      userId: user.id,
      planId,
      status: "active",
      billingPeriod: resolvedPeriod,
      mode: "test",
      renewsAt,
    },
  });

  await prisma.payment.create({
    data: {
      userId: user.id,
      subscriptionId: sub.id,
      amount: isLifetime ? 99000 : resolvedPeriod === "annual" ? plan.priceAnnual : plan.priceMonthly,
      currency: "NGN",
      status: "test_success",
      provider: "mock",
      idempotencyKey: `mock:${user.id}:${planId}:${resolvedPeriod}:${Date.now()}`,
    },
  });

  revalidatePath("/workspace");
  return { plan, mode: "test" as const, renewsAt };
}

export async function initializePaystack(input: {
  planId?: number;
  planSlug?: string;
  billingPeriod: "monthly" | "annual" | "lifetime";
  callbackUrl: string;
  clientToken?: string;
}): Promise<{
  success: boolean;
  authorization_url?: string;
  access_code?: string;
  reference?: string;
  error?: string;
  needLogin?: boolean;
}> {
  try {
    const user = await getCurrentUser(input.clientToken);
    if (!user) {
      return {
        success: false,
        needLogin: true,
        error: "Please sign in to your account before upgrading your membership.",
      };
    }

    const userEmail = (user.email || "").trim().toLowerCase();
    if (!userEmail || !userEmail.includes("@")) {
      return {
        success: false,
        error: "A valid email address on your member profile is required for Paystack checkout.",
      };
    }

    const requestedSlug = (input.planSlug || "").toLowerCase();
    let plan = null;

    try {
      // 1. Identify intent by requested slug first (prevents any plan ID collision)
      if (requestedSlug === "lifetime" || input.billingPeriod === "lifetime") {
        plan = await prisma.membershipPlan.findFirst({
          where: { slug: "lifetime", active: true },
        });
        if (!plan) {
          plan = await prisma.membershipPlan.findFirst({
            where: { slug: "lifetime" },
          });
        }
      } else if (requestedSlug === "pro" || requestedSlug === "core") {
        plan = await prisma.membershipPlan.findFirst({
          where: { slug: { in: ["pro", "core"] }, active: true },
        });
        if (!plan) {
          plan = await prisma.membershipPlan.findFirst({
            where: { slug: { in: ["pro", "core"] } },
          });
        }
      } else if (requestedSlug === "standard") {
        plan = await prisma.membershipPlan.findFirst({
          where: { slug: "standard", active: true },
        });
        if (!plan) {
          plan = await prisma.membershipPlan.findFirst({
            where: { slug: "standard" },
          });
        }
      }

      // 2. If not found by slug, look up by planId
      if (!plan && input.planId) {
        plan = await prisma.membershipPlan.findUnique({
          where: { id: input.planId },
        });
      }

      // 3. Fallbacks if still not found
      if (!plan) {
        if (input.planId === 4 || requestedSlug.includes("lifetime") || input.billingPeriod === "lifetime") {
          plan = await prisma.membershipPlan.findFirst({
            where: { slug: "lifetime" },
          });
        } else if (input.planId === 3 || requestedSlug.includes("pro") || requestedSlug.includes("core")) {
          plan = await prisma.membershipPlan.findFirst({
            where: { slug: { in: ["pro", "core"] } },
          });
        } else {
          plan = await prisma.membershipPlan.findFirst({
            where: { slug: "standard" },
          });
        }
      }
    } catch (dbErr: any) {
      console.warn("[Paystack] Plan query notice (will resolve via plan fallback):", dbErr?.message);
    }

    // Determine whether this checkout is for LIFETIME, PRO, or STANDARD
    const finalSlug = (plan?.slug || requestedSlug || "").toLowerCase();
    const isLifetime =
      finalSlug === "lifetime" ||
      requestedSlug === "lifetime" ||
      input.billingPeriod === "lifetime" ||
      input.planId === 4;
    const isPro =
      !isLifetime &&
      (finalSlug === "pro" ||
        finalSlug === "core" ||
        requestedSlug === "pro" ||
        requestedSlug === "core" ||
        input.planId === 3);

    if (!plan) {
      // Create plan record in database if missing
      try {
        plan = await prisma.membershipPlan.create({
          data: isLifetime
            ? {
                slug: "lifetime",
                name: "Lifetime",
                subtitle: "Pay once for life. Full unlimited access to every feature forever.",
                priceMonthly: 99000,
                priceAnnual: 99000,
                entitlements: JSON.stringify([
                  "Everything in Pro tier — unlocked for life",
                  "One-time ₦99,000 payment with zero renewals",
                  "All AI learning courses, workshops & certifications",
                  "Full utility machine & community pool opportunities",
                  "Priority partner perks & Grand Champion eligibility",
                ]),
                accent: "amber",
                featured: true,
                active: true,
                isStarter: true,
              }
            : isPro
            ? {
                slug: "core",
                name: "Pro",
                subtitle: "The practical path from ideas to systems.",
                priceMonthly: 3750,
                priceAnnual: 37500,
                entitlements: JSON.stringify([
                  "Everything in Standard tier",
                  "Core AI learning library & advanced classes",
                  "Live workshops & mastermind sessions",
                  "Business growth challenges",
                  "Utility machine co-ownership opportunities",
                  "Grand Champion podium & leaderboard eligibility",
                ]),
                accent: "blue",
                featured: true,
                active: true,
                isStarter: true,
              }
            : {
                slug: "standard",
                name: "Standard",
                subtitle: "A focused starting point for curious builders.",
                priceMonthly: 1700,
                priceAnnual: 17000,
                entitlements: JSON.stringify([
                  "Selected technology insights",
                  "Community announcements",
                  "Free starter classes",
                  "Basic member profile",
                  "Utility machine co-ownership opportunities",
                  "1.80% monthly commission on direct referrals for 12 months",
                ]),
                accent: "emerald",
                featured: false,
                active: true,
                isStarter: true,
              },
        });
      } catch {
        plan = {
          id: isLifetime ? 4 : isPro ? 3 : 2,
          slug: isLifetime ? "lifetime" : isPro ? "core" : "standard",
          name: isLifetime ? "Lifetime" : isPro ? "Pro" : "Standard",
          priceMonthly: isLifetime ? 99000 : isPro ? 3750 : 1700,
          priceAnnual: isLifetime ? 99000 : isPro ? 37500 : 17000,
          active: true,
        } as any;
      }
    }

    // STRICT PRICING ENFORCEMENT:
    // Lifetime is ALWAYS ₦99,000 one-time.
    // Pro is ALWAYS ₦3,750 monthly / ₦37,500 annual.
    // Standard is ALWAYS ₦1,700 monthly / ₦17,000 annual.
    if (isLifetime) {
      plan.name = "Lifetime";
      plan.priceMonthly = 99000;
      plan.priceAnnual = 99000;
    } else if (isPro) {
      plan.name = "Pro";
      plan.priceMonthly = 3750;
      plan.priceAnnual = 37500;
    } else {
      plan.name = "Standard";
      plan.priceMonthly = 1700;
      plan.priceAnnual = 17000;
    }

    const resolvedBillingPeriod: "monthly" | "annual" | "lifetime" = isLifetime ? "lifetime" : input.billingPeriod;
    const planCost = isLifetime ? 99000 : resolvedBillingPeriod === "annual" ? plan.priceAnnual : plan.priceMonthly;
    const reference = `rox_${user.id}_${plan.id}_${Date.now()}`;
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();

    if (!secretKey) {
      // Graceful fallback mock payment flow with saved card simulation and invoice
      try {
        await handleSuccessfulPlanPayment({
          userId: user.id,
          planId: plan.id,
          billingPeriod: resolvedBillingPeriod,
          reference,
          amount: planCost,
          authorization: {
            authorization_code: `AUTH_mock_${Date.now()}`,
            last4: "4081",
            exp_month: "12",
            exp_year: "2030",
            card_type: "visa",
            bank: "Test Bank",
            brand: "visa",
            reusable: true,
          },
        });
      } catch (mockErr: any) {
        console.error("[Paystack Mock Payment] Payment record error:", mockErr);
      }

      return {
        success: true,
        authorization_url: `${input.callbackUrl}?status=test_success&ref=${reference}`,
        access_code: "mock_access_code",
        reference,
      };
    }

    const amountInKobo = Math.round(planCost * 100);
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: userEmail,
        amount: amountInKobo,
        currency: "NGN",
        reference,
        callback_url: input.callbackUrl,
        metadata: {
          userId: user.id,
          planId: plan.id,
          planSlug: isLifetime ? "lifetime" : isPro ? "pro" : "standard",
          billingPeriod: resolvedBillingPeriod,
        },
      }),
    });

    const body = (await response.json()) as any;
    if (!response.ok || !body.status || !body.data?.authorization_url) {
      console.error("[Paystack] Initialization rejected:", body);
      return {
        success: false,
        error: body?.message || "Paystack could not initialize transaction. Please check your Paystack API key.",
      };
    }

    return {
      success: true,
      authorization_url: body.data.authorization_url,
      access_code: body.data.access_code,
      reference,
    };
  } catch (err: any) {
    console.error("[Paystack] Unexpected initialization failure:", err);
    return {
      success: false,
      error: err?.message || "An unexpected error occurred while connecting to Paystack.",
    };
  }
}

export async function initializeMachinePledge(input: {
  pledgeId: number;
  callbackUrl: string;
}): Promise<{
  success: boolean;
  authorization_url?: string;
  access_code?: string;
  reference?: string;
  error?: string;
  needLogin?: boolean;
}> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        success: false,
        needLogin: true,
        error: "Please sign in to your account before making a pledge payment.",
      };
    }

    if (!user.email) {
      return {
        success: false,
        error: "A member email is required for Paystack checkout.",
      };
    }

    const pledge = await prisma.opportunityPledge.findFirst({
      where: { id: input.pledgeId, userId: user.id },
      include: { opportunity: true },
    });

    if (!pledge || pledge.pledgedAmount <= 0) {
      return {
        success: false,
        error: "Add a valid pledge amount before starting payment.",
      };
    }

    const reference = `rox_machine_${pledge.id}_${Date.now()}`;
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();

    if (!secretKey) {
      try {
        await prisma.opportunityPledge.update({
          where: { id: pledge.id },
          data: {
            paymentStatus: "paid",
            paymentReference: reference,
            paidAmount: pledge.pledgedAmount,
            paidAt: new Date(),
            status: "payment_confirmed",
          },
        });
        await prisma.utilityOpportunity.update({
          where: { id: pledge.opportunityId },
          data: { currentFunding: { increment: pledge.pledgedAmount } },
        });
      } catch (mockErr: any) {
        console.error("[Paystack Mock Pledge] Record error:", mockErr);
      }
      return {
        success: true,
        authorization_url: `${input.callbackUrl}?status=test_success&ref=${reference}`,
        access_code: "mock_access_code",
        reference,
      };
    }

    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(pledge.pledgedAmount * 100),
        currency: "NGN",
        reference,
        callback_url: input.callbackUrl,
        metadata: {
          kind: "machine_pledge",
          pledgeId: pledge.id,
          opportunityId: pledge.opportunity.id,
          userId: user.id,
        },
      }),
    });

    const body = (await response.json()) as any;
    if (!response.ok || !body.status || !body.data?.authorization_url) {
      return {
        success: false,
        error: body?.message || "Paystack could not initialize payment.",
      };
    }

    await prisma.opportunityPledge.update({
      where: { id: pledge.id },
      data: {
        paymentStatus: "pending",
        paymentReference: reference,
      },
    });

    return {
      success: true,
      authorization_url: body.data.authorization_url,
      access_code: body.data.access_code,
      reference,
    };
  } catch (err: any) {
    console.error("[Paystack Pledge] Unexpected error:", err);
    return {
      success: false,
      error: err?.message || "An unexpected error occurred while connecting to Paystack.",
    };
  }
}

export async function verifyPaystack(reference: string) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return { status: "success", reference };
  }

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
    }
  );
  const body = (await response.json()) as any;
  if (!response.ok || !body.status || !body.data) {
    throw new Error(body.message || "Paystack could not verify transaction");
  }

  const data = body.data;
  if (data.status === "success") {
    let targetUserId = Number(data.metadata?.userId);
    let targetPlanId = Number(data.metadata?.planId);
    let billingPeriod = (data.metadata?.billingPeriod || "monthly") as "monthly" | "annual" | "lifetime";
    const metaPlanSlug = (data.metadata?.planSlug || "").toLowerCase();

    // Fallback: If metadata lacks userId, look up customer by email
    if (!targetUserId || isNaN(targetUserId)) {
      const customerEmail = data.customer?.email;
      if (customerEmail) {
        const dbUser = await prisma.user.findFirst({
          where: { email: customerEmail },
        });
        if (dbUser) targetUserId = dbUser.id;
      }
    }

    // Resolve plan by slug / metadata / amount
    if (metaPlanSlug === "lifetime" || billingPeriod === "lifetime") {
      billingPeriod = "lifetime";
      const lifetimePlan = await prisma.membershipPlan.findFirst({
        where: { slug: "lifetime" },
      });
      if (lifetimePlan) targetPlanId = lifetimePlan.id;
    } else if (metaPlanSlug === "pro" || metaPlanSlug === "core") {
      const proPlan = await prisma.membershipPlan.findFirst({
        where: { slug: { in: ["pro", "core"] } },
      });
      if (proPlan) targetPlanId = proPlan.id;
    } else if (metaPlanSlug === "standard") {
      const standardPlan = await prisma.membershipPlan.findFirst({
        where: { slug: "standard" },
      });
      if (standardPlan) targetPlanId = standardPlan.id;
    } else if (!targetPlanId || isNaN(targetPlanId)) {
      const amountNgn = data.amount ? data.amount / 100 : 0;
      if (amountNgn >= 90000) {
        billingPeriod = "lifetime";
        const lifetimePlan = await prisma.membershipPlan.findFirst({
          where: { slug: "lifetime" },
        });
        if (lifetimePlan) targetPlanId = lifetimePlan.id;
      } else if (amountNgn >= 3000) {
        const proPlan = await prisma.membershipPlan.findFirst({
          where: { slug: { in: ["pro", "core"] } },
        });
        if (proPlan) targetPlanId = proPlan.id;
      } else {
        const standardPlan = await prisma.membershipPlan.findFirst({
          where: { slug: "standard" },
        });
        if (standardPlan) targetPlanId = standardPlan.id;
      }
    }

    if (!targetPlanId || isNaN(targetPlanId)) {
      const isLifetime = metaPlanSlug === "lifetime" || billingPeriod === "lifetime" || (data.amount && data.amount >= 9000000);
      const isPro = !isLifetime && (metaPlanSlug === "pro" || metaPlanSlug === "core" || (data.amount && data.amount >= 300000));
      const matchedPlan = await prisma.membershipPlan.findFirst({
        where: { slug: isLifetime ? "lifetime" : isPro ? { in: ["pro", "core"] } : "standard" },
      }).catch(() => null);
      targetPlanId = matchedPlan?.id || (isLifetime ? 4 : isPro ? 3 : 2);
    }

    let planName = "Standard";
    if (targetUserId && targetPlanId) {
      await handleSuccessfulPlanPayment({
        userId: targetUserId,
        planId: targetPlanId,
        billingPeriod,
        reference: data.reference,
        amount: data.amount ? data.amount / 100 : undefined,
        authorization: data.authorization,
      });

      const targetPlan = await prisma.membershipPlan.findUnique({ where: { id: targetPlanId } }).catch(() => null);
      planName =
        targetPlan?.name ||
        (targetPlanId === 4 || metaPlanSlug === "lifetime" || billingPeriod === "lifetime"
          ? "Lifetime"
          : targetPlanId === 3 || metaPlanSlug === "pro" || metaPlanSlug === "core"
          ? "Pro"
          : "Standard");

      // Store in-app notification
      try {
        await prisma.notification.create({
          data: {
            userId: targetUserId,
            title: `Membership Upgraded to ${planName}!`,
            body: `Congratulations! Your payment of ₦${((data.amount || 0) / 100).toLocaleString()} was confirmed. Your ${planName} membership is active.`,
            read: false,
          },
        });
      } catch (err) {
        console.warn("[Paystack Verification] Notification write skipped:", err);
      }
    }

    return {
      status: "success",
      success: true,
      plan: { name: planName, id: targetPlanId },
      data,
    };
  }

  return data;
}

export async function syncLatestPaymentAction() {
  const user = await requireUser();
  if (!user.email) throw new Error("A user email is required to sync Paystack payments.");
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) throw new Error("Paystack secret key is not configured.");

  const response = await fetch(
    `https://api.paystack.co/transaction?customer=${encodeURIComponent(user.email)}&perPage=5`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
    }
  );
  const body = (await response.json()) as any;
  if (!body.status || !body.data) {
    throw new Error(body.message || "Could not query Paystack transactions.");
  }

  const successTx = body.data.find((tx: any) => tx.status === "success");
  if (!successTx) {
    return {
      success: false,
      message: "No successful payment was found on Paystack for your account.",
    };
  }

  await verifyPaystack(successTx.reference);

  const updatedUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { membershipTier: true },
  });

  return {
    success: true,
    reference: successTx.reference,
    amount: successTx.amount / 100,
    tier: updatedUser?.membershipTier,
  };
}

export async function getMemberBillingDetails() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        subscription: null,
        membershipTier: "free",
        savedCards: [],
        invoices: [],
      };
    }

    const subscription = await prisma.subscription.findFirst({
      where: { userId: user.id, status: "active" },
      include: { plan: true },
      orderBy: { id: "desc" },
    });

    const savedCards = await prisma.savedCard.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { id: "desc" }],
    });

    const invoices = await prisma.invoice.findMany({
      where: { userId: user.id },
      orderBy: { id: "desc" },
      take: 10,
    });

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { membershipTier: true, role: true },
    });

    return {
      subscription,
      membershipTier: dbUser?.membershipTier || "free",
      savedCards,
      invoices,
    };
  } catch (err: any) {
    console.error("[Billing Details] Error querying billing details:", err);
    return {
      subscription: null,
      membershipTier: "free",
      savedCards: [],
      invoices: [],
    };
  }
}

export async function unsaveCardAction(cardId: number) {
  const user = await requireUser();
  await unsaveCard(user.id, cardId);
  revalidatePath("/workspace");
  return { success: true };
}

export async function setDefaultCardAction(cardId: number) {
  const user = await requireUser();
  await prisma.savedCard.updateMany({
    where: { userId: user.id },
    data: { isDefault: false },
  });
  await prisma.savedCard.update({
    where: { id: cardId, userId: user.id },
    data: { isDefault: true },
  });
  revalidatePath("/workspace");
  return { success: true };
}

export async function runRecurringBillingNowAction() {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("Admin access required.");
  const results = await processSubscriptionRenewals();
  revalidatePath("/admin");
  revalidatePath("/workspace");
  return results;
}
