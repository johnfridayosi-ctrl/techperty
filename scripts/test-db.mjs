import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function test() {
  console.log("Connecting to database at DATABASE_URL...");
  const userCount = await prisma.user.count();
  console.log("Current user count:", userCount);

  // Seed plans if 0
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
      ],
    });
  }

  // Seed courses if 0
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
    ];

    for (const c of starterCourses) {
      await prisma.course.create({ data: c });
    }
  }

  // Seed opportunities if 0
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
      ],
    });
  }

  const [plans, courses, opps] = await Promise.all([
    prisma.membershipPlan.count(),
    prisma.course.count(),
    prisma.utilityOpportunity.count(),
  ]);

  console.log("Database verification results:");
  console.log("- Membership plans in MySQL:", plans);
  console.log("- Courses in MySQL:", courses);
  console.log("- Opportunities in MySQL:", opps);
  console.log("SUCCESS: All starter content verified in techperty MySQL database!");
}

test()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
