import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { login } from "../auth-actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AuthShell } from "@/components/auth-shell";
import { Field, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if ((await db.user.count()) === 0) redirect("/setup");
  if (await getCurrentUser()) redirect("/admin");
  const { next = "/admin" } = await searchParams;
  return (
    <AuthShell title="Sign in" subtitle="Content & launch HQ">
      <ActionForm action={login} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Email">
          <input name="email" type="email" required autoFocus className={inputCls} />
        </Field>
        <Field label="Password">
          <input name="password" type="password" required className={inputCls} />
        </Field>
        <SubmitButton className="w-full">Sign in</SubmitButton>
      </ActionForm>
    </AuthShell>
  );
}
