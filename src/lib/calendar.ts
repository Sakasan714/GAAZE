import "server-only";
import { db } from "./db";

export type CalKind = "page" | "post" | "social" | "email" | "milestone";

export type CalItem = {
  kind: CalKind;
  id: string;
  title: string;
  date: string | null; // ISO
  status: string;
  href: string;
  detail?: string;
};

export async function getCalendarItems(): Promise<CalItem[]> {
  const [pages, posts, social, emails, milestones] = await Promise.all([
    db.page.findMany({ select: { id: true, title: true, publishAt: true, status: true } }),
    db.post.findMany({ select: { id: true, title: true, publishAt: true, status: true } }),
    db.socialPost.findMany({ select: { id: true, title: true, scheduledAt: true, status: true, channel: true, format: true } }),
    db.emailDraft.findMany({ select: { id: true, name: true, scheduledAt: true, status: true } }),
    db.milestone.findMany(),
  ]);
  const iso = (d: Date | null) => (d ? d.toISOString() : null);
  return [
    ...pages.map((p) => ({ kind: "page" as const, id: p.id, title: p.title, date: iso(p.publishAt), status: p.status, href: `/admin/pages/${p.id}` })),
    ...posts.map((p) => ({ kind: "post" as const, id: p.id, title: p.title, date: iso(p.publishAt), status: p.status, href: `/admin/posts/${p.id}` })),
    ...social.map((s) => ({
      kind: "social" as const,
      id: s.id,
      title: s.title,
      date: iso(s.scheduledAt),
      status: s.status,
      href: `/admin/social/${s.id}`,
      detail: s.channel === "TIKTOK" ? "TikTok" : `Instagram ${s.format.toLowerCase()}`,
    })),
    ...emails.map((e) => ({ kind: "email" as const, id: e.id, title: e.name, date: iso(e.scheduledAt), status: e.status, href: `/admin/emails/${e.id}` })),
    ...milestones.map((m) => ({ kind: "milestone" as const, id: m.id, title: m.title, date: iso(m.date), status: "", href: "/admin/settings" })),
  ];
}
