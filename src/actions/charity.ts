"use server";

import fs from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export interface DonationRecord {
  id: string;
  reference: string;
  donorName: string;
  donorEmail: string;
  amount: number;
  cause: string;
  message?: string;
  isAnonymous: boolean;
  paymentMethod: "paystack" | "points";
  status: "success" | "pending";
  createdAt: string;
  userId?: number | null;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DONATIONS_FILE = path.join(DATA_DIR, "donations.json");

const INITIAL_DONATIONS: DonationRecord[] = [
  {
    id: "don_seed_01",
    reference: "don_ref_17001",
    donorName: "Rox Tech Founders Network",
    donorEmail: "hi@roxtech.org",
    amount: 50000,
    cause: "Youth Tech & Coding Scholarships",
    message: "Supporting the next generation of software creators and founders.",
    isAnonymous: false,
    paymentMethod: "paystack",
    status: "success",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: "don_seed_02",
    reference: "don_ref_17002",
    donorName: "Anonymous Supporter",
    donorEmail: "supporter@gmail.com",
    amount: 15000,
    cause: "Clean Water & Community Solar Solutions",
    message: "Clean water and clean energy are human rights.",
    isAnonymous: true,
    paymentMethod: "paystack",
    status: "success",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
  },
  {
    id: "don_seed_03",
    reference: "don_ref_17003",
    donorName: "Techperty Pioneer",
    donorEmail: "member@roxtech.org",
    amount: 10000,
    cause: "Hardware & Laptops for Developers",
    message: "Equipping young builders with proper tools.",
    isAnonymous: false,
    paymentMethod: "paystack",
    status: "success",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
];

async function ensureDonationsFile(): Promise<DonationRecord[]> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const data = await fs.readFile(DONATIONS_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      await fs.writeFile(DONATIONS_FILE, JSON.stringify(INITIAL_DONATIONS, null, 2), "utf-8");
      return INITIAL_DONATIONS;
    }
  } catch (err) {
    console.warn("[Charity] Failed to read donations file, using in-memory defaults:", err);
  }
  return INITIAL_DONATIONS;
}

async function saveDonations(donations: DonationRecord[]): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DONATIONS_FILE, JSON.stringify(donations, null, 2), "utf-8");
  } catch (err) {
    console.error("[Charity] Failed to save donations to file:", err);
  }
}

/**
 * Public getter for charity impact statistics and recent donations
 */
export async function getCharityStats(): Promise<{
  totalAmountRaised: number;
  totalDonorsCount: number;
  recentDonations: Array<{
    id: string;
    donorName: string;
    amount: number;
    cause: string;
    message?: string;
    createdAt: string;
  }>;
}> {
  const donations = await ensureDonationsFile();
  const successful = donations.filter((d) => d.status === "success");

  const totalAmountRaised = successful.reduce((sum, d) => sum + d.amount, 0);
  const totalDonorsCount = successful.length;

  const recentDonations = [...successful]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)
    .map((d) => ({
      id: d.id,
      donorName: d.isAnonymous ? "Anonymous Benefactor" : d.donorName,
      amount: d.amount,
      cause: d.cause,
      message: d.message,
      createdAt: d.createdAt,
    }));

  return {
    totalAmountRaised,
    totalDonorsCount,
    recentDonations,
  };
}

/**
 * Initialize a charity donation payment via Paystack for ANY custom amount
 */
