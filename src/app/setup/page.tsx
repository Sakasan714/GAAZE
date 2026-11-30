import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { setupFirstAdmin } from "../auth-actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AuthShell } from "@/components/auth-shell";
import { Field, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if ((await db.user.count()) > 0) redirect("/login");
  return (
    <AuthShell title="Welcome to GAAZE CMS" subtitle="Create the first admin account. You can invite the rest of the team afterwards.">
      <ActionForm action={setupFirstAdmin} className="space-y-4">
        <Field label="Your name">
          <input name="name" required autoFocus className={inputCls} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required className={inputCls} />
        </Field>
        <Field label="Password" hint="At least 8 characters">
          <input name="password" type="password" minLength={8} required className={inputCls} />
        </Field>
        <SubmitButton className="w-full">Create admin account</SubmitButton>
      </ActionForm>
    </AuthShell>
  );
}
