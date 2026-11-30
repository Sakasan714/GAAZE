"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseDateInput, parseList, slugify, str, type ActionResult } from "@/lib/utils";

export async function createPost(fd?: FormData) {
  const user = await requireUser();
  const date = parseDateInput(fd?.get("date") ?? null);
  const post = await db.post.create({
    data: { title: "Untitled post", slug: `untitled-${Date.now().toString(36)}`, authorId: user.id, publishAt: date },
  });
  redirect(`/admin/posts/${post.id}`);
}

export async function savePost(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireUser();
  const id = str(fd.get("id"));
  const title = str(fd.get("title")) || "Untitled post";
  const slug = slugify(str(fd.get("slug")) || title);
  const status = str(fd.get("status")) as "DRAFT" | "SCHEDULED" | "PUBLISHED";
  let publishAt = parseDateInput(fd.get("publishAt"));
  if (status === "SCHEDULED" && !publishAt) return { ok: false, message: "Pick a date to schedule this post" };
  if (status === "PUBLISHED" && !publishAt) publishAt = new Date();

  let products: unknown = [];
  try {
    products = JSON.parse(str(fd.get("products")) || "[]");
  } catch {}

  try {
    await db.post.update({
      where: { id },
      data: {
        title,
        slug,
        status,
        publishAt,
        excerpt: str(fd.get("excerpt")),
        body: str(fd.get("body")),
        coverImageUrl: str(fd.get("coverImageUrl")),
        categoryId: str(fd.get("categoryId")) || null,
        authorId: str(fd.get("authorId")) || null,
        tags: parseList(str(fd.get("tags"))),
        products: products as Prisma.InputJsonValue,
        seoTitle: str(fd.get("seoTitle")),
        seoDescription: str(fd.get("seoDescription")),
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, message: `The URL slug "${slug}" is already used by another post` };
    }
    throw e;
  }
  revalidatePath("/admin/posts");
  revalidatePath(`/admin/posts/${id}`);
  return { ok: true, message: status === "PUBLISHED" ? "Saved & published" : "Saved" };
}

export async function deletePost(fd: FormData) {
  await requireUser();
  await db.post.delete({ where: { id: str(fd.get("id")) } });
  revalidatePath("/admin/posts");
  redirect("/admin/posts");
}
