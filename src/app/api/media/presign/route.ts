import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { makeKey, presignPut, useS3, validateUpload } from "@/lib/storage";

/** Returns a presigned upload URL when bucket storage is configured; otherwise {mode:"local"}. */
export async function POST(req: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!useS3) return NextResponse.json({ mode: "local" });
  const { filename, mimeType, size } = await req.json();
  const err = validateUpload(String(mimeType), Number(size));
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const key = makeKey(String(filename));
  return NextResponse.json({ mode: "s3", key, uploadUrl: await presignPut(key, mimeType) });
}
