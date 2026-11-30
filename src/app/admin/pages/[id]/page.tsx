import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import type { Block } from "@/lib/blocks";
import { Card, Field, btn, inputCls } from "@/components/ui";
import { ActionButton, ActionForm, CountedInput, SubmitButton } from "@/components/action-form";
import { BlockEditor } from "@/components/block-editor";
import { ImageField } from "@/components/media-picker";
import { PublishFields } from "@/components/status-fields";
import { deletePage, duplicatePage, savePage } from "../actions";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = await db.page.findUnique({ where: { id } });
  if (!page) notFound();

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link href="/admin/pages" className="mr-auto text-sm text-muted hover:text-ink">← All pages</Link>
        <ActionButton action={duplicatePage} fields={{ id }}>Duplicate</ActionButton>
        <ActionButton action={deletePage} fields={{ id }} variant="danger" confirm="Delete this page permanently?">Delete</ActionButton>
      </div>
      <ActionForm action={savePage} className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <input type="hidden" name="id" value={page.id} />
        <div className="space-y-5">
          <input name="title" defaultValue={page.title} className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none" />
          <BlockEditor name="blocks" defaultValue={page.blocks as Block[]} />
        </div>
        <div>
          <Card className="space-y-4 p-4 lg:sticky lg:top-6">
            <PublishFields status={page.status} publishAt={page.publishAt} />
            <SubmitButton className="w-full">Save page</SubmitButton>
            <hr className="border-line" />
            <Field label="URL slug" hint='Use "home" for the homepage.'>
              <input name="slug" defaultValue={page.slug} className={inputCls} />
            </Field>
            <Field label="SEO title">
              <CountedInput name="seoTitle" defaultValue={page.seoTitle} limit={60} recommended />
            </Field>
            <Field label="Meta description">
              <CountedInput name="seoDescription" defaultValue={page.seoDescription} limit={160} recommended multiline rows={3} />
            </Field>
            <Field group label="Social share image">
              <ImageField name="seoImageUrl" defaultValue={page.seoImageUrl} />
            </Field>
            <a href={`/api/public/pages/${page.slug}?preview=1`} target="_blank" className={`${btn.ghost} w-full`}>View JSON preview ↗</a>
          </Card>
        </div>
      </ActionForm>
    </>
  );
}
