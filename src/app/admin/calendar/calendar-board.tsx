"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import {
  addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek,
} from "date-fns";
import type { CalItem, CalKind } from "@/lib/calendar";
import { btn } from "@/components/ui";
import { cn } from "@/lib/utils";
import { rescheduleItem } from "./actions";

const KIND: Record<CalKind, { label: string; dot: string; chip: string }> = {
  page: { label: "Pages", dot: "bg-indigo-500", chip: "border-indigo-200 bg-indigo-50 text-indigo-900" },
  post: { label: "Blog", dot: "bg-amber-500", chip: "border-amber-200 bg-amber-50 text-amber-900" },
  social: { label: "Social", dot: "bg-pink-500", chip: "border-pink-200 bg-pink-50 text-pink-900" },
  email: { label: "Email", dot: "bg-teal-500", chip: "border-teal-200 bg-teal-50 text-teal-900" },
  milestone: { label: "Milestones", dot: "bg-stone-700", chip: "border-stone-300 bg-stone-100 text-stone-900" },
};
const DONE = new Set(["PUBLISHED", "POSTED", "SENT"]);

type CreateAction = (fd: FormData) => Promise<void>;

export function CalendarBoard({
  items,
  launchDate,
  createActions,
}: {
  items: CalItem[];
  launchDate: string | null;
  createActions: { post: CreateAction; social: CreateAction; email: CreateAction };
}) {
  const launch = launchDate ? new Date(launchDate) : null;
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [hidden, setHidden] = useState<Set<CalKind>>(new Set());
  const [addingDay, setAddingDay] = useState<Date | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [, start] = useTransition();
  const [optimistic, moveOptimistic] = useOptimistic(items, (state, m: { kind: CalKind; id: string; date: string }) =>
    state.map((i) => (i.kind === m.kind && i.id === m.id ? { ...i, date: m.date } : i)),
  );

  const visible = optimistic.filter((i) => !hidden.has(i.kind));
  const dated = visible.filter((i) => i.date);
  const unscheduled = visible.filter((i) => !i.date && i.kind !== "milestone");

  const days = useMemo(() => {
    const s = view === "month" ? startOfWeek(startOfMonth(cursor)) : startOfWeek(cursor);
    const e = view === "month" ? endOfWeek(endOfMonth(cursor)) : endOfWeek(cursor);
    const out: Date[] = [];
    for (let d = s; d <= e; d = addDays(d, 1)) out.push(d);
    return out;
  }, [cursor, view]);

  const onDrop = (day: Date, raw: string) => {
    setDragOver(null);
    const { kind, id, date } = JSON.parse(raw) as { kind: CalKind; id: string; date: string | null };
    // Keep original time of day, or default to 10:00.
    const prev = date ? new Date(date) : null;
    const next = new Date(day);
    next.setHours(prev ? prev.getHours() : 10, prev ? prev.getMinutes() : 0, 0, 0);
    if (prev && next.getTime() === prev.getTime()) return;
    start(async () => {
      moveOptimistic({ kind, id, date: next.toISOString() });
      await rescheduleItem(kind, id, next.toISOString());
    });
  };

  const Chip = ({ item }: { item: CalItem }) => (
    <Link
      href={item.href}
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", JSON.stringify({ kind: item.kind, id: item.id, date: item.date }))}
      title={`${KIND[item.kind].label}${item.detail ? ` · ${item.detail}` : ""}${item.status ? ` · ${item.status.toLowerCase()}` : ""}`}
      className={cn(
        "block cursor-grab truncate rounded border px-1.5 py-0.5 text-[11px] leading-tight active:cursor-grabbing",
        KIND[item.kind].chip,
        DONE.has(item.status) && "opacity-55 line-through decoration-1",
      )}
    >
      {item.date && view === "week" && <span className="mr-1 opacity-70">{format(new Date(item.date), "h:mma").toLowerCase()}</span>}
      {item.title}
    </Link>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_240px]">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button className={btn.secondary} onClick={() => setCursor(view === "month" ? addMonths(cursor, -1) : addWeeks(cursor, -1))} aria-label="Previous">←</button>
          <button className={btn.secondary} onClick={() => setCursor(new Date())}>Today</button>
          <button className={btn.secondary} onClick={() => setCursor(view === "month" ? addMonths(cursor, 1) : addWeeks(cursor, 1))} aria-label="Next">→</button>
          {launch && <button className={btn.ghost} onClick={() => setCursor(launch)}>Launch day</button>}
          <h2 className="ml-2 text-lg font-semibold">
            {view === "month" ? format(cursor, "MMMM yyyy") : `${format(days[0], "MMM d")} – ${format(days[6], "MMM d, yyyy")}`}
          </h2>
          <div className="ml-auto flex rounded-md border border-line bg-white p-0.5">
            {(["month", "week"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cn("rounded px-3 py-1 text-sm capitalize", view === v && "bg-ink text-white")}>{v}</button>
            ))}
          </div>
        </div>
        <div className="mb-3 flex flex-wrap gap-3">
          {(Object.keys(KIND) as CalKind[]).map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={!hidden.has(k)}
                onChange={() => setHidden((h) => { const n = new Set(h); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
              />
              <span className={cn("h-2 w-2 rounded-full", KIND[k].dot)} />
              {KIND[k].label}
            </label>
          ))}
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <div className="grid grid-cols-7 border-b border-line text-center text-xs font-medium uppercase tracking-wide text-muted">
            {days.slice(0, 7).map((d) => <div key={d.toISOString()} className="py-2">{format(d, "EEE")}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = day.toISOString();
              const dayItems = dated.filter((i) => isSameDay(new Date(i.date!), day)).sort((a, b) => a.date!.localeCompare(b.date!));
              const isLaunch = launch && isSameDay(launch, day);
              return (
                <div
                  key={key}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(key); }}
                  onDragLeave={() => setDragOver((k) => (k === key ? null : k))}
                  onDrop={(e) => { e.preventDefault(); onDrop(day, e.dataTransfer.getData("text/plain")); }}
                  className={cn(
                    "group relative min-w-0 border-b border-r border-line p-1.5 [&:nth-child(7n)]:border-r-0",
                    view === "month" ? "min-h-28" : "min-h-80",
                    view === "month" && !isSameMonth(day, cursor) && "bg-canvas/70 text-muted",
                    isLaunch && "bg-brand/10",
                    dragOver === key && "bg-sky-50 ring-2 ring-inset ring-sky-300",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs", isToday(day) && "bg-ink font-semibold text-white")}>
                      {format(day, "d")}
                    </span>
                    {isLaunch && <span className="rounded bg-brand px-1.5 text-[10px] font-bold uppercase tracking-wide text-white">Launch</span>}
                    <button
                      onClick={() => setAddingDay(day)}
                      className="hidden h-5 w-5 items-center justify-center rounded text-muted hover:bg-black/5 group-hover:flex"
                      aria-label={`Add item on ${format(day, "MMM d")}`}
                    >
                      +
                    </button>
                  </div>
                  <div className="space-y-1">
                    {dayItems.slice(0, view === "month" ? 4 : 50).map((i) => <Chip key={i.kind + i.id} item={i} />)}
                    {view === "month" && dayItems.length > 4 && (
                      <button onClick={() => { setCursor(day); setView("week"); }} className="text-[11px] text-muted hover:underline">
                        +{dayItems.length - 4} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <aside>
        <h3 className="mb-1 text-sm font-medium">Unscheduled</h3>
        <p className="mb-3 text-xs text-muted">Drag onto a day to schedule.</p>
        <div className="space-y-1.5">
          {unscheduled.length === 0 && <p className="text-sm text-muted">Everything has a date. 🎉</p>}
          {unscheduled.map((i) => <Chip key={i.kind + i.id} item={i} />)}
        </div>
      </aside>

      {addingDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={() => setAddingDay(null)}>
          <div className="w-full max-w-xs rounded-lg bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="mb-3 font-medium">Add on {format(addingDay, "EEEE, MMM d")}</p>
            {(
              [
                ["post", "Blog post", {}],
                ["social", "Instagram post", { channel: "INSTAGRAM" }],
                ["social", "TikTok video", { channel: "TIKTOK" }],
                ["email", "Email", {}],
              ] as const
            ).map(([k, label, extra]) => {
              const d = new Date(addingDay);
              d.setHours(10, 0, 0, 0);
              return (
                <form key={label} action={createActions[k]}>
                  <input type="hidden" name="date" value={format(d, "yyyy-MM-dd'T'HH:mm")} />
                  {Object.entries(extra).map(([n, v]) => <input key={n} type="hidden" name={n} value={v} />)}
                  <button className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm hover:bg-black/5">
                    <span className={cn("h-2 w-2 rounded-full", KIND[k].dot)} /> {label}
                  </button>
                </form>
              );
            })}
            <Link href="/admin/settings" className="flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-black/5">
              <span className={cn("h-2 w-2 rounded-full", KIND.milestone.dot)} /> Milestone (in Settings)
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
