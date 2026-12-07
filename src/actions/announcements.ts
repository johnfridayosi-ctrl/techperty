"use server";

import fs from "fs/promises";
import path from "path";
import { requireAdmin, getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  summary?: string | null;
  imageUrl?: string | null;
  youtubeUrl?: string | null;
  category: string; // "Community News" | "Platform Update" | "Workshop" | "General" | "Live Stream" | "Tech Insights" | "Member Spotlight"
  targetTier: "all" | "free" | "standard" | "pro" | "lifetime";
  isPinned: boolean;
  authorName: string;
  authorRole: string;
  readTime?: string; // e.g. "4 min read"
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const ANNOUNCEMENTS_FILE = path.join(DATA_DIR, "announcements.json");

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann_welcome_01",
    title: "The 2026 Rox Tech Roadmap: Empowering Founders, Builders, and Utility Innovators",
    summary: "A comprehensive look at our core priorities for 2026: decentralized utility machines, monthly referral commissions, smart NFC access cards, and founder masterclasses.",
    body: "Welcome to the Rox Tech Community ecosystem! In 2026, we are building a world-class environment designed to propel Nigerian technology builders and founders forward.\n\nOur platform connects practical training, transparent utility machine research, automated workflows, and an active builder peer network. Members can access verified equipment partnerships, participate in daily diagnostic checks, and build businesses that last.\n\nKey highlights for this quarter include:\n1. Transparent research models for industrial utility machinery.\n2. Monthly 1.80% referral commission payouts directly to commercial bank accounts.\n3. Physical Smart NFC Membership Cards for office pick-up and partner perks.\n4. Weekly masterclasses on small business automation, AI, and cloud systems.\n\nMake sure your member profile is fully updated to unlock personalized recommendations!",
    imageUrl: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80",
    youtubeUrl: "https://www.youtube.com/watch?v=kqtD5dpn9C8",
    category: "Community News",
    targetTier: "all",
    isPinned: true,
    authorName: "Rox Editorial Desk",
    authorRole: "Ecosystem Operations",
    readTime: "4 min read",
    tags: ["Roadmap", "Founders", "Community"],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3 hours ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: "ann_opportunities_02",
    title: "How Utility Machine Franchises are Redefining Decentralized Manufacturing",
    summary: "Discover how commercial reverse osmosis water filtration, smart laundry, and clean energy units are creating resilient, asset-backed opportunities for community participants.",
    body: "Traditional venture models often ignore physical production. In Nigeria, utility machines—ranging from commercial reverse osmosis water processing plants to industrial automated laundry and solar mini-grids—represent stable, productive infrastructure.\n\nThrough our transparent research space, Standard and Pro tier members can inspectStarter assumptions, operational models, and risk disclosures before committing expressions of interest.\n\nEvery machine model in our database provides clear unit economics, estimated acquisition costs, and maintenance procedures so builders make decisions with full transparency.",
    imageUrl: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80",
    youtubeUrl: null,
    category: "Tech Insights",
    targetTier: "all",
    isPinned: false,
    authorName: "Engr. David Kalu",
    authorRole: "Industrial Tech Lead",
    readTime: "5 min read",
    tags: ["Utility Machines", "Manufacturing", "Infrastructure"],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "ann_workshop_03",
    title: "Member Spotlight: Automating Order Routing & Customer Support with Zero Code",
    summary: "Learn how one of our community founders automated payment notifications, customer tickets, and invoice verification in under 48 hours using WhatsApp and Webhooks.",
    body: "Repetitive manual operations burn founder energy. This week we spotlight community member Tunde, who built an automated customer fulfillment workflow for his logistics hub in Ikeja.\n\nBy chaining webhooks, WhatsApp Business APIs, and simple spreadsheets, his team reduced response times from 3 hours to 45 seconds while eliminating manual invoice mistakes.\n\nJoin our upcoming live masterclass this Saturday to get access to the template and follow along step-by-step.",
    imageUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    category: "Member Spotlight",
    targetTier: "all",
    isPinned: false,
    authorName: "Rox Tech Community",
    authorRole: "Member Stories",
    readTime: "3 min read",
    tags: ["Automation", "NoCode", "CaseStudy"],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: "ann_referral_04",
    title: "New 1.80% Monthly Referral Cash Commission Framework is Now Live",
    summary: "Refer friends, founders, and students to Rox Tech Community and receive monthly cash commissions sent directly to your Nigerian commercial bank account.",
    body: "We believe community growth should be rewarded transparently. With our newly upgraded referral rewards system, every member receives a custom membership link (e.g. ROX-1002).\n\nWhen a colleague subscribes to Standard (₦1,700/mo) or Pro (₦3,750/mo), you receive an automated 1.80% monthly commission on their active subscription for 12 consecutive months.\n\nTrack your commissions, view referred members, and request cash payouts directly in your Rewards & Wallet dashboard.",
    imageUrl: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80",
    youtubeUrl: null,
    category: "Platform Update",
    targetTier: "all",
    isPinned: false,
    authorName: "Rox Finance Desk",
    authorRole: "Treasury & Rewards",
    readTime: "2 min read",
    tags: ["Referrals", "Commission", "Wallet"],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), // 3 days ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
];

