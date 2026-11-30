import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, isLive } from "@/lib/utils";
import { Badge, EmptyState, PageHeader, Table, TitleLink, btn } from "@/components/ui";
import { createPost } from "./actions";

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const posts = await db.post.findMany({
    where: status ? { status: status as "DRAFT" } : {},
    orderBy: [{ publishAt: { sort: "desc", nulls: "first" } }, { updatedAt: "desc" }],
    include: { author: { select: { name: true } }, category: { select: { name: true } } },
  });
  const filters = [["", "All"], ["DRAFT", "Drafts"], ["SCHEDULED", "Scheduled"], ["PUBLISHED", "Published"]];
  return (
    <>
      <PageHeader
        title="Blog posts"
        description="Articles and announcements. Scheduled posts go live automatically."
        actions={<form action={createPost}><button className={btn.primary}>+ New post</button></form>}
      />
      <div className="mb-4 flex gap-1">
        {filters.map(([v, l]) => (
          <Link key={v} href={v ? `?status=${v}` : "?"} className={(status ?? "") === v ? btn.primary : btn.ghost}>{l}</Link>
        ))}
      </div>
      {posts.length === 0 ? (
        <EmptyState title="No posts yet">Write your first launch announcement.</EmptyState>
      ) : (
        <Table head={["Title", "Status", "Category", "Author", "Publish date"]}>
          {posts.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3">
                <TitleLink href={`/admin/posts/${p.id}`}>{p.title}</TitleLink>
                <p className="text-xs text-muted">/{p.slug}</p>
              </td>
              <td className="px-4 py-3">
                <Badge value={p.status} />
                {p.status === "SCHEDULED" && isLive(p.status, p.publishAt) && <span className="ml-1"><Badge value="LIVE" /></span>}
              </td>
              <td className="px-4 py-3 text-muted">{p.category?.name ?? "—"}</td>
              <td className="px-4 py-3 text-muted">{p.author?.name ?? "—"}</td>
              <td className="px-4 py-3 text-muted">{formatDate(p.publishAt, true)}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
