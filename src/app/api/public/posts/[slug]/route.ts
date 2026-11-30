import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { liveWhere } from "@/lib/utils";
import { json, options } from "@/lib/public-api";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const preview = new URL(req.url).searchParams.get("preview") === "1" && !!(await getCurrentUser());
  const post = await db.post.findFirst({
    where: { slug, ...(preview ? {} : liveWhere()) },
    include: { category: { select: { name: true, slug: true } }, author: { select: { name: true } } },
  });
  if (!post) return json(req, { error: "Not found" }, { status: 404 });
  return json(
    req,
    {
      slug: post.slug,
      title: post.title,
      status: preview ? post.status : undefined,
      excerpt: post.excerpt,
      bodyHtml: post.body,
      coverImageUrl: post.coverImageUrl || null,
      tags: post.tags,
      products: post.products,
      category: post.category,
      author: post.author?.name ?? null,
      publishedAt: post.publishAt,
      updatedAt: post.updatedAt,
      seo: { title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt, image: post.coverImageUrl || null },
    },
    { cache: !preview },
  );
}
