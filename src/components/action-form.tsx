"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/utils";
import { btn } from "./ui";
import { cn } from "@/lib/utils";

const PendingContext = createContext(false);

/**
 * A form bound to a server action returning {ok, message}; shows the result as a toast.
 * Submits via onSubmit (not the `action` prop) so React doesn't reset fields afterwards —
 * a failed save keeps everything the user typed.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [visible, setVisible] = useState(false);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    if (!state) return;
    setVisible(true);
    if (state.ok && resetOnSuccess) setFormKey((k) => k + 1);
    const t = setTimeout(() => setVisible(false), state.ok ? 2500 : 8000);
    return () => clearTimeout(t);
  }, [state, resetOnSuccess]);

  return (
    <form
      key={formKey}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(fd));
      }}
    >
      <PendingContext.Provider value={pending}>{children}</PendingContext.Provider>
      {state && visible && (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-50 rounded-md px-4 py-2.5 text-sm shadow-lg",
            state.ok ? "bg-ink text-white" : "bg-red-600 text-white",
          )}
        >
          {state.message}
        </div>
      )}
    </form>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
  name,
  value,
  className,
}: {
  children: React.ReactNode;
  variant?: keyof typeof btn;
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending: formPending } = useFormStatus();
  const ctxPending = useContext(PendingContext);
  const pending = formPending || ctxPending;
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={cn(btn[variant], className)}>
      {pending ? "Saving…" : children}
    </button>
  );
}

/** Small standalone form for a one-click action (delete, duplicate…) with optional confirm prompt. */
export function ActionButton({
  action,
  children,
  confirm,
  variant = "secondary",
  fields = {},
}: {
  action: (formData: FormData) => Promise<void>;
  children: React.ReactNode;
  confirm?: string;
  variant?: keyof typeof btn;
  fields?: Record<string, string>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton variant={variant}>{children}</SubmitButton>
    </form>
  );
}

/** Input/textarea with a live character counter that turns red past the limit. */
export function CountedInput({
  name,
  defaultValue,
  limit,
  recommended,
  multiline,
  rows = 4,
  placeholder,
  className,
}: {
  name: string;
  defaultValue?: string;
  limit: number;
  recommended?: boolean;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const over = value.length > limit;
  const cls = cn(
    "w-full rounded-md border bg-white px-3 py-2 text-sm outline-none focus:ring-1",
    over ? "border-red-400 focus:ring-red-400" : "border-line focus:border-ink focus:ring-ink",
    className,
  );
  return (
    <div>
      {multiline ? (
        <textarea name={name} rows={rows} value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} className={cls} />
      ) : (
        <input name={name} value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} className={cls} />
      )}
      <div className={cn("mt-1 text-right text-xs", over ? "font-medium text-red-600" : "text-muted")}>
        {value.length} / {limit}
        {over && (recommended ? " — longer than recommended" : " — over the limit")}
      </div>
    </div>
  );
}
