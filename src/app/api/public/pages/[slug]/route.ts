import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { liveWhere } from "@/lib/utils";
import { json, options } from "@/lib/public-api";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // ?preview=1 lets signed-in editors see drafts.
  const preview = new URL(req.url).searchParams.get("preview") === "1" && !!(await getCurrentUser());
  const page = await db.page.findFirst({ where: { slug, ...(preview ? {} : liveWhere()) } });
  if (!page) return json(req, { error: "Not found" }, { status: 404 });
  return json(
    req,
    {
      slug: page.slug,
      title: page.title,
      status: preview ? page.status : undefined,
      blocks: page.blocks,
      seo: { title: page.seoTitle || page.title, description: page.seoDescription, image: page.seoImageUrl || null },
      publishedAt: page.publishAt,
      updatedAt: page.updatedAt,
    },
    { cache: !preview },
  );
}
