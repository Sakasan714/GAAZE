"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseDateInput, str, type ActionResult } from "@/lib/utils";

const FORMATS = {
  INSTAGRAM: ["POST", "CAROUSEL", "REEL", "STORY"],
  TIKTOK: ["VIDEO"],
} as const;

export async function createSocial(fd: FormData) {
  await requireUser();
  const channel = str(fd.get("channel")) === "TIKTOK" ? "TIKTOK" : "INSTAGRAM";
  const item = await db.socialPost.create({
    data: {
      title: str(fd.get("title")) || "Untitled idea",
      channel,
      format: channel === "TIKTOK" ? "VIDEO" : "POST",
      scheduledAt: parseDateInput(fd.get("date")),
    },
  });
  redirect(`/admin/social/${item.id}`);
}

export async function saveSocial(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  const id = str(fd.get("id"));
  const channel = str(fd.get("channel")) === "TIKTOK" ? "TIKTOK" : "INSTAGRAM";
  let format = str(fd.get("format")) as (typeof FORMATS)[keyof typeof FORMATS][number];
  if (!(FORMATS[channel] as readonly string[]).includes(format)) format = FORMATS[channel][0];
  let mediaUrls: string[] = [];
  try {
    mediaUrls = JSON.parse(str(fd.get("mediaUrls")) || "[]");
  } catch {}
  const status = str(fd.get("status")) as "IDEA" | "DRAFT" | "READY" | "POSTED";

  await db.socialPost.update({
    where: { id },
    data: {
      title: str(fd.get("title")) || "Untitled",
      channel,
      format,
      status,
      caption: str(fd.get("caption")),
      hashtags: str(fd.get("hashtags")),
      mediaUrls,
      scheduledAt: parseDateInput(fd.get("scheduledAt")),
      postedUrl: str(fd.get("postedUrl")),
      notes: str(fd.get("notes")),
      assigneeId: str(fd.get("assigneeId")) || null,
    },
  });
  revalidatePath("/admin/social");
  return { ok: true, message: "Saved" };
}

export async function setSocialStatus(id: string, status: "IDEA" | "DRAFT" | "READY" | "POSTED") {
  await requireUser();
  await db.socialPost.update({ where: { id }, data: { status } });
  revalidatePath("/admin/social");
}

export async function deleteSocial(fd: FormData) {
  await requireUser();
  await db.socialPost.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin/social");
  redirect("/admin/social");
}
