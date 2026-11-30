import Link from "next/link";
import { cn } from "@/lib/utils";

/** Input styling without a width — combine with your own w-* class. */
export const inputBase =
  "rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-ink focus:ring-1 focus:ring-ink disabled:opacity-60";
export const inputCls = `w-full ${inputBase}`;

const btnBase =
  "inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 cursor-pointer";
export const btn = {
  primary: `${btnBase} bg-ink text-white hover:bg-black/80`,
  secondary: `${btnBase} border border-line bg-white hover:bg-canvas`,
  danger: `${btnBase} border border-red-200 bg-white text-red-700 hover:bg-red-50`,
  ghost: `${btnBase} hover:bg-black/5`,
};

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-lg border border-line bg-white", className)}>{children}</div>;
}

export function Field({
  label,
  hint,
  children,
  className,
  group,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Set for composite controls (pickers, editors) that contain their own buttons — renders a labelled group instead of a <label>. */
  group?: boolean;
}) {
  const inner = (
    <>
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </>
  );
  return group ? (
    <div role="group" aria-label={label} className={cn("block", className)}>
      {inner}
    </div>
  ) : (
    <label className={cn("block", className)}>{inner}</label>
  );
}

const badgeColors: Record<string, string> = {
  DRAFT: "bg-stone-100 text-stone-700",
  IDEA: "bg-violet-50 text-violet-700",
  READY: "bg-sky-50 text-sky-700",
  SCHEDULED: "bg-amber-50 text-amber-800",
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  LIVE: "bg-emerald-50 text-emerald-700",
  POSTED: "bg-emerald-50 text-emerald-700",
  SENT: "bg-emerald-50 text-emerald-700",
  ADMIN: "bg-ink text-white",
  EDITOR: "bg-stone-100 text-stone-700",
  INSTAGRAM: "bg-pink-50 text-pink-700",
  TIKTOK: "bg-cyan-50 text-cyan-800",
};

export function Badge({ value, label }: { value: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        badgeColors[value] ?? "bg-stone-100 text-stone-700",
      )}
    >
      {label ?? value.charAt(0) + value.slice(1).toLowerCase()}
    </span>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Card className="px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </Card>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </Card>
  );
}

export function TitleLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium hover:underline">
      {children}
    </Link>
  );
}
