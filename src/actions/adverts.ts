"use server";

import fs from "fs/promises";
import path from "path";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { Advert, INITIAL_ADVERTS, MAX_ADVERTS } from "@/types/adverts";

const DATA_DIR = path.join(process.cwd(), "data");
const ADVERTS_FILE = path.join(DATA_DIR, "adverts.json");

async function ensureDataFile(): Promise<Advert[]> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const data = await fs.readFile(ADVERTS_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      await fs.writeFile(ADVERTS_FILE, JSON.stringify(INITIAL_ADVERTS, null, 2), "utf-8");
      return INITIAL_ADVERTS;
    }
  } catch (err) {
    console.warn("[Adverts] Failed to read/write file, falling back to in-memory:", err);
  }
  return INITIAL_ADVERTS;
}

async function saveAdverts(adverts: Advert[]): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(ADVERTS_FILE, JSON.stringify(adverts, null, 2), "utf-8");
  } catch (err) {
    console.error("[Adverts] Failed to save adverts file:", err);
    throw new Error("Failed to save advert data");
  }
}

/**
 * Public getter: returns active adverts for dashboard and community boards (up to 21)
 */
export async function getActiveAdverts(): Promise<Advert[]> {
  const adverts = await ensureDataFile();
  return adverts
    .filter((a) => a.isActive)
    .sort((a, b) => a.priority - b.priority)
    .slice(0, MAX_ADVERTS);
}

/**
 * Admin getter: returns all adverts (both active & inactive) with metadata
 */
export async function getAllAdvertsAdmin(): Promise<{
  adverts: Advert[];
  totalCount: number;
  activeCount: number;
  maxCapacity: number;
  remainingSlots: number;
}> {
  await requireAdmin();
  const adverts = await ensureDataFile();
  const sorted = [...adverts].sort((a, b) => a.priority - b.priority);
  const activeCount = sorted.filter((a) => a.isActive).length;

  return {
    adverts: sorted,
    totalCount: sorted.length,
    activeCount,
    maxCapacity: MAX_ADVERTS,
    remainingSlots: Math.max(0, MAX_ADVERTS - sorted.length),
  };
}

/**
 * Admin action: create a new advert (capped at 21)
 */
export async function createAdvert(input: {
  title: string;
  tagline: string;
  description: string;
  category: string;
  badge?: string;
  linkUrl: string;
  ctaText?: string;
  sponsorName: string;
  imageUrl?: string | null;
  accentColor?: string;
  isActive?: boolean;
  priority?: number;
}): Promise<Advert> {
  await requireAdmin();

  const title = input.title?.trim();
  const tagline = input.tagline?.trim();
  const description = input.description?.trim();
  const sponsorName = input.sponsorName?.trim();
  const linkUrl = input.linkUrl?.trim();

  if (!title) throw new Error("Advert title is required");
  if (!tagline) throw new Error("Advert tagline is required");
  if (!description) throw new Error("Advert description is required");
  if (!sponsorName) throw new Error("Sponsor or company name is required");
  if (!linkUrl) throw new Error("Destination link URL is required");

  const list = await ensureDataFile();

  if (list.length >= MAX_ADVERTS) {
    throw new Error(
      `Maximum advert board capacity reached (${MAX_ADVERTS}/${MAX_ADVERTS}). Please delete or deactivate an existing advert first.`
    );
  }

  const newAdvert: Advert = {
    id: `adv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    title,
    tagline,
    description,
    category: input.category?.trim() || "Business Services",
    badge: input.badge?.trim() || "Featured Partner",
    linkUrl,
    ctaText: input.ctaText?.trim() || "Learn More",
    sponsorName,
    imageUrl: input.imageUrl?.trim() || null,
    accentColor: input.accentColor || "orange",
    isActive: input.isActive ?? true,
    priority: input.priority || list.length + 1,
    clicks: 0,
    impressions: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const updated = [...list, newAdvert];
  await saveAdverts(updated);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return newAdvert;
}

/**
 * Admin action: update an existing advert
 */
export async function updateAdvert(input: {
  id: string;
  title?: string;
  tagline?: string;
  description?: string;
  category?: string;
  badge?: string;
  linkUrl?: string;
  ctaText?: string;
  sponsorName?: string;
  imageUrl?: string | null;
  accentColor?: string;
  isActive?: boolean;
  priority?: number;
}): Promise<Advert> {
  await requireAdmin();

  if (!input.id) throw new Error("Advert ID is required");

  const list = await ensureDataFile();
  const index = list.findIndex((a) => a.id === input.id);
  if (index === -1) throw new Error("Advert not found");

  const existing = list[index];

  const updatedAdvert: Advert = {
    ...existing,
    title: input.title?.trim() || existing.title,
    tagline: input.tagline?.trim() || existing.tagline,
    description: input.description?.trim() || existing.description,
    category: input.category?.trim() || existing.category,
    badge: input.badge?.trim() || existing.badge,
    linkUrl: input.linkUrl?.trim() || existing.linkUrl,
    ctaText: input.ctaText?.trim() || existing.ctaText,
    sponsorName: input.sponsorName?.trim() || existing.sponsorName,
    imageUrl: input.imageUrl !== undefined ? input.imageUrl?.trim() || null : existing.imageUrl,
    accentColor: input.accentColor || existing.accentColor,
    isActive: input.isActive !== undefined ? input.isActive : existing.isActive,
    priority: input.priority !== undefined ? input.priority : existing.priority,
    updatedAt: new Date().toISOString(),
  };

  list[index] = updatedAdvert;
  await saveAdverts(list);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return updatedAdvert;
}

/**
 * Admin action: delete an advert
 */
export async function deleteAdvert(input: { id: string }): Promise<{ success: boolean }> {
  await requireAdmin();

  if (!input.id) throw new Error("Advert ID is required");

  const list = await ensureDataFile();
  const filtered = list.filter((a) => a.id !== input.id);
  await saveAdverts(filtered);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return { success: true };
}

/**
 * Admin action: toggle active/inactive status
 */
export async function toggleAdvertStatus(input: { id: string }): Promise<Advert> {
  await requireAdmin();

  if (!input.id) throw new Error("Advert ID is required");

  const list = await ensureDataFile();
  const advert = list.find((a) => a.id === input.id);
  if (!advert) throw new Error("Advert not found");

  advert.isActive = !advert.isActive;
  advert.updatedAt = new Date().toISOString();
  await saveAdverts(list);

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return advert;
}

/**
 * Public action: record click event for telemetry
 */
export async function recordAdvertClick(input: { id: string }): Promise<{ success: boolean }> {
  if (!input.id) return { success: false };

  try {
    const list = await ensureDataFile();
    const advert = list.find((a) => a.id === input.id);
    if (advert) {
      advert.clicks = (advert.clicks || 0) + 1;
      await saveAdverts(list);
    }
  } catch (err) {
    console.warn("[Adverts] Failed to record click:", err);
  }
  return { success: true };
}

/**
 * Public action: record impression event for telemetry
 */
export async function recordAdvertImpression(input: { id: string }): Promise<{ success: boolean }> {
  if (!input.id) return { success: false };

  try {
    const list = await ensureDataFile();
    const advert = list.find((a) => a.id === input.id);
    if (advert) {
      advert.impressions = (advert.impressions || 0) + 1;
      await saveAdverts(list);
    }
  } catch (err) {
    console.warn("[Adverts] Failed to record impression:", err);
  }
  return { success: true };
}
