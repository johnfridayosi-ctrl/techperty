import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_SUBFOLDERS = new Set([
  "uploads",
  "images",
  "avatars",
  "courses",
  "announcements",
  "adverts",
  "events",
  "opportunities",
]);

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  try {
    const { slug } = await context.params;
    if (!Array.isArray(slug) || slug.length !== 2) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const [folder, filename] = slug;
    if (!ALLOWED_SUBFOLDERS.has(folder)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = CONTENT_TYPES[ext];
    if (!contentType) {
      return NextResponse.json({ error: "Unsupported media type" }, { status: 400 });
    }

    const baseDir = path.resolve(process.cwd(), "data", "uploads", folder);
    const resolved = path.resolve(baseDir, filename);
    if (!resolved.startsWith(baseDir + path.sep)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const fileBuf = await fs.readFile(resolved);
    return new NextResponse(new Uint8Array(fileBuf), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }
}
