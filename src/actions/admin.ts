"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin, getCurrentUser, isAdminUser } from "@/lib/session";
import { ensureStarterContent, buildGoogleCalendarUrl, withClassCalendarLink, deriveVideoThumbnail } from "@/lib/starter-content";
import { extractMentionHandles, mentionHandle } from "@/lib/mentions";
import { validatePdfBase64 } from "@/lib/upload-security";
import { revalidatePath } from "next/cache";

export async function getAdminStats() {
  await ensureStarterContent();
  const user = await getCurrentUser();
  if (!isAdminUser(user)) {
    return {
      members: 0,
      paidMembers: 0,
      courses: 0,
      posts: 0,
      opportunities: 0,
      revenue: 0,
    };
  }

  const [memberCount, paidCount, courseCount, postCount, opportunityCount, paymentSum] =
    await Promise.all([
      prisma.user.count(),
      prisma.subscription.count({ where: { status: "active" } }),
      prisma.course.count(),
      prisma.post.count(),
      prisma.utilityOpportunity.count(),
      prisma.payment.aggregate({
        where: { status: { in: ["success", "test_success"] } },
        _sum: { amount: true },
      }),
    ]);

  return {
    members: memberCount,
    paidMembers: paidCount,
    courses: courseCount,
    posts: postCount,
    opportunities: opportunityCount,
    revenue: paymentSum._sum.amount ?? 0,
  };
}

export async function getAdminManagementData() {
  await ensureStarterContent();
  const user = await getCurrentUser();
  if (!isAdminUser(user)) {
    return {
      courses: [],
      opportunities: [],
      plans: [],
      payments: [],
      community: [],
      classes: [],
      users: [],
    };
  }

  const [courses, opportunities, plans, payments, community, classes] = await Promise.all([
    prisma.course.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
        },
      },
    }),
    prisma.utilityOpportunity.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.membershipPlan.findMany({ orderBy: { id: "asc" } }),
    prisma.payment.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        subscription: {
          include: { plan: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.post.findMany({
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ isPinned: "desc" }, { lastActivityAt: "desc" }],
      take: 100,
    }),
    prisma.class.findMany({ orderBy: { startsAt: "asc" } }),
  ]);

  return {
    courses,
    opportunities,
    plans,
    payments: payments.map((p) => ({
      payment: p,
      user: p.user,
      plan: p.subscription?.plan ?? null,
    })),
    community: community.map((thread) => ({
      thread,
      author: thread.author,
    })),
    classes: classes.map(withClassCalendarLink),
  };
}

export async function adminCreateClass(input: {
  title: string;
  description: string;
  instructor: string;
  startsAt: Date | string;
  durationMinutes: number;
  capacity: number;
  eligibility: string;
  format: string;
  location?: string | null;
  status: string;
}) {
  await requireAdmin();

  const dateObj = new Date(input.startsAt);
  const calendarEventUrl = buildGoogleCalendarUrl({
    title: input.title,
    description: input.description,
    startsAt: dateObj,
    durationMinutes: input.durationMinutes,
    location: input.location,
  });

  const created = await prisma.class.create({
    data: {
      title: input.title,
      description: input.description,
      instructor: input.instructor,
      startsAt: dateObj,
      durationMinutes: input.durationMinutes,
      capacity: input.capacity,
      eligibility: input.eligibility,
      format: input.format,
      location: input.location || null,
      status: input.status,
      calendarEventUrl,
      isStarter: false,
    },
  });

  revalidatePath("/admin");
  return withClassCalendarLink(created);
}

export async function adminUpdateClass(
  id: number,
  data: Partial<{
    title: string;
    description: string;
    instructor: string;
    startsAt: Date | string;
    durationMinutes: number;
    capacity: number;
    eligibility: string;
    format: string;
    location: string | null;
    status: string;
  }>
) {
  await requireAdmin();

  const existing = await prisma.class.findUnique({ where: { id } });
  if (!existing) throw new Error("Class not found");

  const startsAt = data.startsAt ? new Date(data.startsAt) : existing.startsAt;
  const durationMinutes = data.durationMinutes ?? existing.durationMinutes;
  const title = data.title ?? existing.title;
  const description = data.description ?? existing.description;
  const location = data.location !== undefined ? data.location : existing.location;

  const calendarEventUrl = buildGoogleCalendarUrl({
    title,
    description,
    startsAt,
    durationMinutes,
    location,
  });

  const updated = await prisma.class.update({
    where: { id },
    data: {
      ...data,
      startsAt,
      calendarEventUrl,
    },
  });

  revalidatePath("/admin");
  return withClassCalendarLink(updated);
}

export async function adminUploadClassPdf(input: {
  classId: number;
  filename: string;
  contentBase64: string;
}) {
  await requireAdmin();

  const { safeFilename, cleanBase64 } = validatePdfBase64(input.contentBase64, input.filename);

  // Store validated data URI / uploaded URL representation
  const pdfUrl = `data:application/pdf;name=${encodeURIComponent(safeFilename)};base64,${cleanBase64}`;

  const updated = await prisma.class.update({
    where: { id: input.classId },
    data: {
      pdfUrl,
      pdfKey: `classes/${input.classId}/${safeFilename}`,
    },
  });

  revalidatePath("/admin");
  return updated;
}

