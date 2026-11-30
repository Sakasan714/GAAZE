import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { makeKey, publicUrlFor, putObject, useS3, validateUpload } from "@/lib/storage";

const select = { id: true, url: true, filename: true, mimeType: true, alt: true, size: true, tags: true, createdAt: true };

export async function GET(req: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const items = await db.media.findMany({
    where: q
      ? { OR: [{ filename: { contains: q, mode: "insensitive" } }, { alt: { contains: q, mode: "insensitive" } }, { tags: { has: q.toLowerCase() } }] }
      : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    select,
  });
  return NextResponse.json(items);
}

/**
 * Two modes:
 *  - multipart form with `file` → stored by the server (local disk dev mode)
 *  - JSON { key, filename, mimeType, size } → registers a file already PUT to the bucket via presigned URL
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (req.headers.get("content-type")?.includes("application/json")) {
    const { key, filename, mimeType, size } = await req.json();
    if (!useS3 || typeof key !== "string" || !/^\d{4}-\d{2}\/[a-z0-9-]+\.[a-z0-9]+$/.test(key)) {
      return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
    }
    const err = validateUpload(String(mimeType), Number(size));
    if (err) return NextResponse.json({ error: err }, { status: 400 });
    const media = await db.media.create({
      data: { filename: String(filename).slice(0, 200), storageKey: key, url: publicUrlFor(key), mimeType, size: Number(size), uploadedById: user.id },
      select,
    });
    return NextResponse.json(media);
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  const err = validateUpload(file.type, file.size);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const key = makeKey(file.name);
  const url = await putObject(key, Buffer.from(await file.arrayBuffer()), file.type);
  const media = await db.media.create({
    data: { filename: file.name, storageKey: key, url, mimeType: file.type, size: file.size, uploadedById: user.id },
    select,
  });
  return NextResponse.json(media);
}
