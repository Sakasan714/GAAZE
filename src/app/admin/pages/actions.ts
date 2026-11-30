"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseDateInput, slugify, str, type ActionResult } from "@/lib/utils";

export async function createPage(fd: FormData) {
  await requireUser();
  const title = str(fd.get("title")) || "Untitled page";
  let slug = slugify(title) || "page";
  if (await db.page.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const page = await db.page.create({ data: { title, slug } });
  redirect(`/admin/pages/${page.id}`);
}

export async function savePage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  const id = str(fd.get("id"));
  const title = str(fd.get("title")) || "Untitled page";
  const rawSlug = str(fd.get("slug"));
  const slug = rawSlug === "/" || rawSlug === "home" ? "home" : slugify(rawSlug || title);
  const status = str(fd.get("status")) as "DRAFT" | "SCHEDULED" | "PUBLISHED";
  let publishAt = parseDateInput(fd.get("publishAt"));
  if (status === "SCHEDULED" && !publishAt) return { ok: false, message: "Pick a date to schedule this page" };
  if (status === "PUBLISHED" && !publishAt) publishAt = new Date();

  let blocks: Prisma.InputJsonValue = [];
  try {
    blocks = JSON.parse(str(fd.get("blocks")) || "[]");
  } catch {
    return { ok: false, message: "Could not read page content" };
  }

  try {
    await db.page.update({
      where: { id },
      data: {
        title,
        slug,
        status,
        publishAt,
        blocks,
        seoTitle: str(fd.get("seoTitle")),
        seoDescription: str(fd.get("seoDescription")),
        seoImageUrl: str(fd.get("seoImageUrl")),
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, message: `Another page already uses the slug "${slug}"` };
    }
    throw e;
  }
  revalidatePath("/admin/pages");
  return { ok: true, message: "Page saved" };
}

export async function duplicatePage(fd: FormData) {
  await requireUser();
  const src = await db.page.findUniqueOrThrow({ where: { id: str(fd.get("id")) } });
  const copy = await db.page.create({
    data: {
      title: `${src.title} (copy)`,
      slug: `${src.slug}-copy-${Date.now().toString(36)}`,
      blocks: src.blocks as Prisma.InputJsonValue,
      seoTitle: src.seoTitle,
      seoDescription: src.seoDescription,
      seoImageUrl: src.seoImageUrl,
    },
  });
  redirect(`/admin/pages/${copy.id}`);
}

export async function deletePage(fd: FormData) {
  await requireUser();
  await db.page.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin/pages");
  redirect("/admin/pages");
}
