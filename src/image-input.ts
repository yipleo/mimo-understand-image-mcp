import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const MAX_IMAGE_BYTES = 50 * 1024 * 1024;

const MIME_BY_EXTENSION: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp"
};

export async function normalizeImageInput(imageSource: string): Promise<string> {
  const trimmed = imageSource.trim();

  if (/^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) {
    return trimmed;
  }

  const path = trimmed.startsWith("file://") ? fileURLToPath(trimmed) : trimmed;
  const mimeType = mimeTypeForPath(path);
  const fileStats = await stat(path);

  if (fileStats.size > MAX_IMAGE_BYTES) {
    throw new Error("Image file is too large. MiMo image understanding supports up to 50 MB per image.");
  }

  const data = await readFile(path);
  return `data:${mimeType};base64,${data.toString("base64")}`;
}

function mimeTypeForPath(path: string): string {
  const lower = path.toLowerCase();
  const extension = Object.keys(MIME_BY_EXTENSION).find((candidate) => lower.endsWith(candidate));

  if (!extension) {
    throw new Error("Unsupported image format. Supported formats: JPEG, PNG, GIF, WebP, BMP.");
  }

  return MIME_BY_EXTENSION[extension];
}
