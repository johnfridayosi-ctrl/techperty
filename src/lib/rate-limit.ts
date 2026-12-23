import { NextRequest, NextResponse } from "next/server";

interface BucketRecord {
  timestamps: number[];
  blockedUntil?: number;
}

const MAX_STORE_ENTRIES = 10_000;
const store = new Map<string, BucketRecord>();
let lastCleanup = Date.now();

function cleanupStore(now: number, maxAgeMs: number) {
  if (now - lastCleanup < 60_000 && store.size < MAX_STORE_ENTRIES) return;
  lastCleanup = now;
  for (const [key, record] of store.entries()) {
    const newest = record.timestamps[record.timestamps.length - 1] ?? 0;
    if (now - newest > maxAgeMs && (!record.blockedUntil || record.blockedUntil < now)) {
      store.delete(key);
    }
  }
  // Hard cap to prevent memory exhaustion under DDoS
  if (store.size > MAX_STORE_ENTRIES) {
    const overflow = store.size - MAX_STORE_ENTRIES;
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed++;
      if (removed >= overflow) break;
    }
  }
}

/**
 * Extracts client IP safely, prioritizing Cloudflare's verified header,
 * then reverse-proxy headers.
 */
export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  cleanupStore(now, windowMs);

  const windowStart = now - windowMs;
  const record = store.get(key) || { timestamps: [] };

  // Prune timestamps outside sliding window
  record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

  if (record.timestamps.length >= limit) {
    const oldest = record.timestamps[0] ?? now;
    const resetAt = oldest + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    store.set(key, record);
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  record.timestamps.push(now);
  store.set(key, record);

  const oldest = record.timestamps[0] ?? now;
  const resetAt = oldest + windowMs;

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - record.timestamps.length),
    resetAt,
    retryAfterSeconds: 0,
  };
}

export const RATE_LIMIT_TIERS = {
  auth: { limit: 12, windowMs: 15 * 60_000 }, // 12 attempts per 15 mins
  otp: { limit: 6, windowMs: 15 * 60_000 }, // 6 OTP attempts/requests per 15 mins
  upload: { limit: 15, windowMs: 10 * 60_000 }, // 15 uploads per 10 mins
  payment: { limit: 15, windowMs: 5 * 60_000 }, // 15 checkout/payment requests per 5 mins
  admin: { limit: 90, windowMs: 60_000 }, // 90 admin requests per minute
  webhook: { limit: 120, windowMs: 60_000 },
  api: { limit: 100, windowMs: 60_000 }, // 100 general API calls per minute
} as const;

export function enforceRateLimit(
  req: NextRequest,
  bucket: string,
  tier: keyof typeof RATE_LIMIT_TIERS,
  extraIdentifier?: string
): NextResponse | null {
  const ip = getClientIp(req);
  const { limit, windowMs } = RATE_LIMIT_TIERS[tier];
  const compositeKey = extraIdentifier
    ? `${bucket}:${ip}:${extraIdentifier.toLowerCase().trim()}`
    : `${bucket}:${ip}`;

  const result = checkRateLimit(compositeKey, limit, windowMs);
  if (!result.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many requests. Please wait ${result.retryAfterSeconds} seconds and try again.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfterSeconds),
          "X-RateLimit-Limit": String(result.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
        },
      }
    );
  }

  return null;
}
