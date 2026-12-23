import crypto from "node:crypto";
import { ONE_YEAR_MS } from "@shared/const";

const TOKEN_PREFIX = "rox1";

let warnedMissingSecret = false;

function getSessionSecret(): string {
  const explicit =
    process.env.SESSION_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim();

  if (explicit) return explicit;

  // Derive deterministic fallback from server-only secrets so restarts keep sessions valid
  // until SESSION_SECRET is explicitly provisioned in .env
  const fallbackMaterial =
    process.env.PAYSTACK_SECRET_KEY?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.CLOUDINARY_API_SECRET?.trim();

  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      "[Security] SESSION_SECRET is not set in .env; deriving session signing key from server config. Set SESSION_SECRET in production."
    );
  }

  return crypto
    .createHash("sha256")
    .update(`rox-session-v1:${fallbackMaterial || process.cwd()}`)
    .digest("hex");
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
}

/**
 * Creates a signed, expiring session token: rox1.<userId>.<expiresAtMs>.<hmacHex>
 */
export function signSessionToken(userId: number, ttlMs: number = ONE_YEAR_MS): string {
  const expiresAt = Date.now() + ttlMs;
  const payload = `${TOKEN_PREFIX}.${userId}.${expiresAt}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 signed session token in constant time.
 * Returns { userId, expiresAt } if valid and unexpired, or null otherwise.
 */
export function verifySessionToken(rawToken: string): { userId: number; expiresAt: number } | null {
  if (!rawToken || typeof rawToken !== "string") return null;

  const trimmed = decodeURIComponent(rawToken).replace(/^"(.*)"$/, "$1").trim();
  const parts = trimmed.split(".");
  if (parts.length !== 4) return null;

  const [prefix, userIdStr, expiresAtStr, sigHex] = parts;
  if (prefix !== TOKEN_PREFIX) return null;

  const userId = Number(userIdStr);
  const expiresAt = Number(expiresAtStr);
  if (!Number.isInteger(userId) || userId <= 0) return null;
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
  if (!/^[a-f0-9]{64}$/i.test(sigHex)) return null;

  const expectedHex = signPayload(`${prefix}.${userIdStr}.${expiresAtStr}`);
  const providedBuf = Buffer.from(sigHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  return { userId, expiresAt };
}
