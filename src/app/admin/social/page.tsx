import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Badge, Card, PageHeader, btn, inputBase, inputCls } from "@/components/ui";
import { MediaThumb } from "@/components/media-picker";
import { createSocial } from "./actions";
import { StatusMover } from "./status-mover";

const COLUMNS = [
  { status: "IDEA", label: "Ideas" },
  { status: "DRAFT", label: "Drafting" },
  { status: "READY", label: "Ready to post" },
  { status: "POSTED", label: "Posted" },
] as const;

export default async function SocialPage({ searchParams }: { searchParams: Promise<{ channel?: string }> }) {
  const { channel } = await searchParams;
  const items = await db.socialPost.findMany({
    where: channel === "INSTAGRAM" || channel === "TIKTOK" ? { channel } : {},
    orderBy: [{ scheduledAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    include: { assignee: { select: { name: true } } },
  });

  return (
    <>
      <PageHeader title="Social drafts" description="Plan Instagram and TikTok posts. Post manually, then mark them as posted." />
      <Card className="mb-6 p-4">
        <form action={createSocial} className="flex flex-wrap gap-2">
          <input name="title" required placeholder="Idea, e.g. Behind-the-scenes packaging reel" className={`${inputCls} max-w-md flex-1`} />
          <select name="channel" className={`${inputBase} w-36`}>
            <option value="INSTAGRAM">Instagram</option>
            <option value="TIKTOK">TikTok</option>
          </select>
          <button className={btn.primary}>+ Add</button>
        </form>
      </Card>
      <div className="mb-4 flex gap-1">
        {[["", "All channels"], ["INSTAGRAM", "Instagram"], ["TIKTOK", "TikTok"]].map(([v, l]) => (
          <Link key={v} href={v ? `?channel=${v}` : "?"} className={(channel ?? "") === v ? btn.primary : btn.ghost}>{l}</Link>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colItems = items.filter((i) => i.status === col.status);
          return (
            <div key={col.status} className="rounded-lg bg-black/[0.03] p-3">
              <p className="mb-3 flex justify-between px-1 text-sm font-medium">
                {col.label} <span className="text-muted">{colItems.length}</span>
              </p>
              <div className="space-y-2">
                {colItems.map((i) => (
                  <Card key={i.id} className="p-3">
                    <Link href={`/admin/social/${i.id}`} className="block">
                      {i.mediaUrls[0] && <MediaThumb url={i.mediaUrls[0]} className="mb-2 h-28 w-full rounded" />}
                      <p className="text-sm font-medium leading-snug hover:underline">{i.title}</p>
                    </Link>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <Badge value={i.channel} label={i.channel === "TIKTOK" ? "TikTok" : "Instagram"} />
                      <span>{i.format.charAt(0) + i.format.slice(1).toLowerCase()}</span>
                      {i.scheduledAt && <span>· {formatDate(i.scheduledAt)}</span>}
                      {i.assignee && <span>· {i.assignee.name}</span>}
                    </div>
                    <StatusMover id={i.id} status={i.status} />
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
