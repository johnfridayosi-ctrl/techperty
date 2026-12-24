import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { getCurrentUser, isAdminUser } from "@/lib/session";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  sanitizeFilename,
  sanitizeUploadFolder,
  validateImageBuffer,
} from "@/lib/upload-security";
import { COOKIE_NAME } from "@shared/const";

function hasCloudinaryCredentials(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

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
    const allowedFormatsRaw = (formData.get("allowedFormats") as string | null) || "";

    if (folder === "techperty/events" && !isAdminUser(user)) {
      return NextResponse.json({ error: "Admin privileges required for event flyers" }, { status: 403 });
    }

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const safeName = sanitizeFilename(file.name || "image");
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let detectedFormat: string;
    try {
      detectedFormat = validateImageBuffer(buffer);
      if (allowedFormatsRaw.trim()) {
        const allowedSet = new Set(
          allowedFormatsRaw
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .map((s) => (s === "jpg" ? "jpeg" : s))
        );
        if (!allowedSet.has(detectedFormat)) {
          return NextResponse.json(
            { error: "Only PNG or JPG/JPEG image files are allowed for this upload." },
            { status: 400 }
          );
        }
      }
    } catch (validationErr: any) {
      return NextResponse.json(
        { error: validationErr?.message || "Invalid image file." },
        { status: 400 }
      );
    }

    if (hasCloudinaryCredentials()) {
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
    }

    // Secure local storage fallback (magic-byte verified, served via /api/media with nosniff headers)
    const folderSlug = folder.replace(/^techperty\//, "");
    const ext = detectedFormat === "jpeg" ? "jpg" : detectedFormat;
    const storedName = `${user.id}_${Date.now()}_${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const targetDir = path.join(process.cwd(), "data", "uploads", folderSlug);
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, storedName), buffer);

    return NextResponse.json({
      success: true,
      url: `/api/media/${folderSlug}/${storedName}`,
      publicId: `${folder}/${storedName}`,
      format: detectedFormat,
    });
  } catch (error: any) {
    console.error("[API Upload] Upload error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to upload image" },
      { status: 500 }
    );
  }
}
