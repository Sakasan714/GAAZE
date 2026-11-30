import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getLaunchDate } from "@/lib/settings";
import { formatDate, toLocalInput } from "@/lib/utils";
import { Card, Field, PageHeader, inputBase, inputCls } from "@/components/ui";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { addCategory, addMilestone, changeMyPassword, deleteCategory, deleteMilestone, saveLaunchDate } from "./actions";

export default async function SettingsPage() {
  const me = await requireUser();
  const [launch, milestones, categories] = await Promise.all([
    getLaunchDate(),
    db.milestone.findMany({ orderBy: { date: "asc" } }),
    db.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { posts: true } } } }),
  ]);
  const isAdmin = me.role === "ADMIN";

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-medium">Launch date</h2>
          <p className="mb-4 text-sm text-muted">Drives the countdown on the dashboard and the launch marker on the calendar.</p>
          {isAdmin ? (
            <ActionForm action={saveLaunchDate} className="flex items-end gap-2">
              <Field label="Launch" className="flex-1">
                <input type="datetime-local" name="launchDate" defaultValue={toLocalInput(launch)} className={inputCls} />
              </Field>
              <SubmitButton>Save</SubmitButton>
            </ActionForm>
          ) : (
            <p className="text-sm">{launch ? formatDate(launch, true) : "Not set"} <span className="text-muted">(admins can change this)</span></p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-medium">Milestones</h2>
          <p className="mb-4 text-sm text-muted">Key moments on the calendar — samples arrive, photo shoot, press embargo lifts…</p>
          <ul className="mb-4 divide-y divide-line text-sm">
            {milestones.map((m) => (
              <li key={m.id} className="flex items-center gap-2 py-2">
                <span className="w-24 shrink-0 text-muted">{formatDate(m.date)}</span>
                <span className="mr-auto">{m.title}</span>
                <ActionButton action={deleteMilestone} fields={{ id: m.id }} variant="ghost">✕</ActionButton>
              </li>
            ))}
            {milestones.length === 0 && <li className="py-2 text-muted">No milestones yet.</li>}
          </ul>
          <ActionForm action={addMilestone} resetOnSuccess className="flex flex-wrap items-end gap-2">
            <input name="title" required placeholder="Milestone" className={`${inputBase} min-w-40 flex-1`} />
            <input name="date" type="date" required className={`${inputBase} w-40`} />
            <SubmitButton variant="secondary">Add</SubmitButton>
          </ActionForm>
        </Card>

        <Card className="p-5">
          <h2 className="font-medium">Blog categories</h2>
          <ul className="my-4 divide-y divide-line text-sm">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center gap-2 py-2">
                <span className="mr-auto">{c.name} <span className="text-muted">· {c._count.posts} posts</span></span>
                <ActionButton action={deleteCategory} fields={{ id: c.id }} variant="ghost" confirm={`Delete "${c.name}"? Posts keep existing without a category.`}>✕</ActionButton>
              </li>
            ))}
            {categories.length === 0 && <li className="py-2 text-muted">No categories yet.</li>}
          </ul>
          <ActionForm action={addCategory} resetOnSuccess className="flex gap-2">
            <input name="name" required placeholder="e.g. Product news" className={inputCls} />
            <SubmitButton variant="secondary">Add</SubmitButton>
          </ActionForm>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-medium">My password</h2>
          <ActionForm action={changeMyPassword} resetOnSuccess className="space-y-3">
            <Field label="Current password"><input name="current" type="password" required className={inputCls} /></Field>
            <Field label="New password"><input name="next" type="password" minLength={8} required className={inputCls} /></Field>
            <SubmitButton variant="secondary">Change password</SubmitButton>
          </ActionForm>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="font-medium">Public API</h2>
          <p className="mb-3 text-sm text-muted">Endpoints your storefront will use once it&apos;s built. Only live content is returned.</p>
          <ul className="space-y-1 font-mono text-xs">
            <li>GET  /api/public/pages · /api/public/pages/&#123;slug&#125;</li>
            <li>GET  /api/public/posts?category=&amp;tag=&amp;limit= · /api/public/posts/&#123;slug&#125;</li>
            <li>GET  /api/public/categories</li>
            <li>POST /api/public/waitlist  &#123; &quot;email&quot;, &quot;name&quot;?, &quot;source&quot;? &#125;</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
