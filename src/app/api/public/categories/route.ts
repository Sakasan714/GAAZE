import { db } from "@/lib/db";
import { json, options } from "@/lib/public-api";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function GET(req: Request) {
  const categories = await db.category.findMany({ select: { name: true, slug: true }, orderBy: { name: "asc" } });
  return json(req, { categories });
}
