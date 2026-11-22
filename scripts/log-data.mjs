import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("=================================================");
  console.log("            TECHPERTY DATABASE REPORT            ");
  console.log("=================================================\n");

  // 1. Membership Plans
  const plans = await prisma.membershipPlan.findMany({
    orderBy: { priceMonthly: "asc" },
  });

  console.log(`📦 MEMBERSHIP PLANS (${plans.length} total):`);
  plans.forEach((p, idx) => {
    let entitlements = [];
    try {
      entitlements = JSON.parse(p.entitlements || "[]");
    } catch {
      entitlements = [p.entitlements];
    }
    console.log(`\n  [Plan ${idx + 1}] ID: ${p.id} | Slug: "${p.slug}" | Name: "${p.name}"`);
    console.log(`    Subtitle:      ${p.subtitle}`);
    console.log(`    Monthly Price: ₦${new Intl.NumberFormat("en-NG").format(p.priceMonthly)}`);
    console.log(`    Annual Price:  ₦${new Intl.NumberFormat("en-NG").format(p.priceAnnual)}`);
    console.log(`    Status:        ${p.active ? "Active" : "Paused"} | Featured: ${p.featured ? "Yes" : "No"}`);
    console.log(`    Entitlements:  ${entitlements.join(", ")}`);
  });

  // 2. Users & Current Plans & Profiles
  const users = await prisma.user.findMany({
    include: {
      profile: true,
      pointsAccount: true,
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: { id: "desc" },
      },
      payments: {
        orderBy: { id: "desc" },
        take: 3,
      },
    },
    orderBy: { id: "asc" },
  });

  console.log("\n-------------------------------------------------");
  console.log(`👥 USERS & CURRENT PLANS (${users.length} total):`);
  users.forEach((u, idx) => {
    const currentSub = u.subscriptions[0];
    const currentPlan = currentSub?.plan;
    console.log(`\n  [User ${idx + 1}] ID: ${u.id} | Name: "${u.name || "N/A"}" | Email: "${u.email || "N/A"}"`);
    console.log(`    Role:             ${u.role.toUpperCase()}`);
    console.log(`    OpenID:           ${u.openId}`);
    console.log(`    Password:         ${u.password ? "[SECURELY HASHED (scrypt)]" : "None"}`);
    console.log(`    Last Signed In:   ${u.lastSignedIn ? u.lastSignedIn.toISOString() : "Never"}`);
    console.log(`    Points Balance:   ${u.pointsAccount?.balance ?? 0} pts (Lifetime: ${u.pointsAccount?.lifetimeEarned ?? 0} pts)`);
    
    if (u.profile) {
      console.log(`    Profile Details:  Location: ${u.profile.location || "N/A"} | Stage: ${u.profile.businessStage || "N/A"}`);
      console.log(`                      Interests: ${u.profile.interests || "N/A"}`);
      console.log(`                      Completion: ${u.profile.completionPct}%`);
    } else {
      console.log(`    Profile Details:  No profile created yet`);
    }

    if (currentSub && currentPlan) {
      console.log(`    Current Plan:     ${currentPlan.name} (₦${currentPlan.priceMonthly}/mo)`);
      console.log(`    Sub Status:       ${currentSub.status.toUpperCase()} | Billing: ${currentSub.billingPeriod} | Started: ${currentSub.startedAt.toISOString().slice(0, 10)}`);
    } else {
      console.log(`    Current Plan:     Free Tier (No active paid subscription)`);
    }

    if (u.payments.length > 0) {
      console.log(`    Recent Payments:  ${u.payments.map(pay => `₦${pay.amount} (${pay.status}) via ${pay.provider}`).join(", ")}`);
    }
  });

  console.log("\n=================================================");
}

main()
  .catch((e) => {
    console.error("Error executing report:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
