import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader, Table, TitleLink, btn, inputCls } from "@/components/ui";
import { createPage } from "./actions";

export default async function PagesList() {
  const pages = await db.page.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <>
      <PageHeader title="Website pages" description="Pages for the GAAZE storefront, built from content blocks and served through the API." />
      <Card className="mb-6 p-4">
        <form action={createPage} className="flex flex-wrap gap-2">
          <input name="title" required placeholder="New page title, e.g. Our story" className={`${inputCls} max-w-sm`} />
          <button className={btn.primary}>+ Create page</button>
        </form>
      </Card>
      {pages.length === 0 ? (
        <EmptyState title="No pages yet" />
      ) : (
        <Table head={["Page", "Status", "Last edited", "Publish date"]}>
          {pages.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3">
                <TitleLink href={`/admin/pages/${p.id}`}>{p.title}</TitleLink>
                <p className="text-xs text-muted">/{p.slug === "home" ? "" : p.slug}</p>
              </td>
              <td className="px-4 py-3"><Badge value={p.status} /></td>
              <td className="px-4 py-3 text-muted">{formatDate(p.updatedAt, true)}</td>
              <td className="px-4 py-3 text-muted">{formatDate(p.publishAt, true)}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
