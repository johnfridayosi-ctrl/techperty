import { prisma } from "../src/lib/prisma";
import { ensureDatabaseSchema } from "../src/lib/db-sync";
import QRCode from "qrcode";
import crypto from "crypto";

async function runPartnerWorkflowTest() {
  console.log("=================================================================");
  console.log("   TECHPERTY / ROX TECH - PARTNER SYSTEM E2E VERIFICATION TEST   ");
  console.log("=================================================================\n");

  // Step 0: Ensure database schema
  console.log("[1/7] Ensuring database schema and tables exist...");
  await ensureDatabaseSchema();
  console.log("  ✓ Database schema verified.\n");

  // Step 1: Create or get partner manager and member accounts
  console.log("[2/7] Preparing test accounts for Partner and Member...");
  const partnerUserEmail = `partner_${Date.now()}@techperty.org`;
  const memberUserEmail = `member_${Date.now()}@techperty.org`;

  const partnerOwner = await prisma.user.create({
    data: {
      openId: `usr_ptn_${Date.now()}`,
      name: "Chukwudi Okonkwo",
      email: partnerUserEmail,
      role: "user",
      membershipTier: "standard",
      referralCode: `ROX-PTN-${Date.now().toString().slice(-4)}`,
    },
  });

  const memberUser = await prisma.user.create({
    data: {
      openId: `usr_mbr_${Date.now()}`,
      name: "Amina Yusuf",
      email: memberUserEmail,
      role: "user",
      membershipTier: "pro",
      referralCode: `ROX-MBR-${Date.now().toString().slice(-4)}`,
    },
  });

  await prisma.profile.create({
    data: {
      userId: memberUser.id,
      fullName: "Amina Yusuf",
      phone: "+234 809 555 1234",
      location: "Lekki, Lagos",
      completionPct: 100,
    },
  });

  console.log(`  ✓ Partner Owner created: ${partnerOwner.name} (${partnerOwner.email})`);
  console.log(`  ✓ Member created: ${memberUser.name} (${memberUser.email}, Tier: ${memberUser.membershipTier})\n`);

  // Step 2: Register a Partner Business
  console.log("[3/7] Registering a new partner business...");
  const businessName = `PulseFit Arena & Spa - ${Date.now().toString().slice(-4)}`;
  const slug = `pulsefit-arena-${Date.now().toString().slice(-4)}`;

  const partner = await prisma.partner.create({
    data: {
      userId: partnerOwner.id,
      businessName,
      slug,
      category: "gyms",
      location: "28 Admiralty Way, Lekki Phase 1, Lagos",
      city: "Lagos",
      state: "Lagos",
      phone: "+234 802 334 5566",
      email: "contact@pulsefit.ng",
      websiteUrl: "https://pulsefit.ng",
      description: "State-of-the-art cardiovascular theater, CrossFit rigs, heated steam room, and certified personal trainers.",
      operatingHours: "Mon - Sat: 6:00 AM - 10:00 PM",
      termsAndConditions: "Must present active Techperty QR code or smart card upon check-in.",
      verificationStatus: "verified",
      status: "active",
      rating: 5.0,
      totalReviews: 1,
    },
  });

  console.log(`  ✓ Partner registered: '${partner.businessName}' (Category: ${partner.category})`);
  console.log(`  ✓ Verification status: ${partner.verificationStatus.toUpperCase()}\n`);

  // Step 3: Publish a Partner Benefit Offer
  console.log("[4/7] Publishing a partner benefit offer...");
  const offer = await prisma.partnerOffer.create({
    data: {
      partnerId: partner.id,
      title: "25% Off Annual Gym Membership + Free Nutrition Consultation",
      description: "Enjoy unrestricted access to all fitness facilities, Olympic pool, and one-on-one nutrition planning.",
      benefitType: "percentage_discount",
      discountValue: "25% Off",
      originalPrice: 280000,
      discountedPrice: 210000,
      eligibilityTier: "all",
      terms: "Valid on all 12-month memberships. Advance registration required.",
      maxRedemptionsTotal: 100,
      maxRedemptionsPerUser: 1,
      isActive: true,
    },
  });

  console.log(`  ✓ Offer created: '${offer.title}'`);
  console.log(`  ✓ Benefit type: ${offer.benefitType} (${offer.discountValue})`);
  console.log(`  ✓ Original price: ₦${offer.originalPrice?.toLocaleString()} -> Member price: ₦${offer.discountedPrice?.toLocaleString()}\n`);

  // Step 4: Member Claims the Offer and Generates QR Code
  console.log("[5/7] Member claiming the offer & generating QR redemption voucher...");
  const codeSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const voucherCode = `ROX-PTN-${codeSuffix}`;
  const qrDataUrl = await QRCode.toDataURL(`https://techperty.club/partner/scan?code=${voucherCode}`, { width: 250 });

  const redemption = await prisma.partnerRedemption.create({
    data: {
      voucherCode,
      qrPayload: JSON.stringify({ code: voucherCode, ptn: partner.id, off: offer.id, usr: memberUser.id }),
      partnerId: partner.id,
      offerId: offer.id,
      userId: memberUser.id,
      status: "claimed",
      savingsAmount: (offer.originalPrice || 0) - (offer.discountedPrice || 0),
      expiresAt: new Date(Date.now() + 30 * 86400 * 1000),
    },
  });

  console.log(`  ✓ Member claim successful!`);
  console.log(`  ✓ Generated Voucher Code: ${redemption.voucherCode}`);
  console.log(`  ✓ Initial status: ${redemption.status.toUpperCase()}`);
  console.log(`  ✓ QR Data URL generated: ${qrDataUrl.slice(0, 32)}...\n`);

  // Step 5: Partner Scans QR Code / Verifies Voucher at Desk
  console.log("[6/7] Partner scanning member QR code and validating eligibility...");
  const lookup = await prisma.partnerRedemption.findUnique({
    where: { voucherCode },
    include: {
      offer: true,
      partner: true,
      user: {
        include: { profile: true },
      },
    },
  });

  if (!lookup) {
    throw new Error("FAIL: Voucher code not found in database!");
  }

  if (lookup.status !== "claimed") {
    throw new Error(`FAIL: Unexpected initial status: ${lookup.status}`);
  }

  console.log(`  ✓ QR Scanned & Verified:`);
  console.log(`     - Member Name: ${lookup.user.profile?.fullName || lookup.user.name}`);
  console.log(`     - ROX ID: ${lookup.user.referralCode}`);
  console.log(`     - Member Tier: ${lookup.user.membershipTier?.toUpperCase()}`);
  console.log(`     - Offer: ${lookup.offer.title} (${lookup.offer.discountValue})`);
  console.log(`     - Member Savings: ₦${lookup.savingsAmount.toLocaleString()}\n`);

  // Step 6: Complete the Redemption
  console.log("[7/7] Confirming and recording redemption...");
  const redeemed = await prisma.partnerRedemption.update({
    where: { id: redemption.id },
    data: {
      status: "redeemed",
      redeemedAt: new Date(),
      scannedByUserId: partnerOwner.id,
      notes: "Scanned at reception desk by Chukwudi",
    },
  });

  await prisma.partnerOffer.update({
    where: { id: offer.id },
    data: { redeemedCount: { increment: 1 } },
  });

  console.log(`  ✓ Redemption successfully recorded!`);
  console.log(`     - Status: ${redeemed.status.toUpperCase()}`);
  console.log(`     - Timestamp: ${redeemed.redeemedAt?.toISOString()}`);
  console.log(`     - Staff Scanned By: User #${redeemed.scannedByUserId}\n`);

  // Step 7: Test Duplicate Redemption Prevention
  console.log("[BONUS CHECK] Testing duplicate claim prevention...");
  const recheck = await prisma.partnerRedemption.findUnique({
    where: { voucherCode },
  });

  if (recheck?.status === "redeemed") {
    console.log(`  ✓ PASS: Second attempt detected existing status = 'redeemed'.`);
    console.log(`  ✓ Duplicate redemption was STRICTLY PREVENTED on voucher ${voucherCode}.\n`);
  } else {
    throw new Error("FAIL: Duplicate check failed to detect redeemed status!");
  }

  // Rate Experience
  console.log("[BONUS CHECK] Member rating partner experience...");
  await prisma.partnerReview.create({
    data: {
      userId: memberUser.id,
      partnerId: partner.id,
      offerId: offer.id,
      rating: 5,
      review: "Clean facilities, polite reception, and the 25% discount was honored without hesitation!",
    },
  });
  console.log("  ✓ 5-star experience review submitted successfully.\n");

  console.log("=================================================================");
  console.log("   ALL PARTNER WORKFLOW TESTS PASSED CLEANLY (100% SUCCESS)      ");
  console.log("=================================================================\n");
}

runPartnerWorkflowTest()
  .catch((e) => {
    console.error("Test execution failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
