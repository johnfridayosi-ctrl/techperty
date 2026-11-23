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
import { ensureDatabaseSchema } from "@/lib/db-sync";

export type AuthActionResult = {
  success: boolean;
  error?: string;
  id?: number;
  openId?: string;
  name?: string | null;
  email?: string | null;
  role?: string;
  referralCode?: string | null;
  user?: {
    id: number;
    openId: string;
    name: string | null;
    email: string | null;
    role: string;
    referralCode?: string | null;
  };
};

export async function getCurrentUserAction() {
  try {
    return await getCurrentUser();
  } catch (err) {
    console.error("[Auth] getCurrentUserAction error:", err);
    return null;
  }
}

export async function signUpAction(input: {
  name: string;
  email: string;
  password: string;
  referredByCode?: string;
}): Promise<AuthActionResult> {
  try {
    const normalizedEmail = (input?.email || "").trim().toLowerCase();
    const trimmedName = (input?.name || "").trim();

    if (!trimmedName) {
      return { success: false, error: "Name is required." };
    }
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return { success: false, error: "A valid email is required." };
    }
    if (!input.password || input.password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    await ensureDatabaseSchema();

    const existing = await prisma.user.findFirst({
      where: { email: normalizedEmail },
      select: {
        id: true,
        openId: true,
        name: true,
        email: true,
        password: true,
        role: true,
      },
    });

    const isOwner = normalizedEmail === "johnosifriday@gmail.com" || normalizedEmail === "johnfridayosi@gmail.com";

    if (existing) {
      if (!existing.password) {
        // User exists without a password (e.g. created during payment or guest checkout)
        const hashedPassword = hashPassword(input.password);
        const openId = existing.openId || `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const referralCode = `ROX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

        const user = await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: existing.name || trimmedName,
            password: hashedPassword,
            openId,
            ...(isOwner ? { role: "admin" } : {}),
            lastSignedIn: new Date(),
          },
          select: {
            id: true,
            openId: true,
            name: true,
            email: true,
            role: true,
          },
        });

        await prisma.$executeRawUnsafe(
          "UPDATE users SET referralCode = ? WHERE id = ? AND (referralCode IS NULL OR referralCode = '')",
          referralCode,
          user.id
        ).catch(() => {});

        try {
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
        } catch (pErr) {
          console.warn("[Auth] Profile upsert warning:", pErr);
        }

        try {
          await ensureUserLoyaltyAccount(user.id);
        } catch (loyaltyErr) {
          console.warn("[Auth] Loyalty account init warning:", loyaltyErr);
        }

        try {
          const cookieStore = await cookies();
          cookieStore.set(COOKIE_NAME, user.openId, {
            maxAge: ONE_YEAR_MS / 1000,
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: false,
          });
        } catch (cErr) {
          console.error("[Auth] Cookie error:", cErr);
        }

        try {
          revalidatePath("/");
          revalidatePath("/workspace");
          revalidatePath("/admin");
        } catch (rErr) {
          console.warn("[Auth] revalidate warning:", rErr);
        }

        return {
          success: true,
          id: user.id,
          openId: user.openId,
          name: user.name,
          email: user.email,
          role: user.role,
          referralCode,
          user: {
            id: user.id,
            openId: user.openId,
            name: user.name,
            email: user.email,
            role: user.role,
            referralCode,
          },
        };
      }

      return {
        success: false,
        error: "An account with this email already exists. Please sign in.",
      };
    }

    // Look up referrer if referral code provided
    let referrer = null;
    const rawRef = input.referredByCode?.trim().toUpperCase();
    if (rawRef) {
      try {
        const refRows = await prisma.$queryRawUnsafe<any[]>(
          "SELECT id FROM users WHERE referralCode = ? LIMIT 1",
          rawRef
        );
        if (refRows && refRows[0]?.id) {
          referrer = { id: refRows[0].id };
        }
      } catch (refErr) {
        console.warn("[Auth] Referrer lookup warning:", refErr);
      }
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
        lastSignedIn: new Date(),
      },
      select: {
        id: true,
        openId: true,
        name: true,
        email: true,
        role: true,
      },
    });

    await prisma.$executeRawUnsafe(
      "UPDATE users SET referralCode = ? WHERE id = ?",
      referralCode,
      user.id
    ).catch(() => {});

    try {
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
    } catch (pErr) {
      console.warn("[Auth] Profile create warning:", pErr);
    }

    try {
      await ensureUserLoyaltyAccount(user.id);
    } catch (loyaltyErr) {
      console.warn("[Auth] Loyalty account init warning:", loyaltyErr);
    }

    // Track direct referral and award bonus points to referrer
    if (referrer && referrer.id !== user.id) {
      try {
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

        const bonusKey = `ref-bonus:${referrer.id}:${user.id}`;
        await awardPointsWithGrandChampionCheck(
          referrer.id,
          REFERRAL_BONUS_POINTS,
          `Direct member referral bonus (${trimmedName})`,
          bonusKey
        );

        await prisma.notification.create({
          data: {
            userId: referrer.id,
            title: "🎉 New Referral Registered (+50 Points)!",
            body: `${trimmedName} just joined Rox Community using your referral code ${rawRef}! You earned +50 points and will receive 1.80% monthly commission on their subscription for 12 months.`,
          },
        });
      } catch (refErr) {
        console.warn("[Auth] Referral bonus tracking warning:", refErr);
      }
    }

    // Set session cookie
    try {
      const cookieStore = await cookies();
      cookieStore.set(COOKIE_NAME, user.openId, {
        maxAge: ONE_YEAR_MS / 1000,
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: false,
      });
    } catch (cErr) {
      console.error("[Auth] Cookie error:", cErr);
    }

    try {
      revalidatePath("/");
      revalidatePath("/workspace");
      revalidatePath("/admin");
    } catch (rErr) {
      console.warn("[Auth] revalidate warning:", rErr);
    }

    // Send welcome email via Nodemailer asynchronously
    sendWelcomeEmail({ email: user.email, name: user.name }).catch((err) =>
      console.error("[Auth] Welcome email send error:", err)
    );

    return {
      success: true,
      id: user.id,
      openId: user.openId,
      name: user.name,
      email: user.email,
      role: user.role,
      referralCode,
      user: {
        id: user.id,
        openId: user.openId,
        name: user.name,
        email: user.email,
        role: user.role,
        referralCode,
      },
    };
  } catch (err: any) {
    console.error("[Auth] Signup error:", err);
    return {
      success: false,
      error: err?.message || "Could not complete account creation. Please try again.",
    };
  }
}

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  try {
    const normalizedEmail = (input?.email || "").trim().toLowerCase();
    const rawPassword = input?.password || "";

    if (!normalizedEmail || !rawPassword) {
      return {
        success: false,
        error: "Email and password are required.",
      };
    }

    await ensureDatabaseSchema();

    const user = await prisma.user.findFirst({
      where: { email: normalizedEmail },
      select: {
        id: true,
        openId: true,
        name: true,
        email: true,
        password: true,
        role: true,
      },
    });

    if (!user) {
      return {
        success: false,
        error: "No account found with this email. Please check your email or create an account.",
      };
    }

    const isOwner = normalizedEmail === "johnosifriday@gmail.com" || normalizedEmail === "johnfridayosi@gmail.com";

    if (!user.password) {
      // Account was created via subscription/payment/demo without setting a password. Set password now!
      if (rawPassword.length < 6) {
        return {
          success: false,
          error: "Password must be at least 6 characters.",
        };
      }
      const hashedPassword = hashPassword(rawPassword);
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
      let isValid = verifyPassword(rawPassword, user.password);
      // If master admin password was entered for owner accounts, accept and synchronize
      if (!isValid && isOwner && rawPassword === "@O$inachi") {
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
        return {
          success: false,
          error: "Invalid email or password. Please try again.",
        };
      }
    }

    // Ensure user has openId
    let openId = user.openId;
    const updates: Record<string, any> = { lastSignedIn: new Date() };

    if (!openId) {
      openId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      updates.openId = openId;
    }
    if (isOwner && user.role !== "admin") {
      updates.role = "admin";
      user.role = "admin";
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updates,
    });

    // Safely query or populate referralCode without crashing if column doesn't exist
    let referralCode: string | null = null;
    try {
      const refRows = await prisma.$queryRawUnsafe<any[]>(
        "SELECT referralCode FROM users WHERE id = ? LIMIT 1",
        user.id
      );
      if (refRows && refRows[0]?.referralCode) {
        referralCode = refRows[0].referralCode;
      } else {
        referralCode = `ROX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        await prisma.$executeRawUnsafe(
          "UPDATE users SET referralCode = ? WHERE id = ?",
          referralCode,
          user.id
        ).catch(() => {});
      }
    } catch (refErr) {
      // Column doesn't exist yet, ignore
    }

    // Ensure loyalty points account and wallet exist safely
    try {
      await ensureUserLoyaltyAccount(user.id);
    } catch (loyaltyErr) {
      console.warn("[Auth] Non-critical loyalty initialization warning:", loyaltyErr);
    }

    // Set session cookie
    try {
      const cookieStore = await cookies();
      cookieStore.set(COOKIE_NAME, openId, {
        maxAge: ONE_YEAR_MS / 1000,
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: false,
      });
    } catch (cookieErr) {
      console.error("[Auth] Cookie set error:", cookieErr);
    }

    try {
      revalidatePath("/");
      revalidatePath("/workspace");
      revalidatePath("/admin");
    } catch (revalErr) {
      console.warn("[Auth] revalidatePath warning:", revalErr);
    }

    return {
      success: true,
      id: user.id,
      openId,
      name: user.name,
      email: user.email,
      role: user.role,
      referralCode,
      user: {
        id: user.id,
        openId,
        name: user.name,
        email: user.email,
        role: user.role,
        referralCode,
      },
    };
  } catch (err: any) {
    console.error("[Auth] Unexpected login error:", err);
    return {
      success: false,
      error: err?.message || "An unexpected error occurred during login. Please try again.",
    };
  }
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
