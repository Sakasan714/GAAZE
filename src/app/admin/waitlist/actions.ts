"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { str, type ActionResult } from "@/lib/utils";

export async function addSubscriber(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  const email = str(fd.get("email")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "That doesn't look like an email address" };
  const existing = await db.subscriber.findUnique({ where: { email } });
  if (existing) return { ok: false, message: "Already on the waitlist" };
  await db.subscriber.create({ data: { email, name: str(fd.get("name")), source: str(fd.get("source")) || "manual" } });
  revalidatePath("/admin/waitlist");
  return { ok: true, message: "Added to waitlist" };
}

export async function deleteSubscriber(fd: FormData) {
  await requireUser();
  await db.subscriber.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin/waitlist");
}