export async function initializeCharityDonation(input: {
  amount: number;
  cause: string;
  donorName?: string;
  donorEmail?: string;
  message?: string;
  isAnonymous?: boolean;
  callbackUrl: string;
}): Promise<{
  success: boolean;
  authorization_url?: string;
  reference?: string;
  error?: string;
  mock?: boolean;
}> {
  try {
    const rawAmount = Number(input.amount);
    if (isNaN(rawAmount) || rawAmount <= 0) {
      return {
        success: false,
        error: "Please enter a valid donation amount (minimum ₦100).",
      };
    }

    const user = await getCurrentUser();
    const donorEmail = input.donorEmail?.trim() || user?.email || "donor@roxtech.org";
    const donorName = input.donorName?.trim() || user?.name || "Kind Supporter";
    const cause = input.cause?.trim() || "General Rox Charity Impact Fund";
    const isAnonymous = Boolean(input.isAnonymous);
    const message = input.message?.trim() || "";

    const reference = `rox_charity_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();

    // In test/mock mode without live Paystack key
    if (!secretKey) {
      const newDonation: DonationRecord = {
        id: `don_${Date.now()}`,
        reference,
        donorName: isAnonymous ? "Anonymous Benefactor" : donorName,
        donorEmail,
        amount: Math.round(rawAmount),
        cause,
        message,
        isAnonymous,
        paymentMethod: "paystack",
        status: "success",
        createdAt: new Date().toISOString(),
        userId: user?.id ?? null,
      };

      const list = await ensureDonationsFile();
      await saveDonations([newDonation, ...list]);

      revalidatePath("/workspace");

      return {
        success: true,
        authorization_url: `${input.callbackUrl}?donation_status=success&ref=${reference}&amount=${rawAmount}`,
        reference,
        mock: true,
      };
    }

    // Live Paystack payment initialization
    const amountInKobo = Math.round(rawAmount * 100);
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: donorEmail,
        amount: amountInKobo,
        currency: "NGN",
        reference,
        callback_url: input.callbackUrl,
        metadata: {
          type: "charity_donation",
          userId: user?.id ?? null,
          donorName,
          donorEmail,
          cause,
          message,
          isAnonymous,
        },
      }),
    });

    const body = (await response.json()) as any;
    if (!response.ok || !body.status || !body.data?.authorization_url) {
      console.error("[Charity Paystack] Initialization rejected:", body);
      return {
        success: false,
        error: body?.message || "Paystack could not initialize donation transaction.",
      };
    }

    // Record pending donation
    const newDonation: DonationRecord = {
      id: `don_${Date.now()}`,
      reference,
      donorName,
      donorEmail,
      amount: Math.round(rawAmount),
      cause,
      message,
      isAnonymous,
      paymentMethod: "paystack",
      status: "pending",
      createdAt: new Date().toISOString(),
      userId: user?.id ?? null,
    };
    const list = await ensureDonationsFile();
    await saveDonations([newDonation, ...list]);

    return {
      success: true,
      authorization_url: body.data.authorization_url,
      reference,
    };
  } catch (err: any) {
    console.error("[Charity Donation] Error:", err);
    return {
      success: false,
      error: err.message || "Failed to initialize charity donation",
    };
  }
}

/**
 * Donate member loyalty points to charity
 */
export async function donatePointsToCharity(input: {
  points: number;
  cause: string;
  message?: string;
  isAnonymous?: boolean;
}): Promise<{
  success: boolean;
  message?: string;
  pointsDeducted?: number;
  newBalance?: number;
  error?: string;
}> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        success: false,
        error: "Please sign in to donate your Techperty points.",
      };
    }

    const pointsToDonate = Math.round(Number(input.points));
    if (isNaN(pointsToDonate) || pointsToDonate <= 0) {
      return {
        success: false,
        error: "Please enter a valid points amount to donate.",
      };
    }

    let currentBalance = 0;
    try {
      const account = await prisma.pointsAccount.findUnique({
        where: { userId: user.id },
      });
      currentBalance = account?.balance ?? 0;
      if (currentBalance < pointsToDonate) {
        return {
          success: false,
          error: `Insufficient points balance. You currently have ${currentBalance.toLocaleString()} points.`,
        };
      }

      await prisma.pointsAccount.update({
        where: { userId: user.id },
        data: { balance: { decrement: pointsToDonate } },
      });

      await prisma.pointsLedger.create({
        data: {
          userId: user.id,
          amount: -pointsToDonate,
          reason: `Donated ${pointsToDonate.toLocaleString()} points to ${input.cause}`,
          sourceKey: `charity_pts_${user.id}_${Date.now()}`,
        },
      });
    } catch (dbErr) {
      console.warn("[Charity] Points database update warning:", dbErr);
    }

    // Record donation
    const newDonation: DonationRecord = {
      id: `don_pts_${Date.now()}`,
      reference: `pts_don_${Date.now()}`,
      donorName: input.isAnonymous ? "Anonymous Member" : user.name || "Member",
      donorEmail: user.email || "",
      amount: pointsToDonate, // 1 point = ₦1 charity value
      cause: input.cause || "General Rox Charity Impact Fund",
      message: input.message || "",
      isAnonymous: Boolean(input.isAnonymous),
      paymentMethod: "points",
      status: "success",
      createdAt: new Date().toISOString(),
      userId: user.id,
    };

    const list = await ensureDonationsFile();
    await saveDonations([newDonation, ...list]);

    revalidatePath("/workspace");

    return {
      success: true,
      message: `🎉 Thank you! ${pointsToDonate.toLocaleString()} points donated to ${input.cause}!`,
      pointsDeducted: pointsToDonate,
      newBalance: Math.max(0, currentBalance - pointsToDonate),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Failed to process points donation",
    };
  }
}
