import { NextRequest, NextResponse } from "next/server";
import {
  signUpAsPartner,
  signInAsPartner,
  getMyPartnerProfile,
} from "@/actions/partners";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const partner = await getMyPartnerProfile();
    return NextResponse.json({ success: true, partner });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action = "signup", ...data } = body;

    if (action === "signin") {
      const result = await signInAsPartner({
        email: data.email,
        password: data.password,
      });

      const res = NextResponse.json(result, { status: result.success ? 200 : 400 });
      if (result.success && result.token) {
        res.cookies.set(COOKIE_NAME, result.token, {
          path: "/",
          maxAge: ONE_YEAR_MS / 1000,
          sameSite: "lax",
          secure: false,
          httpOnly: false,
        });
      }
      return res;
    }

    // Default: signup
    const result = await signUpAsPartner({
      name: data.name,
      email: data.email,
      password: data.password,
      businessName: data.businessName,
      category: data.category,
      location: data.location,
      city: data.city,
      state: data.state,
      phone: data.phone,
      websiteUrl: data.websiteUrl,
      description: data.description,
    });

    const res = NextResponse.json(result, { status: result.success ? 200 : 400 });
    if (result.success && result.token) {
      res.cookies.set(COOKIE_NAME, result.token, {
        path: "/",
        maxAge: ONE_YEAR_MS / 1000,
        sameSite: "lax",
        secure: false,
        httpOnly: false,
      });
    }
    return res;
  } catch (err: any) {
    console.error("[API Partners Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal partner server error" },
      { status: 500 }
    );
  }
}