async function ensureDataFile(): Promise<Announcement[]> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const data = await fs.readFile(ANNOUNCEMENTS_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // File doesn't exist or is invalid JSON; create with initial items
      await fs.writeFile(ANNOUNCEMENTS_FILE, JSON.stringify(INITIAL_ANNOUNCEMENTS, null, 2), "utf-8");
      return INITIAL_ANNOUNCEMENTS;
    }
  } catch (err) {
    console.warn("[Announcements] Failed to ensure file, using in-memory defaults:", err);
  }
  return INITIAL_ANNOUNCEMENTS;
}

async function saveAnnouncements(announcements: Announcement[]): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(ANNOUNCEMENTS_FILE, JSON.stringify(announcements, null, 2), "utf-8");
  } catch (err) {
    console.error("[Announcements] Failed to save announcements to file:", err);
    throw new Error("Failed to save announcement storage");
  }
}

/**
 * Public getter for member workspace and admin panel
 */
export async function getAnnouncements(): Promise<Announcement[]> {
  const announcements = await ensureDataFile();
  // Sort pinned first, then newest first
  return [...announcements].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Admin action to create a new announcement or blog news article
 */
export async function createAnnouncement(input: {
  title: string;
  body: string;
  summary?: string | null;
  imageUrl?: string | null;
  youtubeUrl?: string | null;
  category?: string;
  targetTier?: "all" | "free" | "standard" | "pro" | "lifetime";
  isPinned?: boolean;
  authorName?: string;
  authorRole?: string;
  readTime?: string;
  tags?: string[];
}): Promise<Announcement> {
  const adminUser = await requireAdmin();

  const title = input.title?.trim();
  const body = input.body?.trim();
  if (!title) {
    throw new Error("News/Announcement title is required");
  }
  if (!body) {
    throw new Error("News message or article body is required");
  }

  let youtubeUrl = input.youtubeUrl?.trim() || null;
  if (youtubeUrl && !youtubeUrl.startsWith("http://") && !youtubeUrl.startsWith("https://")) {
    youtubeUrl = `https://${youtubeUrl}`;
  }

  let imageUrl = input.imageUrl?.trim() || null;
  if (imageUrl && !imageUrl.startsWith("http://") && !imageUrl.startsWith("https://") && !imageUrl.startsWith("/")) {
    imageUrl = `https://${imageUrl}`;
  }

  const category = input.category?.trim() || "Community News";
  const targetTier = input.targetTier || "all";
  const isPinned = Boolean(input.isPinned);
  const summary = input.summary?.trim() || (body.length > 160 ? `${body.slice(0, 157)}...` : body);
  const wordCount = body.split(/\s+/).filter(Boolean).length;
  const readTime = input.readTime?.trim() || `${Math.max(1, Math.round(wordCount / 180))} min read`;

  const newAnnouncement: Announcement = {
    id: `ann_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    body,
    summary,
    imageUrl,
    youtubeUrl,
    category,
    targetTier,
    isPinned,
    authorName: input.authorName?.trim() || adminUser.name || "Rox Admin Desk",
    authorRole: input.authorRole?.trim() || "Administrator",
    readTime,
    tags: input.tags || [category],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const list = await ensureDataFile();
  const updatedList = [newAnnouncement, ...list];
  await saveAnnouncements(updatedList);

  // If database is available, trigger notification records for existing users
  try {
    const users = await prisma.user.findMany({ select: { id: true }, take: 200 });
    if (users.length > 0) {
      await prisma.notification.createMany({
        data: users.map((u) => ({
          userId: u.id,
          title: `📢 ${title}`,
          body: summary.length > 180 ? `${summary.slice(0, 177)}...` : summary,
          read: false,
        })),
        skipDuplicates: true,
      });
    }
  } catch (err) {
    // Database notification failure should not block announcement creation
    console.warn("[Announcements] Notification broadcast error:", err);
  }

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return newAnnouncement;
}

/**
 * Admin action to update an existing announcement or blog article
 */
export async function updateAnnouncement(input: {
  id: string;
  title: string;
  body: string;
  summary?: string | null;
  imageUrl?: string | null;
  youtubeUrl?: string | null;
  category?: string;
  targetTier?: "all" | "free" | "standard" | "pro" | "lifetime";
  isPinned?: boolean;
  authorName?: string;
  authorRole?: string;
  readTime?: string;
  tags?: string[];
}): Promise<Announcement> {
  await requireAdmin();

  if (!input.id) throw new Error("Article ID is required");

  const list = await ensureDataFile();
  const index = list.findIndex((item) => item.id === input.id);
  if (index === -1) throw new Error("Article not found");

  const title = input.title?.trim() || list[index].title;
  const body = input.body?.trim() || list[index].body;

  let youtubeUrl = input.youtubeUrl?.trim() || null;
  if (youtubeUrl && !youtubeUrl.startsWith("http://") && !youtubeUrl.startsWith("https://")) {
    youtubeUrl = `https://${youtubeUrl}`;
  }

  let imageUrl = input.imageUrl?.trim() || null;
  if (imageUrl && !imageUrl.startsWith("http://") && !imageUrl.startsWith("https://") && !imageUrl.startsWith("/")) {
    imageUrl = `https://${imageUrl}`;
  }

  const wordCount = body.split(/\s+/).filter(Boolean).length;
  const readTime = input.readTime?.trim() || `${Math.max(1, Math.round(wordCount / 180))} min read`;
  const summary = input.summary?.trim() || (body.length > 160 ? `${body.slice(0, 157)}...` : body);

  const updated: Announcement = {
    ...list[index],
    title,
    body,
    summary,
    imageUrl,
    youtubeUrl,
    category: input.category?.trim() || list[index].category,
    targetTier: input.targetTier || list[index].targetTier,
    isPinned: input.isPinned !== undefined ? input.isPinned : list[index].isPinned,
    authorName: input.authorName?.trim() || list[index].authorName,
    authorRole: input.authorRole?.trim() || list[index].authorRole,
    readTime,
    tags: input.tags || list[index].tags || [],
    updatedAt: new Date().toISOString(),
  };

  list[index] = updated;
  await saveAnnouncements(list);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return updated;
}

/**
 * Admin action to delete an announcement
 */
export async function deleteAnnouncement(input: { id: string }): Promise<{ success: boolean }> {
  await requireAdmin();

  if (!input.id) {
    throw new Error("Announcement ID is required");
  }

  const list = await ensureDataFile();
  const filtered = list.filter((item) => item.id !== input.id);
  await saveAnnouncements(filtered);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return { success: true };
}

/**
 * Admin action to toggle pin status
 */
export async function togglePinAnnouncement(input: { id: string }): Promise<Announcement> {
  await requireAdmin();

  if (!input.id) {
    throw new Error("Announcement ID is required");
  }

  const list = await ensureDataFile();
  const target = list.find((item) => item.id === input.id);
  if (!target) {
    throw new Error("Announcement not found");
  }

  target.isPinned = !target.isPinned;
  target.updatedAt = new Date().toISOString();
  await saveAnnouncements(list);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return target;
}
