import "server-only";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const useS3 = Boolean(process.env.S3_BUCKET);

let s3: S3Client | null = null;
function client() {
  if (!s3) {
    s3 = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
      },
    });
  }
  return s3;
}

export const LOCAL_DIR = path.join(process.cwd(), "uploads");

export async function putObject(key: string, body: Buffer, contentType: string): Promise<string> {
  if (useS3) {
    await client().send(
      new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: body, ContentType: contentType }),
    );
    const base = (process.env.S3_PUBLIC_URL || "").replace(/\/$/, "");
    return `${base}/${key}`;
  }
  const file = path.join(LOCAL_DIR, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  return `/uploads/${key}`;
}

export async function deleteObject(key: string) {
  if (useS3) {
    await client().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
    return;
  }
  await unlink(path.join(LOCAL_DIR, key)).catch(() => {});
}

export function publicUrlFor(key: string) {
  if (!useS3) return `/uploads/${key}`;
  return `${(process.env.S3_PUBLIC_URL || "").replace(/\/$/, "")}/${key}`;
}

/** Presigned PUT URL so browsers upload straight to the bucket (bypasses serverless body limits). */
export async function presignPut(key: string, contentType: string) {
  return getSignedUrl(
    client(),
    new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, ContentType: contentType }),
    { expiresIn: 600 },
  );
}

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

export function validateUpload(mimeType: string, size: number): string | null {
  const isImage = mimeType.startsWith("image/");
  const isVideo = mimeType.startsWith("video/");
  if (!isImage && !isVideo) return "Only images and videos can be uploaded";
  if (mimeType === "image/svg+xml") return "SVG uploads aren't allowed (they can contain scripts). Use PNG or WebP.";
  if (isImage && size > MAX_IMAGE_BYTES) return "Images must be under 15 MB";
  if (isVideo && size > MAX_VIDEO_BYTES) return "Videos must be under 500 MB";
  return null;
}

export function makeKey(filename: string) {
  const ext = (filename.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
  const base = filename.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "file";
  return `${new Date().toISOString().slice(0, 7)}/${base}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}
