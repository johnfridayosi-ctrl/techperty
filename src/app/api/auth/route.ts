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

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUserAction();
    return NextResponse.json({ user, success: true });
  } catch (err: any) {
    return NextResponse.json({ user: null, success: false, error: err?.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action = "login", email, password, name, referredByCode, code, newPassword } = body;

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
        secure: false,
        httpOnly: false,
      });
      return res;
    }

    if (action === "signup") {
      const result = await signUpAction({ name, email, password, referredByCode });
      if (!result.success) {
        return NextResponse.json(result, { status: 400 });
      }
      const token = result.openId || (result.user as any)?.openId || String(result.id);
      const res = NextResponse.json(result);
      if (token) {
        res.cookies.set(COOKIE_NAME, token, {
          path: "/",
          maxAge: ONE_YEAR_MS / 1000,
          sameSite: "lax",
          secure: false,
          httpOnly: false,
        });
      }
      return res;
    }

    // Default: Login
    const result = await loginAction({ email, password });
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    const token = result.openId || (result.user as any)?.openId || String(result.id);
    const res = NextResponse.json(result);
    if (token) {
      res.cookies.set(COOKIE_NAME, token, {
        path: "/",
        maxAge: ONE_YEAR_MS / 1000,
        sameSite: "lax",
        secure: false,
        httpOnly: false,
      });
    }
    return res;
  } catch (err: any) {
    console.error("[API Auth Error]", err);
    return NextResponse.json({ success: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}
