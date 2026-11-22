"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { hashPassword, verifyPassword } from "@/lib/auth-crypto";
import { sendWelcomeEmail } from "@/lib/email";
import { revalidatePath } from "next/cache";

export async function getCurrentUserAction() {
  return getCurrentUser();
}

export async function signUpAction(input: {
  name: string;
  email: string;
  password: string;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();

  if (!trimmedName) throw new Error("Name is required");
  if (!normalizedEmail || !normalizedEmail.includes("@")) throw new Error("A valid email is required");
  if (!input.password || input.password.length < 6) throw new Error("Password must be at least 6 characters");

  const existing = await prisma.user.findFirst({
    where: { email: normalizedEmail },
  });

  if (existing) {
    throw new Error("An account with this email already exists. Please sign in.");
  }

  const hashedPassword = hashPassword(input.password);
  const openId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const user = await prisma.user.create({
    data: {
      openId,
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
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

  await prisma.pointsAccount.create({
    data: {
      userId: user.id,
      balance: 25,
      lifetimeEarned: 25,
    },
  });

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, user.openId, {
    maxAge: ONE_YEAR_MS / 1000,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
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

  if (!user || !user.password) {
    throw new Error("Invalid email or password");
  }

  const isValid = verifyPassword(input.password, user.password);
  if (!isValid) {
    throw new Error("Invalid email or password");
  }

  // Update last signed in
  await prisma.user.update({
    where: { id: user.id },
    data: { lastSignedIn: new Date() },
  });

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, user.openId, {
    maxAge: ONE_YEAR_MS / 1000,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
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

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, user.openId, {
    maxAge: ONE_YEAR_MS / 1000,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/admin");

  return user;
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/admin");
  return { success: true };
}
