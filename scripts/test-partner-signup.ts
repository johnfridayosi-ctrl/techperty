import { prisma } from "../src/lib/prisma";
import { signUpAsPartner, signInAsPartner } from "../src/actions/partners";

async function testPartnerDirectAuth() {
  console.log("=================================================================");
  console.log("   TECHPERTY / ROX TECH - PARTNER SIGN-UP & SIGN-IN TEST         ");
  console.log("=================================================================\n");

  const testEmail = `merchant_${Date.now()}@testbusiness.com`;
  const testPassword = "SecurePassword123!";

  console.log("[1/3] Testing Direct Partner Sign-Up (signUpAsPartner)...");
  const signupRes = await signUpAsPartner({
    name: "Emeka Okafor",
    email: testEmail,
    password: testPassword,
    businessName: "Lekki Tech Hub Co-Working",
    category: "technology",
    location: "Block 10, Admiralty Way, Lekki",
    city: "Lagos",
    phone: "+234 812 345 6789",
    websiteUrl: "https://lekkitechhub.ng",
    description: "Premium co-working and high-speed fiber internet for tech builders.",
  });

  if (!signupRes.success || !signupRes.partner || !signupRes.user) {
    throw new Error(`Partner sign-up failed: ${signupRes.error}`);
  }

  console.log(`  ✓ Partner Account Created:`);
  console.log(`     - User ID: ${signupRes.user.id} (${signupRes.user.email})`);
  console.log(`     - Partner ID: ${signupRes.partner.id}`);
  console.log(`     - Business Name: ${signupRes.partner.businessName}`);
  console.log(`     - Category: ${signupRes.partner.category}`);
  console.log(`     - Session Token: ${signupRes.token}\n`);

  console.log("[2/3] Testing Partner Sign-In with Valid Credentials (signInAsPartner)...");
  const signinRes = await signInAsPartner({
    email: testEmail,
    password: testPassword,
  });

  if (!signinRes.success || !signinRes.partner) {
    throw new Error(`Partner sign-in failed: ${signinRes.error}`);
  }

  console.log(`  ✓ Partner Sign-In Succeeded:`);
  console.log(`     - Welcome back: ${signinRes.partner.businessName}`);
  console.log(`     - Verified User: ${signinRes.user?.name} (${signinRes.user?.email})\n`);

  console.log("[3/3] Testing Partner Sign-In with Incorrect Password (Security Check)...");
  const badSigninRes = await signInAsPartner({
    email: testEmail,
    password: "WrongPassword999",
  });

  if (badSigninRes.success) {
    throw new Error("Security failure: Sign in succeeded with invalid password!");
  }
  console.log(`  ✓ Security check passed: Incorrect password correctly rejected (${badSigninRes.error})\n`);

  console.log("=================================================================");
  console.log("   PARTNER SIGN-UP & SIGN-IN TESTS PASSED (100% SUCCESS)         ");
  console.log("=================================================================\n");
}

testPartnerDirectAuth()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
