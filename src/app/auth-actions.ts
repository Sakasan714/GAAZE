"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { str, type ActionResult } from "@/lib/utils";

async function startSession(user: { id: string; role: "ADMIN" | "EDITOR"; name: string }) {
  const token = await signSession({ userId: user.id, role: user.role, name: user.name });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
}

function safeNext(next: string) {
  return next.startsWith("/admin") ? next : "/admin";
}

export async function login(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const email = str(fd.get("email")).toLowerCase();
  const password = str(fd.get("password"));
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { ok: false, message: "Wrong email or password" };
  }
  await startSession(user);
  redirect(safeNext(str(fd.get("next"))));
}

/** Creates the first admin. Only works while there are no users. */
export async function setupFirstAdmin(_: ActionResult, fd: FormData): Promise<ActionResult> {
  if ((await db.user.count()) > 0) return { ok: false, message: "Setup has already been completed" };
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const password = str(fd.get("password"));
  if (!name || !email.includes("@")) return { ok: false, message: "Enter your name and a valid email" };
  if (password.length < 8) return { ok: false, message: "Password must be at least 8 characters" };
  const user = await db.user.create({
    data: { name, email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
  });
  await startSession(user);
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
