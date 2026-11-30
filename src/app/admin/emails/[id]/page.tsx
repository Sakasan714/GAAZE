import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { emailHtml } from "@/lib/email-html";
import { toLocalInput } from "@/lib/utils";
import { Card, Field, inputCls } from "@/components/ui";
import { ActionButton, ActionForm, CountedInput, SubmitButton } from "@/components/action-form";
import { RichTextEditor } from "@/components/rich-text";
import { deleteEmail, saveEmail } from "../actions";
import { CopyHtml } from "./copy-html";

export default async function EditEmail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [email, subscribers] = await Promise.all([db.emailDraft.findUnique({ where: { id } }), db.subscriber.count()]);
  if (!email) notFound();
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/emails" className="text-sm text-muted hover:text-ink">← All emails</Link>
        <ActionButton action={deleteEmail} fields={{ id }} variant="danger" confirm="Delete this email draft?">Delete</ActionButton>
      </div>
      <ActionForm action={saveEmail} className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <input type="hidden" name="id" value={email.id} />
        <div className="space-y-5">
          <input name="name" defaultValue={email.name} className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none" />
          <Card className="space-y-4 p-4">
            <Field label="Subject line" hint="Under ~50 characters avoids getting cut off on phones.">
              <CountedInput name="subject" defaultValue={email.subject} limit={50} recommended />
            </Field>
            <Field label="Preview text" hint="The grey line shown after the subject in most inboxes.">
              <CountedInput name="previewText" defaultValue={email.previewText} limit={90} recommended />
            </Field>
          </Card>
          <RichTextEditor name="body" defaultValue={email.body} placeholder="Write your email…" />
        </div>
        <div>
          <Card className="space-y-4 p-4 lg:sticky lg:top-6">
            <Field label="Status">
              <select name="status" defaultValue={email.status} className={inputCls}>
                <option value="DRAFT">Draft</option>
                <option value="READY">Ready to send</option>
                <option value="SENT">Sent</option>
              </select>
            </Field>
            <Field label="Planned send time">
              <input type="datetime-local" name="scheduledAt" defaultValue={toLocalInput(email.scheduledAt)} className={inputCls} />
            </Field>
            <SubmitButton className="w-full">Save</SubmitButton>
            <hr className="border-line" />
            <p className="text-sm text-muted">
              Audience: <b className="text-ink">{subscribers}</b> waitlist signups.{" "}
              <Link href="/admin/waitlist" className="underline">Export list</Link>
            </p>
            <CopyHtml html={emailHtml(email)} subject={email.subject} />
            <p className="text-xs text-muted">Copies the last saved version as email-ready HTML. Save first if you&apos;ve made changes.</p>
          </Card>
        </div>
      </ActionForm>
    </>
  );
}
