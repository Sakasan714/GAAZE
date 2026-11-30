import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

function csvCell(v: string) {
  // Quote, escape quotes, and neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const source = req.nextUrl.searchParams.get("source") ?? "";
  const subs = await db.subscriber.findMany({
    where: {
      ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {}),
      ...(source ? { source } : {}),
    },
    orderBy: { createdAt: "asc" },
  });
  const rows = [
    ["Email", "Name", "Source", "Signed up"],
    ...subs.map((s) => [s.email, s.name, s.source, s.createdAt.toISOString()]),
  ];
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="gaaze-waitlist-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
