import { NextRequest, NextResponse } from "next/server";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { getCurrentUser } from "@/lib/session";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  sanitizeFilename,
  sanitizeUploadFolder,
  validateImageBuffer,
} from "@/lib/upload-security";
import { COOKIE_NAME } from "@shared/const";

export async function POST(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "upload", "upload");
    if (rateLimited) return rateLimited;

    const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
    const authHeader = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const user = await getCurrentUser(cookieToken || authHeader);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = sanitizeUploadFolder(formData.get("folder") as string | null);

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const safeName = sanitizeFilename(file.name || "image");
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let detectedFormat: string;
    try {
      detectedFormat = validateImageBuffer(buffer);
    } catch (validationErr: any) {
      return NextResponse.json(
        { error: validationErr?.message || "Invalid image file." },
        { status: 400 }
      );
    }

    const result = await uploadToCloudinary(buffer, {
      folder,
      resource_type: "image",
      format: detectedFormat,
      public_id: `${user.id}_${Date.now()}_${safeName.replace(/\.[^.]+$/, "")}`,
    });

    return NextResponse.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
    });
  } catch (error: any) {
    console.error("[API Upload] Cloudinary upload error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to upload image" },
      { status: 500 }
    );
  }
}
