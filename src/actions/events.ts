"use server";

import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { EventFlyer, INITIAL_EVENT_FLYERS, MAX_EVENTS_BOARD } from "@/types/events";

const DATA_DIR = path.join(process.cwd(), "data");
const EVENTS_FILE = path.join(DATA_DIR, "events-board.json");

function sanitizeSafeUrl(raw: string, fieldName: string): string {
  const value = (raw || "").trim();
  if (!value) {
    throw new Error(`${fieldName} is required`);
  }
  if (value.startsWith("/")) {
    if (value.startsWith("//")) {
      throw new Error(`Invalid ${fieldName}`);
    }
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error(`${fieldName} must use http://, https://, or a relative / path`);
    }
    return parsed.toString();
  } catch {
    throw new Error(`${fieldName} must be a valid website URL (https://...) or / path`);
  }
}

async function ensureEventsFile(): Promise<EventFlyer[]> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const data = await fs.readFile(EVENTS_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      await fs.writeFile(EVENTS_FILE, JSON.stringify(INITIAL_EVENT_FLYERS, null, 2), "utf-8");
      return INITIAL_EVENT_FLYERS;
    }
  } catch (err) {
    console.warn("[EventsBoard] Failed to read/write file, using fallback:", err);
  }
  return INITIAL_EVENT_FLYERS;
}

async function saveEvents(events: EventFlyer[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(EVENTS_FILE, JSON.stringify(events, null, 2), "utf-8");
}

/**
 * Public getter: returns active events sorted by priority (max 10)
 */
export async function getActiveEventFlyers(): Promise<EventFlyer[]> {
  const events = await ensureEventsFile();
  return events
    .filter((e) => e.isActive)
    .sort((a, b) => a.priority - b.priority)
    .slice(0, MAX_EVENTS_BOARD);
}

/**
 * Admin getter: returns all event flyers with capacity metadata (cap = 10)
 */
export async function getAllEventFlyersAdmin(): Promise<{
  events: EventFlyer[];
  totalCount: number;
  activeCount: number;
  maxCapacity: number;
  remainingSlots: number;
}> {
  await requireAdmin();
  const events = await ensureEventsFile();
  const sorted = [...events].sort((a, b) => a.priority - b.priority);
  const activeCount = sorted.filter((e) => e.isActive).length;

  return {
    events: sorted,
    totalCount: sorted.length,
    activeCount,
    maxCapacity: MAX_EVENTS_BOARD,
    remainingSlots: Math.max(0, MAX_EVENTS_BOARD - sorted.length),
  };
}

/**
 * Admin action: create an event flyer (capped at 10)
 */
export async function createEventFlyer(input: {
  title: string;
  subtitle?: string;
  eventDate?: string;
  location?: string;
  flyerUrl: string;
  linkUrl: string;
  ctaText?: string;
  isActive?: boolean;
  priority?: number;
}): Promise<EventFlyer> {
  await requireAdmin();

  const title = input.title?.trim();
  if (!title) throw new Error("Event title is required");

  const flyerUrl = sanitizeSafeUrl(input.flyerUrl, "Flyer image URL");
  const linkUrl = sanitizeSafeUrl(input.linkUrl, "Destination link URL");

  const list = await ensureEventsFile();
  if (list.length >= MAX_EVENTS_BOARD) {
    throw new Error(
      `Events board capacity reached (${MAX_EVENTS_BOARD}/${MAX_EVENTS_BOARD}). Please delete an existing event before adding another.`
    );
  }

  const now = new Date().toISOString();
  const created: EventFlyer = {
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    title,
    subtitle: input.subtitle?.trim() || "",
    eventDate: input.eventDate?.trim() || "",
    location: input.location?.trim() || "",
    flyerUrl,
    linkUrl,
    ctaText: input.ctaText?.trim() || "Visit Event",
    isActive: input.isActive ?? true,
    priority: Number(input.priority) || list.length + 1,
    clicks: 0,
    createdAt: now,
    updatedAt: now,
  };

  await saveEvents([...list, created]);
  revalidatePath("/workspace");
  revalidatePath("/admin");
  return created;
}

/**
 * Admin action: update an existing event flyer
 */
export async function updateEventFlyer(input: {
  id: string;
  title?: string;
  subtitle?: string;
  eventDate?: string;
  location?: string;
  flyerUrl?: string;
  linkUrl?: string;
  ctaText?: string;
  isActive?: boolean;
  priority?: number;
}): Promise<EventFlyer> {
  await requireAdmin();

  const list = await ensureEventsFile();
  const idx = list.findIndex((e) => e.id === input.id);
  if (idx === -1) throw new Error("Event flyer not found");

  const existing = list[idx];
  const updated: EventFlyer = {
    ...existing,
    title: input.title !== undefined ? input.title.trim() || existing.title : existing.title,
    subtitle: input.subtitle !== undefined ? input.subtitle.trim() : existing.subtitle,
    eventDate: input.eventDate !== undefined ? input.eventDate.trim() : existing.eventDate,
    location: input.location !== undefined ? input.location.trim() : existing.location,
    flyerUrl:
      input.flyerUrl !== undefined
        ? sanitizeSafeUrl(input.flyerUrl, "Flyer image URL")
        : existing.flyerUrl,
    linkUrl:
      input.linkUrl !== undefined
        ? sanitizeSafeUrl(input.linkUrl, "Destination link URL")
        : existing.linkUrl,
    ctaText: input.ctaText !== undefined ? input.ctaText.trim() || "Visit Event" : existing.ctaText,
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive,
    priority: input.priority !== undefined ? Number(input.priority) : existing.priority,
    updatedAt: new Date().toISOString(),
  };

  const next = [...list];
  next[idx] = updated;
  await saveEvents(next);

  revalidatePath("/workspace");
  revalidatePath("/admin");
  return updated;
}

/**
 * Admin action: toggle active status
 */
export async function toggleEventFlyerStatus(input: { id: string }): Promise<EventFlyer> {
  await requireAdmin();
  const list = await ensureEventsFile();
  const idx = list.findIndex((e) => e.id === input.id);
  if (idx === -1) throw new Error("Event flyer not found");

  const updated: EventFlyer = {
    ...list[idx],
    isActive: !list[idx].isActive,
    updatedAt: new Date().toISOString(),
  };
  const next = [...list];
  next[idx] = updated;
  await saveEvents(next);

  revalidatePath("/workspace");
  revalidatePath("/admin");
  return updated;
}

/**
 * Admin action: delete event flyer
 */
export async function deleteEventFlyer(input: { id: string }): Promise<{ success: boolean }> {
  await requireAdmin();
  const list = await ensureEventsFile();
  const next = list.filter((e) => e.id !== input.id);
  await saveEvents(next);

  revalidatePath("/workspace");
  revalidatePath("/admin");
  return { success: true };
}

/**
 * Public action: record click
 */
export async function recordEventFlyerClick(input: { id: string }): Promise<{ success: boolean }> {
  try {
    const list = await ensureEventsFile();
    const idx = list.findIndex((e) => e.id === input.id);
    if (idx !== -1) {
      const next = [...list];
      next[idx] = { ...list[idx], clicks: (list[idx].clicks || 0) + 1 };
      await saveEvents(next);
    }
    return { success: true };
  } catch {
    return { success: false };
  }
}
