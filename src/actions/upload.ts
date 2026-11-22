"use server";

import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary";
import { getCurrentUser } from "@/lib/session";

/**
 * Upload an image using FormData (supports standard file input)
 */
export async function uploadImageAction(formData: FormData) {
  try {
    const file = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string) || "techperty/uploads";

    if (!file) {
      throw new Error("No image file was provided");
    }

    // Convert file to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadToCloudinary(buffer, {
      folder,
      resource_type: "image",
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
 * Upload an image using a base64 data URI string
 */
export async function uploadBase64ImageAction(input: {
  dataUri: string;
  folder?: string;
}) {
  try {
    if (!input.dataUri) {
      throw new Error("No image data provided");
    }

    const result = await uploadToCloudinary(input.dataUri, {
      folder: input.folder || "techperty/images",
      resource_type: "image",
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
 * Delete an image by publicId
 */
export async function deleteImageAction(publicId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    const deleted = await deleteFromCloudinary(publicId);
    return { success: deleted };
  } catch (error: any) {
    return { success: false, error: error?.message };
  }
}
