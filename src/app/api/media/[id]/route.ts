import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { deleteObject } from "@/lib/storage";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const media = await db.media.update({
    where: { id },
    data: {
      alt: typeof body.alt === "string" ? body.alt.slice(0, 300) : undefined,
      tags: Array.isArray(body.tags) ? body.tags.map((t: string) => String(t).trim().toLowerCase()).filter(Boolean) : undefined,
    },
  });
  return NextResponse.json(media);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const media = await db.media.delete({ where: { id } });
  await deleteObject(media.storageKey);
  return NextResponse.json({ ok: true });
}