export async function adminCreateCourse(input: {
  slug: string;
  title: string;
  category: string;
  description: string;
  level: string;
  durationMinutes: number;
  lessonsCount: number;
  published: boolean;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
}) {
  await requireAdmin();

  const videoUrl = input.videoUrl?.trim() || null;
  const thumbnailUrl = deriveVideoThumbnail(videoUrl, input.thumbnailUrl);

  const course = await prisma.course.create({
    data: {
      slug: input.slug,
      title: input.title,
      category: input.category,
      description: input.description,
      level: input.level,
      durationMinutes: input.durationMinutes,
      lessonsCount: input.lessonsCount,
      published: input.published,
      videoUrl,
      thumbnailUrl,
      isStarter: false,
    },
  });

  revalidatePath("/admin");
  return course;
}

export async function adminUpdateCourse(
  id: number,
  data: Partial<{
    title: string;
    category: string;
    description: string;
    level: string;
    durationMinutes: number;
    lessonsCount: number;
    published: boolean;
    videoUrl: string | null;
    thumbnailUrl: string | null;
  }>
) {
  await requireAdmin();

  let media: { videoUrl?: string | null; thumbnailUrl?: string | null } = {};
  if (data.videoUrl !== undefined || data.thumbnailUrl !== undefined) {
    const videoUrl = data.videoUrl?.trim() || null;
    media = {
      videoUrl,
      thumbnailUrl: deriveVideoThumbnail(videoUrl, data.thumbnailUrl),
    };
  }

  const updated = await prisma.course.update({
    where: { id },
    data: {
      ...data,
      ...media,
    },
  });

  revalidatePath("/admin");
  return updated;
}

export async function adminCreateOpportunity(input: {
  name: string;
  category: string;
  location: string;
  summary: string;
  description: string;
  estimatedCost: number;
  requiredFunding: number;
  minParticipation: number;
  participationUnits: number;
  ownershipStructure: string;
  operatingModel: string;
  risks: string;
  disclosures: string;
  status: string;
}) {
  await requireAdmin();

  const opp = await prisma.utilityOpportunity.create({
    data: {
      ...input,
      currentFunding: 0,
      isStarter: false,
    },
  });

  revalidatePath("/admin");
  return opp;
}

export async function adminUpdateOpportunity(
  id: number,
  data: Partial<{
    name: string;
    category: string;
    location: string;
    summary: string;
    description: string;
    estimatedCost: number;
    requiredFunding: number;
    minParticipation: number;
    participationUnits: number;
    ownershipStructure: string;
    operatingModel: string;
    risks: string;
    disclosures: string;
    status: string;
  }>
) {
  await requireAdmin();

  const updated = await prisma.utilityOpportunity.update({
    where: { id },
    data,
  });

  revalidatePath("/admin");
  return updated;
}

export async function adminUpdatePlan(
  id: number,
  data: Partial<{
    name: string;
    subtitle: string;
    priceMonthly: number;
    priceAnnual: number;
    entitlements: string;
    featured: boolean;
    active: boolean;
  }>
) {
  await requireAdmin();

  const updated = await prisma.membershipPlan.update({
    where: { id },
    data,
  });

  revalidatePath("/admin");
  return updated;
}

export async function adminUpdateCommunityThread(
  postId: number,
  data: Partial<{
    title: string;
    body: string;
    channel: string;
    status: string;
    isPinned: boolean;
    isLocked: boolean;
  }>
) {
  await requireAdmin();

  const updated = await prisma.post.update({
    where: { id: postId },
    data: {
      ...data,
      lastActivityAt: new Date(),
    },
  });

  revalidatePath("/admin");
  return updated;
}

