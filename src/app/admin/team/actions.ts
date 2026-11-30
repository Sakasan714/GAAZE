"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { str, type ActionResult } from "@/lib/utils";

export async function addUser(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const password = str(fd.get("password"));
  const role = str(fd.get("role")) === "ADMIN" ? "ADMIN" : "EDITOR";
  if (!name || !email.includes("@")) return { ok: false, message: "Name and a valid email are required" };
  if (password.length < 8) return { ok: false, message: "Temporary password must be at least 8 characters" };
  try {
    await db.user.create({ data: { name, email, role, passwordHash: await bcrypt.hash(password, 10) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, message: "Someone with that email already has an account" };
    throw e;
  }
  revalidatePath("/admin/team");
  return { ok: true, message: `${name} added — share their email and temporary password with them` };
}

async function otherAdminsExist(excludeId: string) {
  return (await db.user.count({ where: { role: "ADMIN", id: { not: excludeId } } })) > 0;
}

export async function setRole(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = str(fd.get("id"));
  const role = str(fd.get("role")) === "ADMIN" ? "ADMIN" : "EDITOR";
  if (role === "EDITOR" && !(await otherAdminsExist(id))) return { ok: false, message: "The workspace needs at least one admin" };
  await db.user.update({ where: { id }, data: { role } });
  revalidatePath("/admin/team");
  return { ok: true, message: "Role updated" };
}

export async function resetPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const password = str(fd.get("password"));
  if (password.length < 8) return { ok: false, message: "Password must be at least 8 characters" };
  await db.user.update({ where: { id: str(fd.get("id")) }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  return { ok: true, message: "Password reset" };
}

export async function removeUser(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = str(fd.get("id"));
  if (id === me.id) return { ok: false, message: "You can't remove yourself" };
  if (!(await otherAdminsExist(id))) return { ok: false, message: "The workspace needs at least one admin" };
  await db.user.delete({ where: { id } });
  revalidatePath("/admin/team");
  return { ok: true, message: "User removed" };
}
