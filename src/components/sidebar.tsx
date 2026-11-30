"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const groups = [
  { label: "", items: [{ href: "/admin", label: "Dashboard" }, { href: "/admin/calendar", label: "Launch calendar" }] },
  { label: "Content", items: [{ href: "/admin/pages", label: "Pages" }, { href: "/admin/posts", label: "Blog posts" }, { href: "/admin/media", label: "Media" }] },
  { label: "Campaign", items: [{ href: "/admin/social", label: "Social drafts" }, { href: "/admin/emails", label: "Emails" }, { href: "/admin/waitlist", label: "Waitlist" }] },
];

export function Sidebar({ user, logout }: { user: { name: string; role: string }; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const admin = user.role === "ADMIN";
  const all = [...groups, { label: "Workspace", items: [...(admin ? [{ href: "/admin/team", label: "Team" }] : []), { href: "/admin/settings", label: "Settings" }] }];
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 md:hidden">
        <span className="font-black tracking-[0.3em]">GAAZE</span>
        <button onClick={() => setOpen(!open)} className="rounded px-2 py-1 text-sm hover:bg-black/5">{open ? "Close" : "Menu"}</button>
      </div>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-white transition-transform md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-5 pb-4 pt-6">
          <p className="text-xl font-black tracking-[0.3em]">GAAZE</p>
          <p className="text-xs text-muted">Content & launch HQ</p>
        </div>
        <nav className="flex-1 overflow-y-auto px-3">
          {all.map((g) => (
            <div key={g.label} className="mb-4">
              {g.label && <p className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted">{g.label}</p>}
              {g.items.map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  onClick={() => setOpen(false)}
                  className={cn("block rounded-md px-2 py-1.5 text-sm", active(i.href) ? "bg-ink text-white" : "hover:bg-black/5")}
                >
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="text-xs text-muted">{admin ? "Admin" : "Editor"}</p>
          <form action={logout}>
            <button className="mt-2 text-xs text-muted hover:text-ink hover:underline">Sign out</button>
          </form>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/20 md:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
