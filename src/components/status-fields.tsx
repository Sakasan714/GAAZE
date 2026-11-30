"use client";

import { useState } from "react";
import { Field, inputCls } from "./ui";
import { toLocalInput } from "@/lib/utils";

/** Status + publish date pair, used by posts and pages. */
export function PublishFields({ status, publishAt }: { status: string; publishAt: Date | null }) {
  const [s, setS] = useState(status);
  return (
    <div className="space-y-4">
      <Field label="Status">
        <select name="status" value={s} onChange={(e) => setS(e.target.value)} className={inputCls}>
          <option value="DRAFT">Draft</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="PUBLISHED">Published</option>
        </select>
      </Field>
      <Field
        label={s === "SCHEDULED" ? "Goes live at" : "Publish date"}
        hint={
          s === "SCHEDULED"
            ? "Becomes live through the API automatically at this time."
            : s === "DRAFT"
              ? "Optional — puts it on the launch calendar as a planned item."
              : "Leave empty to use now."
        }
      >
        <input type="datetime-local" name="publishAt" defaultValue={toLocalInput(publishAt)} required={s === "SCHEDULED"} className={inputCls} />
      </Field>
    </div>
  );
}
