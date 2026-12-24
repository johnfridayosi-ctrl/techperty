export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_UPLOAD_FOLDERS = new Set([
  "techperty/uploads",
  "techperty/images",
  "techperty/avatars",
  "techperty/courses",
  "techperty/announcements",
  "techperty/adverts",
  "techperty/events",
  "techperty/opportunities",
]);

export type ValidImageFormat = "jpeg" | "png" | "gif" | "webp";

/**
 * Inspects actual magic bytes of a Buffer to detect safe raster image formats.
 * Explicitly rejects SVG, HTML, PHP, JS, shell scripts, and unknown binary payloads.
 */
export function detectImageFormatFromMagicBytes(buf: Buffer): ValidImageFormat | null {
  if (!buf || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }

  // GIF87a / GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return "gif";
  }

  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}

/**
 * Checks whether a buffer begins with an active script/HTML signature (polyglot defense).
 */
export function containsScriptOrHtmlSignature(buf: Buffer): boolean {
  const head = buf.subarray(0, 512).toString("utf8").toLowerCase();
  return (
    head.includes("<script") ||
    head.includes("<?php") ||
    head.includes("<svg") ||
    head.includes("<!doctype html") ||
    head.includes("<html") ||
    head.startsWith("#!/")
  );
}

/**
 * Validates an image buffer for size, magic bytes, and absence of script signatures.
 */
export function validateImageBuffer(buf: Buffer): ValidImageFormat {
  if (!buf || buf.length === 0) {
    throw new Error("Empty image file.");
  }
  if (buf.length > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("Image size exceeds the 5 MB limit.");
  }
  if (containsScriptOrHtmlSignature(buf)) {
    throw new Error("Invalid file content detected.");
  }
  const format = detectImageFormatFromMagicBytes(buf);
  if (!format) {
    throw new Error("Only verified JPEG, PNG, GIF, or WebP images are permitted.");
  }
  return format;
}

/**
 * Validates a base64 image data URI and decodes it to a Buffer for magic-byte inspection.
 */
export function validateBase64ImageDataUri(dataUri: string): {
  buffer: Buffer;
  format: ValidImageFormat;
} {
  if (!dataUri || typeof dataUri !== "string") {
    throw new Error("No image data provided.");
  }
  const match = /^data:image\/(jpeg|jpg|png|gif|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUri.trim()
  );
  if (!match) {
    throw new Error("Only base64-encoded JPEG, PNG, GIF, or WebP images are allowed.");
  }
  const buffer = Buffer.from(match[2], "base64");
  const format = validateImageBuffer(buffer);
  return { buffer, format };
}

/**
 * Validates a PDF base64 payload (%PDF- magic bytes and 10 MB cap).
 */
export function validatePdfBase64(contentBase64: string, filename: string): {
  safeFilename: string;
  cleanBase64: string;
} {
  const safeFilename = sanitizeFilename(filename, ".pdf");
  if (!safeFilename.toLowerCase().endsWith(".pdf")) {
    throw new Error("Only PDF files (.pdf) are allowed.");
  }

  const stripped = (contentBase64 || "").replace(/^data:application\/pdf;[^,]*base64,/i, "").trim();
  if (!stripped || !/^[A-Za-z0-9+/=]+$/.test(stripped)) {
    throw new Error("Invalid base64 PDF payload.");
  }

  const buf = Buffer.from(stripped, "base64");
  if (buf.length === 0 || buf.length > MAX_PDF_UPLOAD_BYTES) {
    throw new Error("PDF must be between 1 byte and 10 MB.");
  }
  if (buf.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("File header is not a valid PDF document.");
  }
  if (containsScriptOrHtmlSignature(buf)) {
    throw new Error("Potentially unsafe file content rejected.");
  }

  return { safeFilename, cleanBase64: stripped };
}

/**
 * Restricts upload folders to a strict allowlist (prevents path traversal).
 */
export function sanitizeUploadFolder(folder?: string | null): string {
  const normalized = (folder || "techperty/uploads").trim().replace(/\\/g, "/");
  if (ALLOWED_UPLOAD_FOLDERS.has(normalized)) {
    return normalized;
  }
  return "techperty/uploads";
}

/**
 * Strips path traversal, null bytes, and special characters from filenames.
 */
export function sanitizeFilename(rawName: string, defaultExt = ""): string {
  const base = (rawName || "file")
    .replace(/\0/g, "")
    .split(/[/\\]/)
    .pop() || "file";

  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/\.{2,}/g, ".");
  if (!cleaned || cleaned === "." || cleaned === "..") {
    return `upload_${Date.now()}${defaultExt}`;
  }
  return cleaned.slice(0, 120);
}
