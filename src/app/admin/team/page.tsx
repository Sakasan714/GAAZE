import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { addUser, removeUser, resetPassword, setRole } from "./actions";

export default async function TeamPage() {
  const me = await requireUser();
  if (me.role !== "ADMIN") redirect("/admin");
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <>
      <PageHeader title="Team" description="Admins manage the team and settings. Editors can create, edit and publish all content." />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id} className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="mr-auto">
                  <p className="font-medium">
                    {u.name} {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
                  </p>
                  <p className="text-sm text-muted">{u.email} · joined {formatDate(u.createdAt)}</p>
                </div>
                <Badge value={u.role} label={u.role === "ADMIN" ? "Admin" : "Editor"} />
              </div>
              {u.id !== me.id && (
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-muted hover:text-ink">Manage</summary>
                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <ActionForm action={setRole} className="flex items-end gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <Field label="Role">
                        <select name="role" defaultValue={u.role} className={inputCls}>
                          <option value="EDITOR">Editor</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </Field>
                      <SubmitButton variant="secondary">Update</SubmitButton>
                    </ActionForm>
                    <ActionForm action={resetPassword} resetOnSuccess className="flex items-end gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <Field label="New password">
                        <input name="password" type="text" minLength={8} required className={inputCls} />
                      </Field>
                      <SubmitButton variant="secondary">Reset</SubmitButton>
                    </ActionForm>
                    <ActionForm action={removeUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <SubmitButton variant="danger">Remove</SubmitButton>
                    </ActionForm>
                  </div>
                </details>
              )}
            </Card>
          ))}
        </div>
        <Card className="h-fit p-4">
          <h2 className="mb-3 font-medium">Add teammate</h2>
          <ActionForm action={addUser} resetOnSuccess className="space-y-3">
            <Field label="Name"><input name="name" required className={inputCls} /></Field>
            <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
            <Field label="Role">
              <select name="role" className={inputCls}>
                <option value="EDITOR">Editor</option>
                <option value="ADMIN">Admin</option>
              </select>
            </Field>
            <Field label="Temporary password" hint="Share it privately; they can change it in Settings.">
              <input name="password" type="text" minLength={8} required className={inputCls} />
            </Field>
            <SubmitButton className="w-full">Add teammate</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
