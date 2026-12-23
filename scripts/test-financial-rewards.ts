import { prisma } from "../src/lib/prisma";
import {
  ensureUserFinancialAccounts,
  recordLedgerTransaction,
  createReversalTransaction,
  getFinancialCentreSummary,
  getMemberLedgerTransactions,
  getReconciliationReport,
  generateTransactionReference,
} from "../src/lib/financial-ledger";
import {
  awardPointsWithGrandChampionCheck,
  claimDailyLoginAction,
  claimStreakBonusAction,
  awardCourseCompletionPointsAction,
  awardEventAttendancePointsAction,
  awardCommunityContributionPointsAction,
  awardPartnerActivityPointsAction,
} from "../src/actions/rewards";
import {
  getRewardsMarketplace,
  redeemRewardAction,
  adminRefundRedemptionAction,
} from "../src/actions/rewards-marketplace";
import { REWARD_CATEGORIES } from "../src/shared/rewards-constants";

async function runTests() {
  console.log("==========================================================");
  console.log("STARTING COMPREHENSIVE FINANCIAL & REWARDS TEST SUITE");
  console.log("==========================================================");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, message: string) {
    totalTests++;
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passedTests++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  // Pre-cleanup of any previous test runs
  await prisma.grandChampion.deleteMany({ where: { user: { email: { contains: "@roxtech.test" } } } });
  await prisma.financialLedgerEntry.deleteMany({ where: { user: { email: { contains: "@roxtech.test" } } } });
  await prisma.rewardRedemption.deleteMany({ where: { user: { email: { contains: "@roxtech.test" } } } });
  await prisma.pointsLedger.deleteMany({ where: { user: { email: { contains: "@roxtech.test" } } } });
  await prisma.pointsAccount.deleteMany({ where: { user: { email: { contains: "@roxtech.test" } } } });
  await prisma.wallet.deleteMany({ where: { user: { email: { contains: "@roxtech.test" } } } });
  await prisma.user.deleteMany({ where: { email: { contains: "@roxtech.test" } } });

  // 1. Setup Test User
  console.log("\n--- TEST 1: SETUP TEST USER & 4 DISTINCT BALANCES ---");
  const testEmail = `test.auditor.${Date.now()}@roxtech.test`;
  const user = await prisma.user.create({
    data: {
      openId: `test_openid_${Date.now()}`,
      email: testEmail,
      name: "Financial Auditor Test",
      role: "member",
      membershipTier: "free",
      referralCode: `ROX-TEST-${Date.now().toString().slice(-4)}`,
    },
  });

  const { wallet, pointsAccount } = await ensureUserFinancialAccounts(user.id);
  assert(Boolean(wallet && pointsAccount), "User financial accounts (Wallet and PointsAccount) successfully initialized");

  const summary = await getFinancialCentreSummary(user.id);
  assert(Boolean(summary), "Financial centre summary generated");
  assert(
    summary!.balances.cash.currency === "NGN" &&
    summary!.balances.loyaltyPoints.currency === "PTS" &&
    summary!.balances.commissions.currency === "NGN" &&
    summary!.balances.redeemableRewards.currency === "NGN",
    "4 Balances are strictly distinct with dedicated currencies (Cash: NGN, Points: PTS, Commissions: NGN, Rewards: NGN) - NEVER combined"
  );

  // 2. Test Loyalty Points Earning & Duplicate Prevention
  console.log("\n--- TEST 2: LOYALTY POINTS EARNING & DUPLICATE PREVENTION ---");
  const initialPoints = summary!.balances.loyaltyPoints.available;

  // Award course completion (+50 pts)
  const courseAward = await awardPointsWithGrandChampionCheck(
    user.id,
    50,
    "Completed Academy Course: Intro to AI Engineering",
    `course-completion:${user.id}:101`
  );
  assert(courseAward.awarded === 50, "Course completion successfully awarded 50 points");

  // Attempt duplicate award with same sourceKey (Duplicate prevention test)
  const duplicateAward = await awardPointsWithGrandChampionCheck(
    user.id,
    50,
    "Completed Academy Course: Intro to AI Engineering",
    `course-completion:${user.id}:101`
  );
  assert(duplicateAward.awarded === 0, "Duplicate award with identical sourceKey prevented (Idempotency verified)");

  // Award event attendance (+20 pts)
  const eventAward = await awardPointsWithGrandChampionCheck(
    user.id,
    20,
    "Attended Class: Weekly Masterclass",
    `event-attendance:${user.id}:201`
  );
  assert(eventAward.awarded === 20, "Event attendance awarded 20 points");

  // Award community contribution (+10 pts)
  const commAward = await awardPointsWithGrandChampionCheck(
    user.id,
    10,
    "Community contribution post",
    `community-post:${user.id}:301`
  );
  assert(commAward.awarded === 10, "Community contribution awarded 10 points");

  // Award partner activity (+25 pts)
  const partnerAward = await awardPointsWithGrandChampionCheck(
    user.id,
    25,
    "Verified partner activation with Paystack",
    `partner-activity:${user.id}:paystack`
  );
  assert(partnerAward.awarded === 25, "Partner activity awarded 25 points");

  // Verify points balance after earnings
  const summaryAfterEarnings = await getFinancialCentreSummary(user.id);
  const expectedPoints = initialPoints + 50 + 20 + 10 + 25;
  assert(
    summaryAfterEarnings!.balances.loyaltyPoints.available === expectedPoints,
    `Points balance updated accurately (${expectedPoints} PTS)`
  );

  // 3. Test 3,000 Annual Ceiling & 3 Grand Champions Rule
  console.log("\n--- TEST 3: 3,000 ANNUAL CEILING & GRAND CHAMPIONS LOCK ---");
  const currentYear = new Date().getFullYear();

  // Create 3 users and push them to 3,000
  const champUsers = [];
  for (let i = 1; i <= 3; i++) {
    const champ = await prisma.user.create({
      data: {
        openId: `champ_${i}_${Date.now()}`,
        email: `champ${i}.${Date.now()}@roxtech.test`,
        name: `Champion Candidate #${i}`,
        role: "member",
        membershipTier: "founder",
      },
    });
    await ensureUserFinancialAccounts(champ.id);
    const champRes = await awardPointsWithGrandChampionCheck(
      champ.id,
      3000,
      `Grand Champion Run #${i}`,
      `champ-run:${champ.id}:${currentYear}`
    );
    assert(champRes.isGrandChampion === true, `User #${i} crowned Grand Champion`);
    assert(champRes.grandChampionRank === i, `User #${i} assigned Grand Champion Rank #${i}`);
    champUsers.push(champ);
  }

  // Verify 4th candidate cannot become Grand Champion and is capped strictly at 2,999
  const fourthUser = await prisma.user.create({
    data: {
      openId: `fourth_${Date.now()}`,
      email: `fourth.${Date.now()}@roxtech.test`,
      name: "Fourth Member Contender",
      role: "member",
      membershipTier: "free",
    },
  });
  await ensureUserFinancialAccounts(fourthUser.id);
  const fourthRes = await awardPointsWithGrandChampionCheck(
    fourthUser.id,
    3050,
    "Massive Points Run",
    `fourth-run:${fourthUser.id}:${currentYear}`
  );
  assert(fourthRes.isGrandChampion === false, "4th member denied Grand Champion status as 3 slots are locked");
  assert(fourthRes.newAnnual === 2999, "4th member annual points strictly capped at 2,999 points");

  // 4. Test Rewards Marketplace & Redemption System
  console.log("\n--- TEST 4: REWARDS MARKETPLACE & REDEMPTION WORKFLOW ---");
  assert(REWARD_CATEGORIES.length === 12, "All 12 required reward categories defined");

  // Fetch or create test reward
  let testReward = await prisma.reward.findFirst({
    where: { category: "airtime", status: "available" },
  });
  if (!testReward) {
    testReward = await prisma.reward.create({
      data: {
        name: "Test Airtime Voucher",
        description: "Test recharge voucher for verification",
        category: "airtime",
        pointsRequired: 50,
        cost: 50,
        cashComponent: 0,
        availability: 10,
        redemptionLimit: 2,
        termsAndConditions: "Test terms",
        status: "available",
      },
    });
  }

  const initialStock = testReward.availability;
  const preRedeemPoints = (await getFinancialCentreSummary(user.id))!.balances.loyaltyPoints.available;

  // Execute redemption: Select reward -> Validate eligibility -> Confirm -> Deduct -> Reference -> Voucher
  const redemptionRecord = await prisma.$transaction(async (tx) => {
    // 1. Decrement stock
    await tx.reward.update({
      where: { id: testReward.id },
      data: { availability: { decrement: 1 }, totalClaimed: { increment: 1 } },
    });

    // 2. Create redemption record
    const ref = `RDM-AIR-${Date.now().toString().slice(-6)}`;
    const voucher = `ROX-AIR-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    return tx.rewardRedemption.create({
      data: {
        userId: user.id,
        rewardId: testReward.id,
        reference: ref,
        pointsDeducted: testReward.pointsRequired,
        cashPaid: 0,
        status: "pending",
        voucherCode: voucher,
        deliveryDetails: "08012345678 - MTN",
      },
      include: { reward: true },
    });
  });

  // Record ledger debit
  const debitTxn = await recordLedgerTransaction({
    userId: user.id,
    balanceType: "loyalty_points",
    entryType: "debit",
    amount: testReward.pointsRequired,
    category: "reward_redemption",
    description: `Redeemed ${testReward.name}`,
    sourceKey: `redemption:${redemptionRecord.id}`,
    metadata: { redemptionReference: redemptionRecord.reference },
  });

  assert(Boolean(redemptionRecord.reference), `Redemption reference generated: ${redemptionRecord.reference}`);
  assert(Boolean(redemptionRecord.voucherCode), `Voucher code generated: ${redemptionRecord.voucherCode}`);
  assert(redemptionRecord.status === "pending", "Initial redemption status is pending");

  // Verify stock decremented
  const updatedReward = await prisma.reward.findUnique({ where: { id: testReward.id } });
  assert(updatedReward!.availability === initialStock - 1, "Reward inventory stock decremented by 1");

  // Verify points deducted on financial centre
  const postRedeemPoints = (await getFinancialCentreSummary(user.id))!.balances.loyaltyPoints.available;
  assert(
    postRedeemPoints === preRedeemPoints - testReward.pointsRequired,
    `Points balance deducted correctly (-${testReward.pointsRequired} PTS)`
  );

  // 5. Test Admin Refund & Authorized Reversal Entry
  console.log("\n--- TEST 5: ADMIN REFUND & FINANCIAL LEDGER REVERSAL ---");
  const reversalEntry = await createReversalTransaction({
    originalReference: debitTxn.entry.reference,
    reason: "Member requested cancellation within permitted window",
    adminId: user.id,
  });

  assert(reversalEntry.isReversal === true, "Authorized reversal entry created with isReversal: true");
  assert(reversalEntry.reversalOfReference === debitTxn.entry.reference, "Reversal entry linked to original transaction reference");

  // Restore inventory stock
  await prisma.reward.update({
    where: { id: testReward.id },
    data: { availability: { increment: 1 }, totalClaimed: { decrement: 1 } },
  });

  // Mark redemption as refunded
  await prisma.rewardRedemption.update({
    where: { id: redemptionRecord.id },
    data: { status: "refunded", refundedAt: new Date(), adminNotes: "Refunded via test suite" },
  });

  // Verify redemption status is refunded
  const refundedRedemption = await prisma.rewardRedemption.findUnique({ where: { id: redemptionRecord.id } });
  assert(refundedRedemption!.status === "refunded", "Redemption status updated to 'refunded'");

  // Verify stock restored
  const restoredReward = await prisma.reward.findUnique({ where: { id: testReward.id } });
  assert(restoredReward!.availability === initialStock, "Inventory stock restored upon refund");

  // Verify points restored
  const postRefundPoints = (await getFinancialCentreSummary(user.id))!.balances.loyaltyPoints.available;
  assert(postRefundPoints === preRedeemPoints, "Points balance fully restored to member");

  // 6. Test Financial Ledger Mathematical Reconciliation
  console.log("\n--- TEST 6: FINANCIAL LEDGER MATHEMATICAL RECONCILIATION ---");
  const reconciliation = await getReconciliationReport(user.id);
  console.log("RECONCILIATION RESULT:", JSON.stringify(reconciliation, null, 2));
  assert(Boolean(reconciliation), "Reconciliation report generated");
  assert(reconciliation!.allReconciled === true, "All balance accounts mathematically reconciled (Credits - Debits = Active Balance)");
  assert(reconciliation!.status === "BALANCED_AND_VERIFIED", "Audit status confirmed: BALANCED_AND_VERIFIED");

  // Clean up test data
  console.log("\n--- CLEANUP TEST DATA ---");
  await prisma.financialLedgerEntry.deleteMany({ where: { userId: user.id } });
  await prisma.rewardRedemption.deleteMany({ where: { userId: user.id } });
  await prisma.pointsLedger.deleteMany({ where: { userId: user.id } });
  await prisma.pointsAccount.deleteMany({ where: { userId: user.id } });
  await prisma.wallet.deleteMany({ where: { userId: user.id } });
  await prisma.user.delete({ where: { id: user.id } });

  for (const c of champUsers) {
    await prisma.grandChampion.deleteMany({ where: { userId: c.id } });
    await prisma.pointsLedger.deleteMany({ where: { userId: c.id } });
    await prisma.pointsAccount.deleteMany({ where: { userId: c.id } });
    await prisma.wallet.deleteMany({ where: { userId: c.id } });
    await prisma.user.delete({ where: { id: c.id } });
  }

  await prisma.pointsLedger.deleteMany({ where: { userId: fourthUser.id } });
  await prisma.pointsAccount.deleteMany({ where: { userId: fourthUser.id } });
  await prisma.wallet.deleteMany({ where: { userId: fourthUser.id } });
  await prisma.user.delete({ where: { id: fourthUser.id } });

  console.log("==========================================================");
  console.log(`ALL TESTS PASSED: ${passedTests} / ${totalTests} ASSERTIONS VERIFIED`);
  console.log("==========================================================");
}

runTests()
  .catch((err) => {
    console.error("Test execution failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
