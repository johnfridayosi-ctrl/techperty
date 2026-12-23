import { NextRequest, NextResponse } from "next/server";
import {
  loginAction,
  signUpAction,
  logoutAction,
  getCurrentUserAction,
  requestPasswordResetAction,
  resetPasswordAction,
  requestEmailVerificationAction,
  verifyEmailAction,
} from "@/actions/auth";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyRecaptchaToken } from "@/lib/recaptcha";
import { withIdempotency } from "@/lib/idempotency";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "auth-get", "api");
    if (rateLimited) return rateLimited;

    const cookieToken = request.cookies.get(COOKIE_NAME)?.value;
    const authHeader = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const user = await getCurrentUserAction(cookieToken || authHeader);
    return NextResponse.json({ user, success: true });
  } catch (err: any) {
    return NextResponse.json({ user: null, success: false, error: err?.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      action = "login",
      email,
      password,
      name,
      referredByCode,
      code,
      newPassword,
      recaptchaToken,
    } = body;

    const isOtpAction =
      action === "recover-password" ||
      action === "forgot-password" ||
      action === "reset-password" ||
      action === "request-verify-email" ||
      action === "verify-email";

    if (action !== "logout") {
      const rateLimited = enforceRateLimit(
        request,
        `auth:${action}`,
        isOtpAction ? "otp" : "auth",
        typeof email === "string" ? email : undefined
      );
      if (rateLimited) return rateLimited;
    }

    const requiresCaptcha =
      action === "login" ||
      action === "signup" ||
      action === "recover-password" ||
      action === "forgot-password" ||
      action === "request-verify-email";

    if (requiresCaptcha) {
      const captchaCheck = await verifyRecaptchaToken(
        recaptchaToken,
        getClientIp(request),
        action
      );
      if (!captchaCheck.success) {
        return NextResponse.json(
          { success: false, error: captchaCheck.error || "reCAPTCHA verification failed." },
          { status: 400 }
        );
      }
    }

    return withIdempotency(request, `auth:${action}`, body, async () => {
      if (action === "recover-password" || action === "forgot-password") {
        const result = await requestPasswordResetAction({ email });
        return NextResponse.json(result, { status: result.success ? 200 : 400 });
      }

      if (action === "reset-password") {
        const result = await resetPasswordAction({
          email,
          code,
          newPassword: newPassword || password,
        });
        return NextResponse.json(result, { status: result.success ? 200 : 400 });
      }

      if (action === "request-verify-email") {
        const result = await requestEmailVerificationAction({ email });
        return NextResponse.json(result, { status: result.success ? 200 : 400 });
      }

      if (action === "verify-email") {
        const result = await verifyEmailAction({ email, code });
        return NextResponse.json(result, { status: result.success ? 200 : 400 });
      }

      if (action === "logout") {
        await logoutAction();
        const res = NextResponse.json({ success: true });
        res.cookies.set(COOKIE_NAME, "", {
          path: "/",
          maxAge: 0,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          httpOnly: false,
        });
        return res;
      }

      if (action === "signup") {
        const result = await signUpAction({ name, email, password, referredByCode });
        if (!result.success) {
          return NextResponse.json(result, { status: 400 });
        }
        const token = result.token;
        const res = NextResponse.json(result);
        if (token) {
          res.cookies.set(COOKIE_NAME, token, {
            path: "/",
            maxAge: ONE_YEAR_MS / 1000,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            httpOnly: false,
          });
        }
        return res;
      }

      // Default: Login
      const result = await loginAction({ email, password });
      if (!result.success) {
        return NextResponse.json(result, { status: 401 });
      }

      const token = result.token;
      const res = NextResponse.json(result);
      if (token) {
        res.cookies.set(COOKIE_NAME, token, {
          path: "/",
          maxAge: ONE_YEAR_MS / 1000,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          httpOnly: false,
        });
      }
      return res;
    });
  } catch (err: any) {
    console.error("[API Auth Error]", err);
    return NextResponse.json({ success: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}
