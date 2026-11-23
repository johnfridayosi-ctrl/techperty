"use server";

import { prisma } from "@/lib/prisma";
import { ensureStarterContent, withClassCalendarLink } from "@/lib/starter-content";
import { getCurrentUser } from "@/lib/session";

export async function getPreviewContent() {
  await ensureStarterContent();

  const [plans, courses, classes, posts, opportunities, rewards] = await Promise.all([
    prisma.membershipPlan.findMany({
      where: { active: true },
      orderBy: [{ priceMonthly: "asc" }, { id: "asc" }],
    }),
    prisma.course.findMany({
      where: { published: true },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
        },
      },
      orderBy: { id: "asc" },
    }),
    prisma.class.findMany({
      where: { status: "scheduled" },
      orderBy: { startsAt: "asc" },
    }),
    prisma.post.findMany({
      where: { status: "published" },
      orderBy: [{ isPinned: "desc" }, { lastActivityAt: "desc" }],
      take: 8,
    }),
    prisma.utilityOpportunity.findMany({
      orderBy: { createdAt: "desc" },
    }),
    prisma.reward.findMany({
      where: { status: "available" },
    }),
  ]);

  return {
    plans,
    courses,
    classes: classes.map(withClassCalendarLink),
    posts,
    opportunities,
    rewards,
  };
}

export async function getCourses(category?: string) {
  await ensureStarterContent();
  const user = await getCurrentUser();

  const courses = await prisma.course.findMany({
    where: {
      published: true,
      ...(category && category !== "All" ? { category } : {}),
    },
    include: {
      lessons: {
        orderBy: { orderIndex: "asc" },
      },
      enrollments: user ? { where: { userId: user.id } } : false,
    },
    orderBy: { id: "asc" },
  });

  return courses.map((course) => {
    const enrollment = course.enrollments && course.enrollments.length > 0 ? course.enrollments[0] : null;
    return {
      course,
      enrollment,
    };
  });
}

export async function getCommunityFeed(channel?: string) {
  await ensureStarterContent();

  return prisma.post.findMany({
    where: {
      status: "published",
      ...(channel && channel !== "All discussions" ? { channel } : {}),
    },
    include: {
      author: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: [{ isPinned: "desc" }, { lastActivityAt: "desc" }],
    take: 50,
  });
}

export async function getCommunityThread(postId: number) {
  await ensureStarterContent();

  // Increment view count
  await prisma.post.update({
    where: { id: postId, status: "published" },
    data: { viewCount: { increment: 1 } },
  }).catch(() => null);

  const [post, replies] = await Promise.all([
    prisma.post.findFirst({
      where: { id: postId, status: "published" },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
    prisma.comment.findMany({
      where: { postId, status: "published" },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
      },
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

export async function getOpportunities() {
  await ensureStarterContent();
  const user = await getCurrentUser();

  if (!user) {
    const opps = await prisma.utilityOpportunity.findMany({
      orderBy: { createdAt: "desc" },
    });
    return opps.map((opportunity) => ({
      opportunity,
      application: null,
      pledge: null,
    }));
  }

  const opps = await prisma.utilityOpportunity.findMany({
    include: {
      applications: {
        where: { userId: user.id },
        include: {
          pledge: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return opps.map((opp) => {
    const app = opp.applications[0] ?? null;
    return {
      opportunity: opp,
      application: app,
      pledge: app?.pledge ?? null,
    };
  });
}

export async function getClasses() {
  await ensureStarterContent();
  const rows = await prisma.class.findMany({
    where: { status: "scheduled" },
    orderBy: { startsAt: "asc" },
  });
  return rows.map(withClassCalendarLink);
}
