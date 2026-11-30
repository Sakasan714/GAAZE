"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { CalKind } from "@/lib/calendar";

/** Move an item to a new date (ISO string). Keeps status unchanged. */
export async function rescheduleItem(kind: CalKind, id: string, iso: string) {
  await requireUser();
  const date = new Date(iso);
  if (isNaN(date.getTime())) throw new Error("Invalid date");
  switch (kind) {
    case "page":
      await db.page.update({ where: { id }, data: { publishAt: date } });
      break;
    case "post":
      await db.post.update({ where: { id }, data: { publishAt: date } });
      break;
    case "social":
      await db.socialPost.update({ where: { id }, data: { scheduledAt: date } });
      break;
    case "email":
      await db.emailDraft.update({ where: { id }, data: { scheduledAt: date } });
      break;
    case "milestone":
      await db.milestone.update({ where: { id }, data: { date } });
      break;
  }
  revalidatePath("/admin", "layout");
}
