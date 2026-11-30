export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Value for <input type="datetime-local"> from a Date (local time). */
export function toLocalInput(d: Date | null | undefined) {
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function parseDateInput(v: FormDataEntryValue | null): Date | null {
  if (!v || typeof v !== "string" || !v.trim()) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export function str(v: FormDataEntryValue | null, fallback = "") {
  return typeof v === "string" ? v.trim() : fallback;
}

export function formatDate(d: Date | null | undefined, withTime = false) {
  if (!d) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

/** A post/page is live if published, or scheduled with a publish time that has passed. */
export function isLive(status: string, publishAt: Date | null) {
  if (status === "PUBLISHED") return true;
  if (status === "SCHEDULED") return !!publishAt && publishAt <= new Date();
  return false;
}

export function parseList(v: string) {
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Prisma filter matching live posts/pages (same rule as isLive). */
export function liveWhere() {
  return {
    OR: [
      { status: "PUBLISHED" as const },
      { status: "SCHEDULED" as const, publishAt: { lte: new Date() } },
    ],
  };
}

export type ActionResult = { ok: boolean; message: string } | null;
