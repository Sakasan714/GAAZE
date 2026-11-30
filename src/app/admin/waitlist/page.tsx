import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Card, EmptyState, Field, PageHeader, Table, btn, inputBase, inputCls } from "@/components/ui";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { addSubscriber, deleteSubscriber } from "./actions";

const DAY = 86400000;

export default async function WaitlistPage({ searchParams }: { searchParams: Promise<{ q?: string; source?: string }> }) {
  const { q = "", source = "" } = await searchParams;
  const where = {
    ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] } : {}),
    ...(source ? { source } : {}),
  };
  const [subs, total, sources, recent] = await Promise.all([
    db.subscriber.findMany({ where, orderBy: { createdAt: "desc" }, take: 500 }),
    db.subscriber.count(),
    db.subscriber.groupBy({ by: ["source"], _count: true, orderBy: { _count: { source: "desc" } } }),
    db.subscriber.findMany({ where: { createdAt: { gte: new Date(Date.now() - 14 * DAY) } }, select: { createdAt: true } }),
  ]);

  // Signups per day, last 14 days
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 14 }, (_, i) => {
    const start = new Date(today.getTime() - (13 - i) * DAY);
    const end = new Date(start.getTime() + DAY);
    return { start, count: recent.filter((r) => r.createdAt >= start && r.createdAt < end).length };
  });
  const max = Math.max(1, ...days.map((d) => d.count));
  const week = days.slice(7).reduce((a, d) => a + d.count, 0);

  const exportHref = `/api/waitlist/export?${new URLSearchParams({ ...(q && { q }), ...(source && { source }) })}`;

  return (
    <>
      <PageHeader
        title="Waitlist"
        description="Signups from your site (via the public API) and manual adds. Export as CSV for your email tool."
        actions={<a href={exportHref} className={btn.primary}>Export CSV</a>}
      />
      <div className="mb-6 grid gap-4 md:grid-cols-[200px_200px_1fr]">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-muted">Total signups</p>
          <p className="mt-1 text-3xl font-semibold">{total.toLocaleString()}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-muted">Last 7 days</p>
          <p className="mt-1 text-3xl font-semibold">{week.toLocaleString()}</p>
        </Card>
        <Card className="p-4">
          <p className="mb-2 text-xs uppercase tracking-wide text-muted">Daily signups · 14 days</p>
          <div className="flex h-14 items-end gap-1">
            {days.map((d) => (
              <div key={d.start.toISOString()} className="group relative flex-1">
                <div className="rounded-sm bg-brand" style={{ height: `${Math.max(2, (d.count / max) * 56)}px`, opacity: d.count ? 1 : 0.2 }} />
                <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] text-white group-hover:block">
                  {d.start.toLocaleDateString("en-US", { month: "short", day: "numeric" })}: {d.count}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          <form className="mb-3 flex flex-wrap gap-2">
            <input name="q" defaultValue={q} placeholder="Search email or name…" className={`${inputBase} w-full sm:w-64`} />
            <select name="source" defaultValue={source} className={`${inputBase} w-44`}>
              <option value="">All sources</option>
              {sources.map((s) => <option key={s.source} value={s.source}>{s.source} ({s._count})</option>)}
            </select>
            <button className={btn.secondary}>Filter</button>
            {(q || source) && <Link href="/admin/waitlist" className={btn.ghost}>Clear</Link>}
          </form>
          {subs.length === 0 ? (
            <EmptyState title={total ? "No matches" : "No signups yet"}>
              {!total && "Once your site posts to /api/public/waitlist, signups appear here."}
            </EmptyState>
          ) : (
            <Table head={["Email", "Name", "Source", "Joined", ""]}>
              {subs.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-medium">{s.email}</td>
                  <td className="px-4 py-2.5 text-muted">{s.name || "—"}</td>
                  <td className="px-4 py-2.5 text-muted">{s.source}</td>
                  <td className="px-4 py-2.5 text-muted">{formatDate(s.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <ActionButton action={deleteSubscriber} fields={{ id: s.id }} variant="ghost" confirm={`Remove ${s.email}?`}>Remove</ActionButton>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </div>
        <Card className="h-fit p-4">
          <h2 className="mb-3 font-medium">Add manually</h2>
          <ActionForm action={addSubscriber} resetOnSuccess className="space-y-3">
            <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
            <Field label="Name"><input name="name" className={inputCls} /></Field>
            <Field label="Source"><input name="source" placeholder="e.g. popup event" className={inputCls} /></Field>
            <SubmitButton className="w-full">Add</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
