import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader, Table, TitleLink, btn, inputCls } from "@/components/ui";
import { createEmail } from "./actions";

export default async function EmailsPage() {
  const emails = await db.emailDraft.findMany({ orderBy: [{ scheduledAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }] });
  return (
    <>
      <PageHeader
        title="Launch emails"
        description="Draft emails here, then copy the HTML into Klaviyo, Mailchimp or Shopify Email to send to the waitlist."
      />
      <Card className="mb-6 p-4">
        <form action={createEmail} className="flex flex-wrap gap-2">
          <input name="name" required placeholder="Internal name, e.g. Launch day announcement" className={`${inputCls} max-w-md flex-1`} />
          <button className={btn.primary}>+ New email</button>
        </form>
      </Card>
      {emails.length === 0 ? (
        <EmptyState title="No emails yet">A typical launch sequence: teaser → early access → launch day → last chance.</EmptyState>
      ) : (
        <Table head={["Email", "Subject line", "Status", "Send date"]}>
          {emails.map((e) => (
            <tr key={e.id}>
              <td className="px-4 py-3"><TitleLink href={`/admin/emails/${e.id}`}>{e.name}</TitleLink></td>
              <td className="max-w-xs truncate px-4 py-3 text-muted">{e.subject || "—"}</td>
              <td className="px-4 py-3"><Badge value={e.status} /></td>
              <td className="px-4 py-3 text-muted">{formatDate(e.scheduledAt, true)}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
