import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, Field, inputCls, btn } from "@/components/ui";
import { ActionButton, ActionForm, CountedInput, SubmitButton } from "@/components/action-form";
import { RichTextEditor } from "@/components/rich-text";
import { ImageField } from "@/components/media-picker";
import { ProductLinks } from "@/components/product-links";
import { PublishFields } from "@/components/status-fields";
import { deletePost, savePost } from "../actions";

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, categories, users] = await Promise.all([
    db.post.findUnique({ where: { id } }),
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!post) notFound();

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/posts" className="text-sm text-muted hover:text-ink">← All posts</Link>
        <ActionButton action={deletePost} fields={{ id }} variant="danger" confirm="Delete this post permanently?">Delete</ActionButton>
      </div>
      <ActionForm action={savePost} className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <input type="hidden" name="id" value={post.id} />
        <div className="space-y-5">
          <input
            name="title"
            defaultValue={post.title}
            placeholder="Post title"
            className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none"
          />
          <Field label="Excerpt" hint="Short summary shown in listings and previews.">
            <textarea name="excerpt" rows={2} defaultValue={post.excerpt} className={inputCls} />
          </Field>
          <RichTextEditor name="body" defaultValue={post.body} />
          <Card className="space-y-4 p-4">
            <h2 className="font-medium">Featured products</h2>
            <p className="text-sm text-muted">Reference products by name and Shopify link. Live Shopify sync is planned for v2.</p>
            <ProductLinks name="products" defaultValue={post.products as { name: string; url: string }[]} />
          </Card>
          <Card className="space-y-4 p-4">
            <h2 className="font-medium">SEO</h2>
            <Field label="SEO title" hint="Defaults to the post title. ~60 characters shows fully in Google.">
              <CountedInput name="seoTitle" defaultValue={post.seoTitle} limit={60} recommended />
            </Field>
            <Field label="Meta description" hint="Defaults to the excerpt.">
              <CountedInput name="seoDescription" defaultValue={post.seoDescription} limit={160} recommended multiline rows={2} />
            </Field>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="space-y-4 p-4 lg:sticky lg:top-6">
            <PublishFields status={post.status} publishAt={post.publishAt} />
            <SubmitButton className="w-full">Save</SubmitButton>
            <hr className="border-line" />
            <Field label="URL slug">
              <input name="slug" defaultValue={post.slug} className={inputCls} />
            </Field>
            <Field group label="Cover image">
              <ImageField name="coverImageUrl" defaultValue={post.coverImageUrl} />
            </Field>
            <Field label="Category" hint={<Link href="/admin/settings" className="underline">Manage categories</Link>}>
              <select name="categoryId" defaultValue={post.categoryId ?? ""} className={inputCls}>
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Tags" hint="Comma separated">
              <input name="tags" defaultValue={post.tags.join(", ")} className={inputCls} />
            </Field>
            <Field label="Author">
              <select name="authorId" defaultValue={post.authorId ?? ""} className={inputCls}>
                <option value="">—</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </Field>
            <a href={`/api/public/posts/${post.slug}?preview=1`} target="_blank" className={`${btn.ghost} w-full`}>View JSON preview ↗</a>
          </Card>
        </div>
      </ActionForm>
    </>
  );
}
