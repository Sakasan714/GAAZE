"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseDateInput, str, type ActionResult } from "@/lib/utils";

export async function createEmail(fd: FormData) {
  await requireUser();
  const e = await db.emailDraft.create({
    data: { name: str(fd.get("name")) || "Untitled email", scheduledAt: parseDateInput(fd.get("date")) },
  });
  redirect(`/admin/emails/${e.id}`);
}

export async function saveEmail(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  await db.emailDraft.update({
    where: { id: str(fd.get("id")) },
    data: {
      name: str(fd.get("name")) || "Untitled email",
      subject: str(fd.get("subject")),
      previewText: str(fd.get("previewText")),
      body: str(fd.get("body")),
      status: str(fd.get("status")) as "DRAFT" | "READY" | "SENT",
      scheduledAt: parseDateInput(fd.get("scheduledAt")),
    },
  });
  revalidatePath("/admin/emails");
  return { ok: true, message: "Email saved" };
}

export async function deleteEmail(fd: FormData) {
  await requireUser();
  await db.emailDraft.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin/emails");
  redirect("/admin/emails");
}
