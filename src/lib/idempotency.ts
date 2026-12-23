import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

interface CachedIdempotencyEntry {
  payloadHash: string;
  status: number;
  body: any;
  createdAt: number;
  inFlight: boolean;
}

const DEFAULT_TTL_MS = 15 * 60_000; // 15 minutes
const MAX_ENTRIES = 5_000;
const idempotencyStore = new Map<string, CachedIdempotencyEntry>();

function pruneExpired(now: number) {
  if (idempotencyStore.size <= MAX_ENTRIES / 2) return;
  for (const [k, entry] of idempotencyStore.entries()) {
    if (now - entry.createdAt > DEFAULT_TTL_MS && !entry.inFlight) {
      idempotencyStore.delete(k);
    }
  }
  if (idempotencyStore.size > MAX_ENTRIES) {
    const excess = idempotencyStore.size - MAX_ENTRIES;
    let count = 0;
    for (const k of idempotencyStore.keys()) {
      idempotencyStore.delete(k);
      count++;
      if (count >= excess) break;
    }
  }
}

function hashPayload(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload ?? {}))
    .digest("hex");
}

/**
 * Enforces HTTP Idempotency-Key semantics when a client supplies an `Idempotency-Key`
 * header (or `idempotencyKey` in the JSON body).
 *
 * - Replaying the same key + payload returns the cached JSON response with `X-Idempotency-Replayed: true`.
 * - Reusing a key with a different payload returns 409 Conflict.
 * - Sending a concurrent duplicate while the original is still executing returns 409 Conflict.
 */
export async function withIdempotency(
  req: NextRequest,
  scope: string,
  parsedBody: any,
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  const rawKey =
    req.headers.get("idempotency-key")?.trim() ||
    (typeof parsedBody?.idempotencyKey === "string" ? parsedBody.idempotencyKey.trim() : "");

  if (!rawKey) {
    return handler();
  }

  if (rawKey.length < 8 || rawKey.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(rawKey)) {
    return NextResponse.json(
      { success: false, error: "Invalid Idempotency-Key format." },
      { status: 400 }
    );
  }

  const now = Date.now();
  pruneExpired(now);

  const storeKey = `${scope}:${rawKey}`;
  const payloadHash = hashPayload(parsedBody);
  const existing = idempotencyStore.get(storeKey);

  if (existing && now - existing.createdAt <= DEFAULT_TTL_MS) {
    if (existing.inFlight) {
      return NextResponse.json(
        { success: false, error: "Duplicate request is currently in progress." },
        { status: 409 }
      );
    }
    if (existing.payloadHash !== payloadHash) {
      return NextResponse.json(
        { success: false, error: "Idempotency-Key reused with a different request payload." },
        { status: 409 }
      );
    }
    return NextResponse.json(existing.body, {
      status: existing.status,
      headers: { "X-Idempotency-Replayed": "true" },
    });
  }

  idempotencyStore.set(storeKey, {
    payloadHash,
    status: 200,
    body: null,
    createdAt: now,
    inFlight: true,
  });

  try {
    const response = await handler();
    const cloned = response.clone();
    const jsonBody = await cloned.json().catch(() => null);

    if (response.status < 500 && jsonBody !== null) {
      idempotencyStore.set(storeKey, {
        payloadHash,
        status: response.status,
        body: jsonBody,
        createdAt: Date.now(),
        inFlight: false,
      });
    } else {
      idempotencyStore.delete(storeKey);
    }

    return response;
  } catch (err) {
    idempotencyStore.delete(storeKey);
    throw err;
  }
}
