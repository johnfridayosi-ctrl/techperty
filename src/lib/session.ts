import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { COOKIE_NAME } from "@shared/const";

export type SessionUser = {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  role: string;
  membershipTier?: string;
  referralCode?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(COOKIE_NAME)?.value;

    if (!rawToken) {
      return null;
    }

    const sessionToken = decodeURIComponent(rawToken).replace(/^"(.*)"$/, "$1").trim();
    if (!sessionToken) {
      return null;
    }

    // Session token can be openId, email, or user id
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { openId: sessionToken },
          { email: sessionToken },
          ...(isNaN(Number(sessionToken)) ? [] : [{ id: Number(sessionToken) }]),
        ],
      },
      select: {
        id: true,
        openId: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        lastSignedIn: true,
      },
    });

    if (!user) return null;

    // Safely query membershipTier & referralCode without crashing if column is missing
    let membershipTier = "free";
    let referralCode = `ROX-${1000 + user.id}`;
    let emailVerified = false;
    let phoneVerified = false;
    try {
      const extraRows = await prisma.$queryRawUnsafe<any[]>(
        "SELECT membershipTier, referralCode, emailVerified, phoneVerified FROM users WHERE id = ? LIMIT 1",
        user.id
      );
      if (extraRows && extraRows[0]) {
        if (extraRows[0].membershipTier) membershipTier = extraRows[0].membershipTier;
        if (extraRows[0].referralCode && extraRows[0].referralCode !== "ROX-MEMBERSHIP") {
          referralCode = extraRows[0].referralCode;
        }
        if (extraRows[0].emailVerified) emailVerified = Boolean(extraRows[0].emailVerified);
        if (extraRows[0].phoneVerified) phoneVerified = Boolean(extraRows[0].phoneVerified);
      }
    } catch (e) {}

    return {
      id: user.id,
      openId: user.openId,
      name: user.name,
      email: user.email,
      role: user.role,
      membershipTier,
      referralCode,
      emailVerified,
      phoneVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastSignedIn: user.lastSignedIn,
    };
  } catch (error) {
    console.error("[Session] Error retrieving current user:", error);
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Please login (10001)");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new Error("You do not have required permission (10002)");
  }
  return user;
}
