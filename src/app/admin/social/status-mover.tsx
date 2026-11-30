"use client";

import { useTransition } from "react";
import { setSocialStatus } from "./actions";

const ORDER = ["IDEA", "DRAFT", "READY", "POSTED"] as const;
type S = (typeof ORDER)[number];

export function StatusMover({ id, status }: { id: string; status: S }) {
  const [pending, start] = useTransition();
  const i = ORDER.indexOf(status);
  const go = (s: S) => start(() => setSocialStatus(id, s));
  return (
    <div className="mt-2 flex justify-between text-xs">
      {i > 0 ? <button disabled={pending} onClick={() => go(ORDER[i - 1])} className="text-muted hover:text-ink">← Back</button> : <span />}
      {i < ORDER.length - 1 && (
        <button disabled={pending} onClick={() => go(ORDER[i + 1])} className="font-medium hover:underline">
          {pending ? "…" : ORDER[i + 1] === "POSTED" ? "Mark posted →" : "Move on →"}
        </button>
      )}
    </div>
  );
}