export async function adminReplyToCommunityThread(
  postId: number,
  body: string,
  parentCommentId?: number,
  quotedText?: string
) {
  const adminUser = await requireAdmin();

  const comment = await prisma.comment.create({
    data: {
      postId,
      authorId: adminUser.id,
      parentCommentId,
      quotedText: quotedText?.trim().slice(0, 600) || null,
      body,
      status: "published",
    },
  });

  const handles = extractMentionHandles(body);
  if (handles.length > 0) {
    for (const handle of handles) {
      const head = handle.split(/[._-]/)[0] || handle;
      const candidates = await prisma.user.findMany({
        where: {
          id: { not: adminUser.id },
          OR: [{ name: { contains: head } }, { email: { contains: head } }],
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
    where: { id: postId },
    data: {
      commentsCount: { increment: 1 },
      lastActivityAt: new Date(),
    },
  });

  revalidatePath("/admin");
  return true;
}

export async function getAdminMachineManagement(opportunityId: number) {
  await requireAdmin();

  const [opportunity, owners, notes] = await Promise.all([
    prisma.utilityOpportunity.findUnique({ where: { id: opportunityId } }),
    prisma.opportunityApplication.findMany({
      where: { opportunityId },
      include: {
        user: true,
        pledge: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.opportunityManagementNote.findMany({
      where: { opportunityId },
      include: { author: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!opportunity) return null;

  const pledgedAmount = owners.reduce((sum, o) => sum + Number(o.pledge?.pledgedAmount ?? 0), 0);
  const paidAmount = owners
    .filter((o) => o.pledge?.paymentStatus === "paid")
    .reduce((sum, o) => sum + Number(o.pledge?.paidAmount ?? 0), 0);
  const units = owners.reduce((sum, o) => sum + Number(o.pledge?.participationUnits ?? 0), 0);

  return {
    opportunity,
    owners: owners.map((row) => ({
      application: row,
      user: row.user,
      pledge: row.pledge,
    })),
    notes: notes.map((n) => ({ note: n, author: n.author })),
    summary: {
      interested: owners.length,
      pledgedAmount,
      paidAmount,
      units,
      fundingPct:
        opportunity.requiredFunding > 0
          ? Math.min(100, Math.round((paidAmount / opportunity.requiredFunding) * 100))
          : 0,
    },
  };
}

export async function adminUpdateOpportunityOwner(
  pledgeId: number,
  data: Partial<{
    pledgedAmount: number;
    paidAmount: number;
    participationUnits: number;
    status: string;
    paymentStatus: string;
    agreementStatus: string;
    adminNotes: string;
    applicationStatus: string;
  }>
) {
  await requireAdmin();

  const { applicationStatus, ...pledgeInput } = data;
  const updateData: any = { ...pledgeInput, reviewedAt: new Date() };

  if (data.paymentStatus === "paid") {
    updateData.paidAt = new Date();
    if (data.paidAmount === undefined && data.pledgedAmount !== undefined) {
      updateData.paidAmount = data.pledgedAmount;
    }
  }

  const pledge = await prisma.opportunityPledge.update({
    where: { id: pledgeId },
    data: updateData,
  });

  if (applicationStatus) {
    await prisma.opportunityApplication.update({
      where: { id: pledge.applicationId },
      data: { status: applicationStatus },
    });
  }

  revalidatePath("/admin");
  return pledge;
}

export async function adminAddOpportunityNote(opportunityId: number, note: string) {
  const adminUser = await requireAdmin();

  await prisma.opportunityManagementNote.create({
    data: {
      authorId: adminUser.id,
      opportunityId,
      note,
    },
  });

  revalidatePath("/admin");
  return true;
}

export async function getAdminCommunityThread(postId: number) {
  await requireAdmin();

  const [post, replies] = await Promise.all([
    prisma.post.findUnique({
      where: { id: postId },
      include: { author: true },
    }),
    prisma.comment.findMany({
      where: { postId, status: "published" },
      include: { author: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  if (!post) return null;

  return {
    thread: {
      thread: post,
      author: post.author,
    },
    replies: replies.map((reply) => ({
      reply,
      author: reply.author,
    })),
  };
}

export async function adminUpdateLesson(input: {
  id: number;
  data: Partial<{
    title: string;
    description: string;
    videoUrl: string | null;
    durationMinutes: number;
    orderIndex: number;
  }>;
}) {
  await requireAdmin();
  const updated = await prisma.lesson.update({
    where: { id: input.id },
    data: {
      ...(input.data.title !== undefined ? { title: input.data.title.trim() } : {}),
      ...(input.data.description !== undefined ? { description: input.data.description.trim() } : {}),
      ...(input.data.videoUrl !== undefined ? { videoUrl: input.data.videoUrl?.trim() || null } : {}),
      ...(input.data.durationMinutes !== undefined ? { durationMinutes: Number(input.data.durationMinutes) } : {}),
      ...(input.data.orderIndex !== undefined ? { orderIndex: Number(input.data.orderIndex) } : {}),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/workspace");
  return updated;
}

export async function adminCreateLesson(input: {
  courseId: number;
  title: string;
  description?: string;
  videoUrl?: string | null;
  durationMinutes?: number;
  orderIndex?: number;
}) {
  await requireAdmin();
  const lesson = await prisma.lesson.create({
    data: {
      courseId: input.courseId,
      title: input.title.trim(),
      description: input.description?.trim() || "Practical lesson topic",
      videoUrl: input.videoUrl?.trim() || null,
      durationMinutes: input.durationMinutes || 15,
      orderIndex: input.orderIndex || 1,
    },
  });

  const count = await prisma.lesson.count({ where: { courseId: input.courseId } });
  await prisma.course.update({
    where: { id: input.courseId },
    data: { lessonsCount: count },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return lesson;
}

export async function adminDeleteLesson(input: { id: number }) {
  await requireAdmin();
  const lesson = await prisma.lesson.findUnique({ where: { id: input.id } });
  if (!lesson) throw new Error("Lesson not found");

  await prisma.lesson.delete({ where: { id: input.id } });

  const count = await prisma.lesson.count({ where: { courseId: lesson.courseId } });
  await prisma.course.update({
    where: { id: lesson.courseId },
    data: { lessonsCount: count },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return true;
}
