import { db } from "@/lib/db";
import { liveWhere } from "@/lib/utils";
import { json, options } from "@/lib/public-api";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function GET(req: Request) {
  const pages = await db.page.findMany({
    where: liveWhere(),
    select: { slug: true, title: true, seoTitle: true, seoDescription: true, updatedAt: true },
    orderBy: { title: "asc" },
  });
  return json(req, { pages });
}
