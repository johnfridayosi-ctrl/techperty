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

    // Session token can be openId or user id
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { openId: sessionToken },
          { email: sessionToken },
          ...(isNaN(Number(sessionToken)) ? [] : [{ id: Number(sessionToken) }]),
        ],
      },
    });

    if (!user) return null;

    return {
      id: user.id,
      openId: user.openId,
      name: user.name,
      email: user.email,
      role: user.role,
      membershipTier: user.membershipTier || "free",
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
