"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { parseDateInput, slugify, str, type ActionResult } from "@/lib/utils";

export async function saveLaunchDate(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const d = parseDateInput(fd.get("launchDate"));
  if (!d) {
    await db.setting.deleteMany({ where: { key: "launchDate" } });
  } else {
    await db.setting.upsert({ where: { key: "launchDate" }, create: { key: "launchDate", value: d.toISOString() }, update: { value: d.toISOString() } });
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: d ? "Launch date saved" : "Launch date cleared" };
}

export async function addMilestone(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  const title = str(fd.get("title"));
  const date = parseDateInput(fd.get("date"));
  if (!title || !date) return { ok: false, message: "Milestone needs a title and date" };
  await db.milestone.create({ data: { title, date, note: str(fd.get("note")) } });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Milestone added" };
}

export async function deleteMilestone(fd: FormData) {
  await requireUser();
  await db.milestone.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin", "layout");
}

export async function addCategory(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  const name = str(fd.get("name"));
  if (!name) return { ok: false, message: "Enter a category name" };
  const slug = slugify(name);
  if (await db.category.findUnique({ where: { slug } })) return { ok: false, message: "That category already exists" };
  await db.category.create({ data: { name, slug } });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Category added" };
}

export async function deleteCategory(fd: FormData) {
  await requireUser();
  await db.category.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin/settings");
}

export async function changeMyPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireUser();
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(str(fd.get("current")), user.passwordHash))) return { ok: false, message: "Current password is wrong" };
  const next = str(fd.get("next"));
  if (next.length < 8) return { ok: false, message: "New password must be at least 8 characters" };
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  return { ok: true, message: "Password changed" };
}
