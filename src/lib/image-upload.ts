import { createUploadPolicy } from "@3yearsz/media";

export const IMAGE_MAX_SIZE = 10 * 1024 * 1024;
export const IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]);

// The local API accepts files without a suffix and verifies the actual byte count.
export const imageUpload = createUploadPolicy({ mimeTypes: [...IMAGE_TYPES], maxBytes: IMAGE_MAX_SIZE });
