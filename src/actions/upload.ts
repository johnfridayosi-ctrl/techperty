"use server";

import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary";
import { requireAdmin, requireUser } from "@/lib/session";
import {
  sanitizeFilename,
  sanitizeUploadFolder,
  validateBase64ImageDataUri,
  validateImageBuffer,
} from "@/lib/upload-security";

/**
 * Upload an image using FormData (authenticated + magic-byte validated)
 */
export async function uploadImageAction(formData: FormData) {
  try {
    const user = await requireUser();
    const file = formData.get("file") as File | null;
    const folder = sanitizeUploadFolder(formData.get("folder") as string | null);

    if (!file) {
      throw new Error("No image file was provided");
    }

    const safeName = sanitizeFilename(file.name || "image");
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detectedFormat = validateImageBuffer(buffer);

    const result = await uploadToCloudinary(buffer, {
      folder,
      resource_type: "image",
      format: detectedFormat,
      public_id: `${user.id}_${Date.now()}_${safeName.replace(/\.[^.]+$/, "")}`,
    });

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
    };
  } catch (error: any) {
    console.error("[UploadAction] Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to upload image to Cloudinary",
    };
  }
}

/**
 * Upload an image using a base64 data URI string (authenticated + magic-byte validated)
 */
export async function uploadBase64ImageAction(input: {
  dataUri: string;
  folder?: string;
}) {
  try {
    const user = await requireUser();
    const { buffer, format } = validateBase64ImageDataUri(input?.dataUri);
    const folder = sanitizeUploadFolder(input?.folder || "techperty/images");

    const result = await uploadToCloudinary(buffer, {
      folder,
      resource_type: "image",
      format,
      public_id: `${user.id}_${Date.now()}`,
    });

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error: any) {
    console.error("[UploadBase64] Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to upload image",
    };
  }
}

/**
 * Delete an image by publicId (Admin-only to prevent arbitrary asset deletion)
 */
export async function deleteImageAction(publicId: string) {
  try {
    await requireAdmin();
    if (!publicId || typeof publicId !== "string" || publicId.includes("..")) {
      throw new Error("Invalid publicId");
    }

    const deleted = await deleteFromCloudinary(publicId);
    return { success: deleted };
  } catch (error: any) {
    return { success: false, error: error?.message };
  }
}
