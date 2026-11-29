import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth-crypto";
import {
  requestPasswordResetAction,
  resetPasswordAction,
  requestEmailVerificationAction,
  verifyEmailAction,
} from "@/actions/auth";
import { handleSuccessfulPlanPayment } from "@/lib/paystack";
import { generateQrPayload } from "@/actions/partners";
import { ROLE_PERMISSIONS } from "@/lib/admin-constants";

async function runAuditSuite() {
  console.log("=== TECHPERTY ECOSYSTEM AUDIT TEST SUITE ===");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName} - ${details || ""}`);
      failed++;
    }
  }

  try {
    // 1. Password Hashing & Crypto
    console.log("\n[1] Authentication & Crypto Testing");
    const testPassword = "AuditSecurePassword2026!";
    const hashed = hashPassword(testPassword);
    assert(hashed.startsWith("pbkdf2:sha512:"), "PBKDF2 SHA512 salt & hash format");
    assert(verifyPassword(testPassword, hashed), "Password verification matches true password");
    assert(!verifyPassword("WrongPassword123!", hashed), "Password verification rejects invalid password");

    // 2. Database Connectivity & User Integrity
    console.log("\n[2] Database & Member Records Integrity");
    const userCount = await prisma.user.count();
    assert(userCount >= 0, `Database connected successfully (found ${userCount} existing users)`);

    // Check duplicate emails
    const duplicateEmailCheck = await prisma.$queryRawUnsafe<any[]>(
      "SELECT email, COUNT(*) as cnt FROM users WHERE email IS NOT NULL GROUP BY email HAVING cnt > 1"
    );
    assert(duplicateEmailCheck.length === 0, "Zero duplicate email addresses across user database");

    // Check referral codes exist
    const missingRefCodes = await prisma.$queryRawUnsafe<any[]>(
      "SELECT COUNT(*) as cnt FROM users WHERE referralCode IS NULL OR referralCode = ''"
    );
    assert(Number(missingRefCodes[0]?.cnt || 0) === 0, "100% of members have assigned deterministic Rox IDs / referral codes");

    // 3. Password Recovery & Email Verification Functions
    console.log("\n[3] Password Recovery & Email Verification Flows");
    // Test user for auth recovery
    const auditEmail = `audit_test_${Date.now()}@techperty.test`;
    const tempUser = await prisma.user.create({
      data: {
        openId: `audit_usr_${Date.now()}`,
        name: "Audit Test Member",
        email: auditEmail,
        password: hashPassword("OldPassword123!"),
        role: "user",
        emailVerified: false,
      },
    });

    const resetReq = await requestPasswordResetAction({ email: auditEmail });
    assert(resetReq.success, "Password reset request initiated successfully");

    const updatedUser = await prisma.user.findUnique({ where: { id: tempUser.id } });
    assert(Boolean(updatedUser?.verificationCode), "6-digit OTP code generated and saved to DB");

    const code = updatedUser?.verificationCode!;
    const resetExec = await resetPasswordAction({
      email: auditEmail,
      code,
      newPassword: "NewSecurePassword2026!",
    });
    assert(resetExec.success, "Password reset execution succeeded with valid OTP");

    const userAfterReset = await prisma.user.findUnique({ where: { id: tempUser.id } });
    assert(verifyPassword("NewSecurePassword2026!", userAfterReset?.password || ""), "New password verified in database");
    assert(userAfterReset?.verificationCode === null, "Verification code cleared after successful reset");

    // Email verification
    const emailReq = await requestEmailVerificationAction({ email: auditEmail });
    assert(emailReq.success, "Email verification request initiated");

    const userWithVerifyCode = await prisma.user.findUnique({ where: { id: tempUser.id } });
    const verifyCode = userWithVerifyCode?.verificationCode!;
    const verifyExec = await verifyEmailAction({ email: auditEmail, code: verifyCode });
    assert(verifyExec.success, "Email verification succeeded with valid code");

    const verifiedUser = await prisma.user.findUnique({ where: { id: tempUser.id } });
    assert(Boolean(verifiedUser?.emailVerified), "User status marked as emailVerified = true in database");

    // 4. Paystack Idempotency & Webhook Protection
    console.log("\n[4] Payment & Idempotency Testing");
    const testReference = `audit_ref_${Date.now()}`;
    const testPlan = await prisma.membershipPlan.findFirst();
    if (testPlan) {
      // First processing
      const pay1 = await handleSuccessfulPlanPayment({
        userId: tempUser.id,
        planId: testPlan.id,
        billingPeriod: "monthly",
        reference: testReference,
        amount: 1700,
      });
      assert(pay1.success && !pay1.duplicate, "First payment execution processed cleanly");

      // Duplicate payment with same reference
      const pay2 = await handleSuccessfulPlanPayment({
        userId: tempUser.id,
        planId: testPlan.id,
        billingPeriod: "monthly",
        reference: testReference,
        amount: 1700,
      });
      assert(pay2.success && pay2.duplicate === true, "Duplicate payment webhook gracefully identified & idempotency preserved");
    }

    // 5. Partner QR HMAC Signing & Redemption Protection
    console.log("\n[5] Partner Security & QR Protection");
    const qrPayload = generateQrPayload({
      voucherId: 9999,
      voucherCode: "VCH-AUDIT-TEST",
      partnerId: 1,
      userId: tempUser.id,
    });
    assert(Boolean(qrPayload.token && qrPayload.sig), "HMAC-SHA256 signature generated for Partner QR payload");

    // 6. RBAC Permission Integrity
    console.log("\n[6] Role-Based Access Control (RBAC) Isolation");
    const partnerMgrPerms = ROLE_PERMISSIONS["partner_manager"];
    const commModPerms = ROLE_PERMISSIONS["community_moderator"];
    const financePerms = ROLE_PERMISSIONS["finance_admin"];

    assert(!partnerMgrPerms.includes("financial_records" as any), "Partner Manager strictly blocked from financial records");
    assert(!partnerMgrPerms.includes("wallet_ledger" as any), "Partner Manager strictly blocked from wallet ledger");
    assert(!commModPerms.includes("financial_records" as any), "Community Moderator strictly blocked from financial records");
    assert(financePerms.includes("financial_records" as any), "Finance Admin has access to financial records");

    // Clean up test user
    await prisma.payment.deleteMany({ where: { userId: tempUser.id } });
    await prisma.subscription.deleteMany({ where: { userId: tempUser.id } });
    await prisma.user.delete({ where: { id: tempUser.id } });

    console.log(`\n========================================`);
    console.log(`AUDIT RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err: any) {
    console.error("Audit test error:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runAuditSuite();
