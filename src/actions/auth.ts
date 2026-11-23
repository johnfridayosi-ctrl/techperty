"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { hashPassword, verifyPassword } from "@/lib/auth-crypto";
import { sendWelcomeEmail } from "@/lib/email";
import { awardPointsWithGrandChampionCheck, ensureUserLoyaltyAccount } from "./rewards";
import { REFERRAL_BONUS_POINTS } from "@shared/rewards";
import { revalidatePath } from "next/cache";

export async function getCurrentUserAction() {
  return getCurrentUser();
}

export async function signUpAction(input: {
  name: string;
  email: string;
  password: string;
  referredByCode?: string;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();

  if (!trimmedName) throw new Error("Name is required");
  if (!normalizedEmail || !normalizedEmail.includes("@")) throw new Error("A valid email is required");
  if (!input.password || input.password.length < 6) throw new Error("Password must be at least 6 characters");

  const existing = await prisma.user.findFirst({
    where: { email: normalizedEmail },
  });

  const isOwner = normalizedEmail === "johnosifriday@gmail.com" || normalizedEmail === "johnfridayosi@gmail.com";

  if (existing) {
    if (!existing.password) {
      // User exists without a password (e.g. created during payment or guest checkout)
      const hashedPassword = hashPassword(input.password);
      const openId = existing.openId || `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const referralCode = existing.referralCode || `ROX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      const user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          name: existing.name || trimmedName,
          password: hashedPassword,
          openId,
          referralCode,
          ...(isOwner ? { role: "admin" } : {}),
          lastSignedIn: new Date(),
        },
      });

      await prisma.profile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          fullName: trimmedName,
          location: "Nigeria",
          interests: "Technology, AI, Business Growth",
          businessStage: "Growing",
          completionPct: 30,
        },
        update: {
          fullName: existing.name || trimmedName,
        },
      });

      await ensureUserLoyaltyAccount(user.id);

      const cookieStore = await cookies();
      cookieStore.set(COOKIE_NAME, user.openId, {
        maxAge: ONE_YEAR_MS / 1000,
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: false,
      });

      revalidatePath("/");
      revalidatePath("/workspace");
      revalidatePath("/admin");

      return {
        id: user.id,
        openId: user.openId,
        name: user.name,
        email: user.email,
        role: user.role,
        referralCode: user.referralCode,
      };
    }

    throw new Error("An account with this email already exists. Please sign in.");
  }

  // Look up referrer if referral code provided
  let referrer = null;
  const rawRef = input.referredByCode?.trim().toUpperCase();
  if (rawRef) {
    referrer = await prisma.user.findUnique({
      where: { referralCode: rawRef },
    });
  }

  const hashedPassword = hashPassword(input.password);
  const openId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const referralCode = `ROX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  const user = await prisma.user.create({
    data: {
      openId,
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: isOwner ? "admin" : "user",
      referralCode,
      referredById: referrer ? referrer.id : null,
      lastSignedIn: new Date(),
    },
  });

  await prisma.profile.create({
    data: {
      userId: user.id,
      fullName: trimmedName,
      location: "Nigeria",
      interests: "Technology, AI, Business Growth",
      businessStage: "Growing",
      completionPct: 30,
    },
  });

  const currentYear = new Date().getFullYear();
  await prisma.pointsAccount.create({
    data: {
      userId: user.id,
      balance: 25,
      lifetimeEarned: 25,
      annualPoints: 25,
      programmeYear: currentYear,
    },
  });

  await prisma.wallet.create({
    data: {
      userId: user.id,
      commissionBalance: 0,
      totalCommissionEarned: 0,
      totalWithdrawn: 0,
      pendingWithdrawal: 0,
    },
  });

  // Track direct referral and award bonus points to referrer
  if (referrer && referrer.id !== user.id) {
    const oneYearLater = new Date();
    oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);

    await prisma.referral.create({
      data: {
        referrerId: referrer.id,
        referredUserId: user.id,
        referralCodeUsed: rawRef!,
        status: "registered",
        commissionEligibleUntil: oneYearLater,
        totalCommissionPaid: 0,
      },
    });

    // Award referrer +50 bonus points
    const bonusKey = `ref-bonus:${referrer.id}:${user.id}`;
    await awardPointsWithGrandChampionCheck(
      referrer.id,
      REFERRAL_BONUS_POINTS,
      `Direct member referral bonus (${trimmedName})`,
      bonusKey
    );

    // Notify referrer
    await prisma.notification.create({
      data: {
        userId: referrer.id,
        title: "🎉 New Referral Registered (+50 Points)!",
        body: `${trimmedName} just joined Rox Community using your referral code ${rawRef}! You earned +50 points and will receive 1.80% monthly commission on their subscription for 12 months.`,
      },
    });
  }

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, user.openId, {
    maxAge: ONE_YEAR_MS / 1000,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  });

  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/admin");

  // Send welcome email via Nodemailer asynchronously
  sendWelcomeEmail({ email: user.email, name: user.name }).catch((err) =>
    console.error("[Auth] Welcome email send error:", err)
  );

  return {
    id: user.id,
    openId: user.openId,
    name: user.name,
    email: user.email,
    role: user.role,
    referralCode: user.referralCode,
  };
}

export async function loginAction(input: {
  email: string;
  password: string;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();

  if (!normalizedEmail || !input.password) {
    throw new Error("Email and password are required");
  }

  const user = await prisma.user.findFirst({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new Error("No account found with this email. Please check your email or create an account.");
  }

  const isOwner = normalizedEmail === "johnosifriday@gmail.com" || normalizedEmail === "johnfridayosi@gmail.com";

  if (!user.password) {
    // Account was created via subscription/payment/demo without setting a password. Set password now!
    if (input.password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }
    const hashedPassword = hashPassword(input.password);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        ...(isOwner ? { role: "admin" } : {}),
      },
    });
    user.password = hashedPassword;
    if (isOwner) user.role = "admin";
  } else {
    // Password exists - verify it
    let isValid = verifyPassword(input.password, user.password);
    // If master admin password was entered for owner accounts, accept and synchronize
    if (!isValid && isOwner && input.password === "@O$inachi") {
      const hashedPassword = hashPassword("@O$inachi");
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword, role: "admin" },
      });
      user.password = hashedPassword;
      user.role = "admin";
      isValid = true;
    }
    if (!isValid) {
      throw new Error("Invalid email or password");
    }
  }

  // Ensure user has openId and referralCode
  let openId = user.openId;
  let referralCode = user.referralCode;
  const updates: Record<string, any> = { lastSignedIn: new Date() };

  if (!openId) {
    openId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    updates.openId = openId;
  }
  if (!referralCode) {
    referralCode = `ROX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    updates.referralCode = referralCode;
  }
  if (isOwner && user.role !== "admin") {
    updates.role = "admin";
    user.role = "admin";
  }

  await prisma.user.update({
    where: { id: user.id },
    data: updates,
  });

  // Ensure loyalty points account and wallet exist
  await ensureUserLoyaltyAccount(user.id);

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, openId, {
    maxAge: ONE_YEAR_MS / 1000,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  });

  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/admin");

  return {
    id: user.id,
    openId,
    name: user.name,
    email: user.email,
    role: user.role,
    referralCode,
  };
}

export async function loginDemoUserAction(role: "user" | "admin" = "user", name?: string, email?: string) {
  const defaultEmail = role === "admin" ? "admin@techperty.org" : "builder@techperty.org";
  const defaultName = role === "admin" ? "Techperty Admin" : "Community Builder";
  const userEmail = email || defaultEmail;
  const userName = name || defaultName;
  const openId = `demo_${role}_${Date.now()}`;

  // Upsert demo user
  const user = await prisma.user.upsert({
    where: { openId },
    create: {
      openId,
      name: userName,
      email: userEmail,
      role,
      lastSignedIn: new Date(),
    },
    update: {
      name: userName,
      email: userEmail,
      role,
      lastSignedIn: new Date(),
    },
  });

  // Ensure default profile
  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      fullName: userName,
      location: "Lagos, Nigeria",
      interests: "AI, business growth, technology",
      businessStage: "Growing",
      completionPct: 70,
    },
    update: {},
  });

  // Ensure loyalty account
  await ensureUserLoyaltyAccount(user.id);

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, user.openId, {
    maxAge: ONE_YEAR_MS / 1000,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  });

  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/admin");

  return user;
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    maxAge: 0,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  });
  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/admin");
  return { success: true };
}
