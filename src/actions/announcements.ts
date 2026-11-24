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
  youtubeUrl?: string | null;
  category: string; // "Platform Update" | "Workshop" | "Community News" | "General" | "Live Stream"
  targetTier: "all" | "free" | "standard" | "pro";
  isPinned: boolean;
  authorName: string;
  authorRole: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const ANNOUNCEMENTS_FILE = path.join(DATA_DIR, "announcements.json");

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann_welcome_01",
    title: "Welcome to Techperty Community – Ecosystem Vision & Walkthrough",
    body: "Welcome to the Rox Tech Community ecosystem! Watch the welcome broadcast above to get oriented with your member workspaces, daily practical technology insights, live classes, and business automation workflows. Make sure to complete your profile to unlock personalized learning recommendations.",
    youtubeUrl: "https://www.youtube.com/watch?v=kqtD5dpn9C8",
    category: "Platform Update",
    targetTier: "all",
    isPinned: true,
    authorName: "Rox Admin Desk",
    authorRole: "Administrator",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(), // 4 hours ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
  },
  {
    id: "ann_opportunities_02",
    title: "Utility Machines Opportunities Now Accessible for Standard & Pro Members",
    body: "Transparent research disclosures for high-demand utility machines (commercial laundry, reverse osmosis water filtration, clean energy generation) are now live. Standard and Pro tier members can view full financial models, verified assumptions, and partner co-ownership expressions of interest directly inside the workspace.",
    youtubeUrl: null,
    category: "Community News",
    targetTier: "all",
    isPinned: false,
    authorName: "Techperty Team",
    authorRole: "Ecosystem Operations",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "ann_workshop_03",
    title: "Live Masterclass: Automating Small Business Workflows with WhatsApp & AI",
    body: "Join our upcoming live masterclass on building calm, repeatable automated workflows for order dispatch, customer support, and payment verification. Check the embedded tutorial preview above to prepare your tools before the live session.",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    category: "Workshop",
    targetTier: "all",
    isPinned: false,
    authorName: "Rox Admin Desk",
    authorRole: "Administrator",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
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
 * Admin action to create a new announcement with text and optional YouTube link
 */
export async function createAnnouncement(input: {
  title: string;
  body: string;
  youtubeUrl?: string | null;
  category?: string;
  targetTier?: "all" | "free" | "standard" | "pro";
  isPinned?: boolean;
}): Promise<Announcement> {
  const adminUser = await requireAdmin();

  const title = input.title?.trim();
  const body = input.body?.trim();
  if (!title) {
    throw new Error("Announcement title is required");
  }
  if (!body) {
    throw new Error("Announcement message text is required");
  }

  let youtubeUrl = input.youtubeUrl?.trim() || null;
  if (youtubeUrl && !youtubeUrl.startsWith("http://") && !youtubeUrl.startsWith("https://")) {
    youtubeUrl = `https://${youtubeUrl}`;
  }

  const category = input.category?.trim() || "General";
  const targetTier = input.targetTier || "all";
  const isPinned = Boolean(input.isPinned);

  const newAnnouncement: Announcement = {
    id: `ann_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    body,
    youtubeUrl,
    category,
    targetTier,
    isPinned,
    authorName: adminUser.name || "Administrator",
    authorRole: "Administrator",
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
          body: body.length > 180 ? `${body.slice(0, 177)}...` : body,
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
