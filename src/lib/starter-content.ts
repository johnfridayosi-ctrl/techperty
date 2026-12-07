import { prisma } from "./prisma";
import { hashPassword } from "./auth-crypto";

let starterSeedPromise: Promise<void> | null = null;

function calendarDate(value: Date) {
  return value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function buildGoogleCalendarUrl(input: {
  title: string;
  description: string;
  startsAt: Date;
  durationMinutes: number;
  location?: string | null;
}) {
  const end = new Date(input.startsAt.getTime() + input.durationMinutes * 60_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${calendarDate(input.startsAt)}/${calendarDate(end)}`,
    details: input.description,
  });
  if (input.location) params.set("location", input.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function withClassCalendarLink<
  T extends {
    title: string;
    description: string;
    startsAt: Date;
    durationMinutes: number;
    location?: string | null;
    calendarEventUrl?: string | null;
  }
>(item: T) {
  return {
    ...item,
    calendarEventUrl: item.calendarEventUrl || buildGoogleCalendarUrl(item),
  };
}

export function deriveVideoThumbnail(videoUrl?: string | null, thumbnailUrl?: string | null) {
  if (thumbnailUrl?.trim()) return thumbnailUrl.trim();
  if (!videoUrl?.trim()) return null;
  try {
    const url = new URL(videoUrl.trim());
    if (url.hostname === "youtu.be" || url.hostname.endsWith("youtube.com")) {
      const id =
        url.hostname === "youtu.be"
          ? url.pathname.slice(1)
          : url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
    }
    if (url.hostname.endsWith("vimeo.com")) {
      return null;
    }
  } catch {
    return null;
  }
  return null;
}

export async function ensureStarterContent() {
  if (starterSeedPromise) return starterSeedPromise;

  starterSeedPromise = (async () => {
    try {
      // Ensure default admin user exists if configured in environment
      const adminEmail = process.env.ADMIN_EMAIL;
      const initialAdminPassword = process.env.ADMIN_INITIAL_PASSWORD;
      if (adminEmail && initialAdminPassword) {
        const existingAdmin = await prisma.user.findFirst({
          where: { email: adminEmail },
        });
        if (!existingAdmin) {
          const adminUser = await prisma.user.create({
            data: {
              openId: `admin_${adminEmail.split("@")[0]}`,
              email: adminEmail,
              name: process.env.ADMIN_NAME || "Administrator",
              password: hashPassword(initialAdminPassword),
              role: "admin",
              lastSignedIn: new Date(),
            },
          });
          await prisma.profile.create({
            data: {
              userId: adminUser.id,
              fullName: process.env.ADMIN_NAME || "Administrator",
              location: "Nigeria",
              interests: "Admin, Technology, Business Growth",
              businessStage: "Established",
              completionPct: 100,
            },
          });
          await prisma.pointsAccount.create({
            data: {
              userId: adminUser.id,
              balance: 2500,
              lifetimeEarned: 2500,
            },
          });
        }
      }

      const planCount = await prisma.membershipPlan.count();
      if (planCount === 0) {
        await prisma.membershipPlan.createMany({
          data: [
            {
              slug: "free",
              name: "Free",
              subtitle: "A simple starting point for curious builders.",
              priceMonthly: 0,
              priceAnnual: 0,
              entitlements: JSON.stringify([
                "Community announcements",
                "Selected technology insights",
                "Public starter content",
                "Basic member profile",
              ]),
              accent: "slate",
              featured: false,
              isStarter: true,
            },
            {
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
              ]),
              accent: "slate",
              featured: false,
              isStarter: true,
            },
            {
              slug: "core",
              name: "Pro",
              subtitle: "The practical path from ideas to systems.",
              priceMonthly: 3750,
              priceAnnual: 37500,
              entitlements: JSON.stringify([
                "Everything in Explorer",
                "Core AI learning library",
                "Live workshops",
                "Business growth challenges",
                "Utility machine co-ownership opportunities",
              ]),
              accent: "blue",
              featured: true,
              isStarter: true,
            },
            {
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
              isStarter: true,
            },
          ],
        });
      }

      // Ensure Standard plan pricing is always maintained at 1,700 monthly (17,000 annual)
      await prisma.membershipPlan.updateMany({
        where: { slug: "standard" },
        data: {
          name: "Standard",
          priceMonthly: 1700,
          priceAnnual: 17000,
        },
      });

      // Ensure Pro plan pricing is always maintained at 3,750 monthly (37,500 annual)
      await prisma.membershipPlan.updateMany({
        where: { OR: [{ slug: { in: ["pro", "core"] } }, { name: "Pro" }] },
        data: {
          name: "Pro",
          priceMonthly: 3750,
          priceAnnual: 37500,
        },
      });

      // Ensure Lifetime plan pricing is always maintained at 99,000 one-time
      await prisma.membershipPlan.updateMany({
        where: { OR: [{ slug: "lifetime" }, { name: "Lifetime" }] },
        data: {
          name: "Lifetime",
          priceMonthly: 99000,
          priceAnnual: 99000,
          entitlements: JSON.stringify([
            "Everything in Pro tier — unlocked for life",
            "One-time ₦99,000 payment with zero renewals",
            "All AI learning courses, workshops & certifications",
            "Full utility machine & community pool opportunities",
            "Priority partner perks & Grand Champion eligibility",
          ]),
        },
      });

      const courseCount = await prisma.course.count();
      if (courseCount === 0) {
        const starterCourses = [
          {
            slug: "ai-tools-business-owners",
            title: "AI Tools Every Business Owner Should Know",
            category: "AI for Business",
            description:
              "A practical orientation to the AI tools that can help a small team think, market, and operate with more leverage.",
            level: "Beginner",
            durationMinutes: 55,
            lessonsCount: 4,
            isStarter: true,
          },
          {
            slug: "smarter-business-automation",
            title: "Build a Smarter Business With Automation",
            category: "Business Growth",
            description:
              "Map repetitive work, choose sensible automations, and design an operating rhythm your team can actually maintain.",
            level: "Beginner",
            durationMinutes: 75,
            lessonsCount: 5,
            isStarter: true,
          },
          {
            slug: "research-adopt-technology",
            title: "How to Research and Adopt New Technology",
            category: "New Technologies",
            description:
              "A repeatable research framework for separating useful tools from noise and implementing change responsibly.",
            level: "Intermediate",
            durationMinutes: 60,
            lessonsCount: 4,
            isStarter: true,
          },
          {
            slug: "digital-systems-growing-business",
            title: "Digital Systems for Growing Businesses",
            category: "Practical Technology Classes",
            description:
              "Build a simple digital backbone for customer records, follow-up, reporting, and decision-making.",
            level: "Intermediate",
            durationMinutes: 90,
            lessonsCount: 6,
            isStarter: true,
          },
          {
            slug: "intro-utility-machines",
            title: "Introduction to Utility Machines",
            category: "Starter courses",
            description:
              "Understand how utility machine opportunities are researched, structured, operated, and disclosed before you express interest.",
            level: "Beginner",
            durationMinutes: 45,
            lessonsCount: 3,
            isStarter: true,
          },
          {
            slug: "practical-ai-sales-marketing",
            title: "Practical AI for Sales and Marketing",
            category: "AI for Business",
            description:
              "Use AI to sharpen customer research, content workflows, and sales follow-up without losing your voice.",
            level: "Intermediate",
            durationMinutes: 80,
            lessonsCount: 5,
            isStarter: true,
          },
        ];

        for (const c of starterCourses) {
          const created = await prisma.course.create({ data: c });
          await prisma.lesson.createMany({
            data: [
              {
                courseId: created.id,
                title: "Start with the business problem",
                description:
                  "Define the workflow or decision you want to improve before choosing a tool.",
                orderIndex: 1,
                durationMinutes: 12,
              },
              {
                courseId: created.id,
                title: "Choose a responsible first experiment",
                description:
                  "Set a small success measure and a clear review point for your experiment.",
                orderIndex: 2,
                durationMinutes: 15,
              },
              {
                courseId: created.id,
                title: "Build the habit into your week",
                description: "Turn a useful idea into a repeatable operating rhythm.",
                orderIndex: 3,
                durationMinutes: 15,
              },
              {
                courseId: created.id,
                title: "Reflect and share the learning",
                description: "Capture what worked, what did not, and what you will do next.",
                orderIndex: 4,
                durationMinutes: 13,
              },
            ],
          });
        }
      }

      // Ensure all courses have lesson topics with video links
      const allExistingCourses = await prisma.course.findMany({
        include: { lessons: true },
      });

      for (const crs of allExistingCourses) {
        if (!crs.videoUrl) {
          const defaultCourseVideo = crs.id % 2 === 1 
            ? "https://www.youtube.com/watch?v=2eWuYf-aZE4" 
            : "https://www.youtube.com/watch?v=7Pq-S557XQU";
          await prisma.course.update({
            where: { id: crs.id },
            data: {
              videoUrl: defaultCourseVideo,
              thumbnailUrl: deriveVideoThumbnail(defaultCourseVideo, crs.thumbnailUrl),
            },
          });
        }

        if (!crs.lessons || crs.lessons.length === 0) {
          const sampleTopics = crs.slug.includes("automation")
            ? [
                {
                  title: "1. Mapping Repetitive Work in Your Operations",
                  description: "Identify high-friction, repetitive processes before choosing an automation tool.",
                  orderIndex: 1,
                  durationMinutes: 12,
                  videoUrl: "https://www.youtube.com/watch?v=7Pq-S557XQU",
                },
                {
                  title: "2. Setting Up Triggers, Actions & Connected Tools",
                  description: "Step-by-step connection of webhooks and everyday business applications.",
                  orderIndex: 2,
                  durationMinutes: 16,
                  videoUrl: "https://www.youtube.com/watch?v=1bUtwZ1p6o8",
                },
                {
                  title: "3. Error Handling and System Reliability",
                  description: "Keep your automations running quietly without broken handoffs or missed alerts.",
                  orderIndex: 3,
                  durationMinutes: 14,
                  videoUrl: "https://www.youtube.com/watch?v=p4vA4Y0_Nhs",
                },
                {
                  title: "4. Building a Repeatable Weekly Rhythm",
                  description: "Review outcomes, train your team, and scale compound efficiencies.",
                  orderIndex: 4,
                  durationMinutes: 15,
                  videoUrl: "https://www.youtube.com/watch?v=vVj4u_3n4iA",
                },
              ]
            : [
                {
                  title: "1. Core Principles of Practical AI for Businesses",
                  description: "Understand the core concepts, common traps, and opportunities before selecting tools.",
                  orderIndex: 1,
                  durationMinutes: 14,
                  videoUrl: "https://www.youtube.com/watch?v=2eWuYf-aZE4",
                },
                {
                  title: "2. Choosing the Right AI Tools for Your Workflow",
                  description: "Evaluating models, capabilities, and daily business use-cases for small teams.",
                  orderIndex: 2,
                  durationMinutes: 18,
                  videoUrl: "https://www.youtube.com/watch?v=zjkBMFhNj_g",
                },
                {
                  title: "3. Effective Prompting & Delegation to AI",
                  description: "Turn broad ideas into accurate, reproducible drafts, analyses, and code.",
                  orderIndex: 3,
                  durationMinutes: 15,
                  videoUrl: "https://www.youtube.com/watch?v=jC4v5AS4RIM",
                },
                {
                  title: "4. Responsible Adoption, Ethics & Safe Guardrails",
                  description: "Protect client data, maintain quality standards, and avoid hallucinations.",
                  orderIndex: 4,
                  durationMinutes: 12,
                  videoUrl: "https://www.youtube.com/watch?v=reUZRyHEXHM",
                },
              ];

          for (const top of sampleTopics) {
            await prisma.lesson.create({
              data: {
                courseId: crs.id,
                title: top.title,
                description: top.description,
                orderIndex: top.orderIndex,
                durationMinutes: top.durationMinutes,
                videoUrl: top.videoUrl,
              },
            });
          }

          await prisma.course.update({
            where: { id: crs.id },
            data: { lessonsCount: sampleTopics.length },
          });
        }
      }

      const classCount = await prisma.class.count();
      if (classCount === 0) {
        await prisma.class.createMany({
          data: [
            {
              title: "AI Workflow Lab: From Idea to First Automation",
              description:
                "Bring one repetitive business process and leave with a practical automation map.",
              instructor: "Rox Learning Team",
              startsAt: new Date("2026-10-01T17:00:00Z"),
              durationMinutes: 75,
              capacity: 30,
              eligibility: "Explorer and above",
              format: "Virtual",
              status: "scheduled",
              isStarter: true,
            },
            {
              title: "Research Clinic: Choosing New Technology With Confidence",
              description:
                "A working session for evaluating new technology without chasing every shiny object.",
              instructor: "Rox Research Circle",
              startsAt: new Date("2026-10-08T16:00:00Z"),
              durationMinutes: 60,
              capacity: 24,
              eligibility: "Builder and above",
              format: "Virtual",
              status: "scheduled",
              isStarter: true,
            },
            {
              title: "Techperty Community Office Hours",
              description:
                "Ask questions about your business systems, learning path, and next practical step.",
              instructor: "Rox Technologies Limited",
              startsAt: new Date("2026-10-15T15:00:00Z"),
              durationMinutes: 45,
              capacity: 50,
              eligibility: "All members",
              format: "Virtual",
              status: "scheduled",
              isStarter: true,
            },
          ],
        });
      }

      const postCount = await prisma.post.count();
      if (postCount === 0) {
        await prisma.post.createMany({
          data: [
            {
              title: "Welcome to Techperty",
              body: "Start with one real business problem. Observe it, research it, build a small improvement, then share what you learned. This community grows through useful work, not noise.",
              channel: "Techperty Announcements",
              kind: "announcement",
              isOfficial: true,
              isStarter: true,
              likesCount: 12,
              commentsCount: 4,
            },
            {
              title: "What is one workflow you would love to simplify?",
              body: "Share a repetitive task in your business or work. The community can help you frame a sensible first experiment.",
              channel: "AI & Automation",
              kind: "question",
              isOfficial: true,
              isStarter: true,
              likesCount: 8,
              commentsCount: 6,
            },
            {
              title: "A simple technology research habit",
              body: "Before adopting a new tool, write the job it must do, the risk it introduces, and the person who will own the habit after launch.",
              channel: "New Technology Discoveries",
              kind: "insight",
              isOfficial: true,
              isStarter: true,
              likesCount: 15,
              commentsCount: 3,
            },
            {
              title: "Starter thread: building better business records",
              body: "If a customer record is scattered across chats, notebooks, and memory, start by agreeing on one source of truth. Small systems create room for growth.",
              channel: "Business Growth",
              kind: "discussion",
              isOfficial: true,
              isStarter: true,
              likesCount: 9,
              commentsCount: 5,
            },
          ],
        });
      }

      const oppCount = await prisma.utilityOpportunity.count();
      if (oppCount === 0) {
        await prisma.utilityOpportunity.createMany({
          data: [
            {
              name: "Community Laundry Equipment Pilot",
              category: "Laundry equipment",
              status: "open_for_applications",
              location: "Lagos, Nigeria",
              summary:
                "A research-stage pilot exploring a managed laundry service model for a defined local market.",
              description:
                "This starter opportunity is for learning and expression of interest only. Any future participation would require approved documentation, eligibility checks, and a separate agreement.",
              estimatedCost: 18500000,
              requiredFunding: 12000000,
              minParticipation: 250000,
              participationUnits: 48,
              currentFunding: 0,
              ownershipStructure:
                "Illustrative unit structure only; no ownership is created by applying.",
              operatingModel:
                "To be evaluated with a local operator, servicing plan, and transparent reporting.",
              risks:
                "Demand, equipment downtime, servicing, operating execution, legal structure, and funding risk remain open questions.",
              disclosures:
                "Starter demonstration content. Estimates are assumptions, not offers, promises, or guaranteed returns.",
              isStarter: true,
            },
            {
              name: "Small-Scale Packaging Machine Study",
              category: "Packaging machines",
              status: "under_review",
              location: "Ibadan, Nigeria",
              summary:
                "A due-diligence workspace for understanding packaging demand, operators, and machine servicing requirements.",
              description:
                "Members can follow the research process and submit questions. No funding is being accepted through this product.",
              estimatedCost: 9600000,
              requiredFunding: 6500000,
              minParticipation: 150000,
              participationUnits: 40,
              currentFunding: 0,
              ownershipStructure:
                "No ownership claim; research and eligibility workflow only.",
              operatingModel: "Subject to operator, location, and maintenance review.",
              risks: "Market demand and operations are unverified at this stage.",
              disclosures:
                "Starter demonstration content. Not investment advice, an offer, or a solicitation.",
              isStarter: true,
            },
          ],
        });
      }

      const rewardCount = await prisma.reward.count();
      if (rewardCount === 0) {
        await prisma.reward.createMany({
          data: [
            {
              name: "Techperty Learning Resource Pack",
              description:
                "A curated set of practical worksheets for research, automation, and business systems.",
              cost: 120,
              eligibility: "All active members",
              availability: 100,
              status: "available",
              isStarter: true,
            },
            {
              name: "Class Pass Credit",
              description: "A starter discount toward an eligible Rox practical class.",
              cost: 260,
              eligibility: "Builder and above",
              availability: 40,
              status: "available",
              isStarter: true,
            },
            {
              name: "Techperty Premium Workshop Seat",
              description:
                "Apply points toward a seat in a future premium workshop, subject to availability.",
              cost: 500,
              eligibility: "Pro members",
              availability: 20,
              status: "available",
              isStarter: true,
            },
          ],
        });
      }

      const badgeCount = await prisma.badge.count();
      if (badgeCount === 0) {
        await prisma.badge.createMany({
          data: [
            {
              slug: "first-step",
              name: "First Step",
              description: "Completed your first meaningful action in Rox.",
              color: "sky",
            },
            {
              slug: "ai-explorer",
              name: "AI Explorer",
              description: "Started learning how AI can support real work.",
              color: "indigo",
            },
            {
              slug: "business-builder",
              name: "Business Builder",
              description: "Completed a business improvement action.",
              color: "blue",
            },
            {
              slug: "community-contributor",
              name: "Community Contributor",
              description: "Added a useful contribution to the community.",
              color: "navy",
            },
          ],
        });
      }

      const checklistCount = await prisma.checklistItem.count();
      if (checklistCount === 0) {
        await prisma.checklistItem.createMany({
          data: [
            {
              slug: "customer-records",
              title: "Create one source of truth for customer records",
              category: "Operations",
              description:
                "Choose where customer information should live and define the minimum fields.",
            },
            {
              slug: "follow-up-rhythm",
              title: "Set a weekly follow-up rhythm",
              category: "Sales",
              description: "Make follow-up a visible habit instead of a memory task.",
            },
            {
              slug: "content-system",
              title: "Document a repeatable content workflow",
              category: "Marketing",
              description: "Move from one-off inspiration to a lightweight publishing system.",
            },
            {
              slug: "cash-visibility",
              title: "Review a simple cash visibility view",
              category: "Finance",
              description: "Track what is due, what is coming in, and what needs a decision.",
            },
          ],
        });
      }
    } catch (error) {
      console.warn("[Database] ensureStarterContent error:", error);
    } finally {
      starterSeedPromise = null;
    }
  })();

  return starterSeedPromise;
}
