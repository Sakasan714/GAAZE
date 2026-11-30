import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getCalendarItems, type CalKind } from "@/lib/calendar";
import { getLaunchDate } from "@/lib/settings";
import { formatDate } from "@/lib/utils";
import { Badge, Card, btn } from "@/components/ui";
import { Countdown } from "@/components/countdown";

const KIND_LABEL: Record<CalKind, string> = { page: "Page", post: "Blog", social: "Social", email: "Email", milestone: "Milestone" };
const DONE = new Set(["PUBLISHED", "POSTED", "SENT"]);
const DAY = 86400000;

export default async function Dashboard() {
  const user = await requireUser();
  const [launch, items, subs, subsWeek, readySocial, draftPosts] = await Promise.all([
    getLaunchDate(),
    getCalendarItems(),
    db.subscriber.count(),
    db.subscriber.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * DAY) } } }),
    db.socialPost.count({ where: { status: "READY" } }),
    db.post.count({ where: { status: "DRAFT" } }),
  ]);

  const now = Date.now();
  const upcoming = items
    .filter((i) => i.date && new Date(i.date).getTime() >= now - DAY / 2 && new Date(i.date).getTime() <= now + 14 * DAY)
    .sort((a, b) => a.date!.localeCompare(b.date!));
  // Not finished but due within 3 days (or overdue)
  const attention = items
    .filter((i) => i.kind !== "milestone" && i.date && !DONE.has(i.status) && i.status !== "SCHEDULED" && new Date(i.date).getTime() < now + 3 * DAY)
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const unscheduled = items.filter((i) => !i.date && i.kind !== "milestone").length;

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Hi {user.name.split(" ")[0]} 👋</h1>

      <div className="mb-6 grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="rounded-lg bg-ink p-6 text-white">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-white/60">GAAZE launch</p>
          {launch ? (
            <>
              <Countdown to={launch.toISOString()} />
              <p className="mt-3 text-sm text-white/60">{formatDate(launch, true)}</p>
            </>
          ) : (
            <p className="text-sm text-white/80">
              No launch date yet.{" "}
              <Link href="/admin/settings" className="underline">Set it in Settings</Link>
            </p>
          )}
        </div>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted">Waitlist</p>
          <p className="mt-1 text-3xl font-semibold">{subs.toLocaleString()}</p>
          <p className="text-sm text-muted">+{subsWeek} this week</p>
          <Link href="/admin/waitlist" className="mt-2 inline-block text-sm underline">View list</Link>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted">Pipeline</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><b>{readySocial}</b> social posts ready to post</li>
            <li><b>{draftPosts}</b> blog drafts</li>
            <li><b>{unscheduled}</b> items without a date</li>
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="font-medium">Next 14 days</h2>
            <Link href="/admin/calendar" className="text-sm text-muted hover:text-ink">Open calendar →</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Nothing scheduled in the next two weeks.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((i) => (
                <li key={i.kind + i.id}>
                  <Link href={i.href} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-canvas">
                    <span className="w-32 shrink-0 whitespace-nowrap text-muted">{formatDate(new Date(i.date!), true).replace(/, \d{4}/, "")}</span>
                    <span className="hidden w-16 shrink-0 text-xs text-muted sm:inline">{KIND_LABEL[i.kind]}</span>
                    <span className="mr-auto truncate">{i.title}</span>
                    {i.status && <Badge value={i.status} />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="space-y-6">
          <Card>
            <h2 className="border-b border-line px-5 py-3 font-medium">Needs attention</h2>
            {attention.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">All caught up — nothing unfinished is due in the next 3 days.</p>
            ) : (
              <ul className="divide-y divide-line">
                {attention.map((i) => (
                  <li key={i.kind + i.id}>
                    <Link href={i.href} className="block px-5 py-2.5 text-sm hover:bg-canvas">
                      <span className="font-medium">{i.title}</span>
                      <span className={new Date(i.date!).getTime() < now ? "block text-xs text-red-600" : "block text-xs text-muted"}>
                        {KIND_LABEL[i.kind]} · {i.status.toLowerCase()} · {new Date(i.date!).getTime() < now ? "overdue since" : "due"} {formatDate(new Date(i.date!), true)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 font-medium">Quick create</h2>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/posts" className={btn.secondary}>Blog post</Link>
              <Link href="/admin/social" className={btn.secondary}>Social idea</Link>
              <Link href="/admin/emails" className={btn.secondary}>Email</Link>
              <Link href="/admin/pages" className={btn.secondary}>Page</Link>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
