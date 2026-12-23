export interface RecaptchaVerifyResult {
  success: boolean;
  skipped?: boolean;
  score?: number;
  error?: string;
}

/**
 * Verifies a Google reCAPTCHA v2 or v3 token server-side against
 * https://www.google.com/recaptcha/api/siteverify.
 *
 * When RECAPTCHA_SECRET_KEY is configured, a valid token is strictly required.
 * Set RECAPTCHA_REQUIRED="true" to fail closed even if the secret key is missing.
 */
export async function verifyRecaptchaToken(
  token: string | undefined | null,
  remoteIp?: string,
  expectedAction?: string
): Promise<RecaptchaVerifyResult> {
  const secretKey = process.env.RECAPTCHA_SECRET_KEY?.trim();
  const forceRequired = process.env.RECAPTCHA_REQUIRED === "true";

  if (!secretKey) {
    if (forceRequired) {
      return {
        success: false,
        error: "reCAPTCHA is not configured on the server.",
      };
    }
    return { success: true, skipped: true };
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return {
      success: false,
      error: "Please complete the reCAPTCHA verification.",
    };
  }

  try {
    const params = new URLSearchParams({
      secret: secretKey,
      response: trimmedToken,
    });
    if (remoteIp && remoteIp !== "unknown") {
      params.set("remoteip", remoteIp);
    }

    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.success !== true) {
      return {
        success: false,
        error: "reCAPTCHA verification failed. Please try again.",
      };
    }

    // Support reCAPTCHA v3 score and action checks when present
    if (typeof data.score === "number" && data.score < 0.5) {
      return {
        success: false,
        score: data.score,
        error: "Suspicious automated activity detected. Please try again.",
      };
    }

    if (expectedAction && data.action && data.action !== expectedAction) {
      return {
        success: false,
        error: "reCAPTCHA action mismatch.",
      };
    }

    return {
      success: true,
      score: typeof data.score === "number" ? data.score : undefined,
    };
  } catch (err) {
    console.error("[reCAPTCHA] Verification error:", err);
    return {
      success: false,
      error: "Could not verify reCAPTCHA challenge. Please try again.",
    };
  }
}
