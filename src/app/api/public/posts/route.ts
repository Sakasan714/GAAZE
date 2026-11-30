import { db } from "@/lib/db";
import { liveWhere } from "@/lib/utils";
import { json, options } from "@/lib/public-api";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 20));
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const category = sp.get("category");
  const tag = sp.get("tag");
  const where = {
    ...liveWhere(),
    ...(category ? { category: { slug: category } } : {}),
    ...(tag ? { tags: { has: tag } } : {}),
  };
  const [posts, total] = await Promise.all([
    db.post.findMany({
      where,
      orderBy: { publishAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
      select: {
        slug: true, title: true, excerpt: true, coverImageUrl: true, publishAt: true, tags: true,
        category: { select: { name: true, slug: true } },
        author: { select: { name: true } },
      },
    }),
    db.post.count({ where }),
  ]);
  return json(req, {
    posts: posts.map((p) => ({ ...p, publishedAt: p.publishAt, publishAt: undefined, author: p.author?.name ?? null })),
    page,
    totalPages: Math.ceil(total / limit),
    total,
  });
}
