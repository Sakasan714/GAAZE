"use client";

import { useState } from "react";
import type { SocialPost } from "@prisma/client";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { MediaThumb, MultiMediaField } from "@/components/media-picker";
import { Card, Field, btn, inputCls } from "@/components/ui";
import { cn, toLocalInput } from "@/lib/utils";
import { saveSocial } from "../actions";

const CAPTION_LIMIT = { INSTAGRAM: 2200, TIKTOK: 4000 } as const;
const FORMATS = {
  INSTAGRAM: [["POST", "Feed post"], ["CAROUSEL", "Carousel"], ["REEL", "Reel"], ["STORY", "Story"]],
  TIKTOK: [["VIDEO", "Video"]],
} as const;

function normaliseTags(raw: string) {
  return raw
    .split(/[\s,]+/)
    .map((t) => t.trim().replace(/^#*/, ""))
    .filter(Boolean)
    .map((t) => `#${t}`);
}

export function SocialEditor({ item, users }: { item: SocialPost; users: { id: string; name: string }[] }) {
  const [channel, setChannel] = useState(item.channel);
  const [format, setFormat] = useState<string>(item.format);
  const [caption, setCaption] = useState(item.caption);
  const [hashtags, setHashtags] = useState(item.hashtags);
  const [status, setStatus] = useState(item.status);
  const [copied, setCopied] = useState(false);

  const tags = normaliseTags(hashtags);
  const full = [caption, tags.join(" ")].filter(Boolean).join("\n\n");
  const limit = CAPTION_LIMIT[channel];
  const over = full.length > limit;

  return (
    <ActionForm action={saveSocial} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <input type="hidden" name="id" value={item.id} />
      <div className="space-y-5">
        <input name="title" defaultValue={item.title} className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none" />
        <Card className="space-y-4 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Channel">
              <select
                name="channel"
                value={channel}
                onChange={(e) => {
                  const c = e.target.value as "INSTAGRAM" | "TIKTOK";
                  setChannel(c);
                  setFormat(FORMATS[c][0][0]);
                }}
                className={inputCls}
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="TIKTOK">TikTok</option>
              </select>
            </Field>
            <Field label="Format">
              <select name="format" value={format} onChange={(e) => setFormat(e.target.value)} className={inputCls}>
                {FORMATS[channel].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
          </div>
          <Field group label={format === "CAROUSEL" ? "Slides (in order)" : channel === "TIKTOK" || format === "REEL" ? "Video + cover" : "Media"}>
            <MultiMediaField name="mediaUrls" defaultValue={item.mediaUrls} />
          </Field>
          <Field label="Caption">
            <textarea name="caption" rows={7} value={caption} onChange={(e) => setCaption(e.target.value)} className={inputCls} />
          </Field>
          <Field label={`Hashtags (${tags.length})`} hint="Separate with spaces or commas — the # is added for you.">
            <input name="hashtags" value={hashtags} onChange={(e) => setHashtags(e.target.value)} className={inputCls} />
          </Field>
          <p className={cn("text-right text-xs", over ? "font-medium text-red-600" : "text-muted")}>
            Caption + hashtags: {full.length} / {limit} characters{over && ` — too long for ${channel === "TIKTOK" ? "TikTok" : "Instagram"}`}
          </p>
        </Card>
        <Card className="p-4">
          <Field label="Notes / brief" hint="Shot list, music, who's in it, product to feature…">
            <textarea name="notes" rows={4} defaultValue={item.notes} className={inputCls} />
          </Field>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="space-y-4 p-4">
          <Field label="Status">
            <select name="status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={inputCls}>
              <option value="IDEA">Idea</option>
              <option value="DRAFT">Drafting</option>
              <option value="READY">Ready to post</option>
              <option value="POSTED">Posted</option>
            </select>
          </Field>
          <Field label="Planned post time">
            <input type="datetime-local" name="scheduledAt" defaultValue={toLocalInput(item.scheduledAt)} className={inputCls} />
          </Field>
          <Field label="Assigned to">
            <select name="assigneeId" defaultValue={item.assigneeId ?? ""} className={inputCls}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          {status === "POSTED" && (
            <Field label="Link to live post">
              <input name="postedUrl" defaultValue={item.postedUrl} placeholder="https://www.instagram.com/p/…" className={inputCls} />
            </Field>
          )}
          {status !== "POSTED" && <input type="hidden" name="postedUrl" value={item.postedUrl} />}
          <SubmitButton className="w-full">Save</SubmitButton>
          <button
            type="button"
            className={`${btn.secondary} w-full`}
            onClick={() => {
              navigator.clipboard.writeText(full);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied!" : "Copy caption + hashtags"}
          </button>
        </Card>

        {/* Phone-style preview */}
        <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-[28px] border-8 border-ink bg-white">
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="h-7 w-7 rounded-full bg-ink" />
            <span className="text-xs font-semibold">gaaze</span>
            <span className="ml-auto text-[10px] text-muted">{channel === "TIKTOK" ? "TikTok" : format.toLowerCase()}</span>
          </div>
          <PreviewMedia url={item.mediaUrls[0]} tall={channel === "TIKTOK" || format === "REEL" || format === "STORY"} />
          <p className="whitespace-pre-wrap px-3 py-2 text-xs leading-snug">
            <span className="font-semibold">gaaze </span>
            {caption.length > 125 ? `${caption.slice(0, 125)}… more` : caption}
            {tags.length > 0 && caption.length <= 125 && <span className="text-sky-700"> {tags.join(" ")}</span>}
          </p>
        </div>
        <p className="text-center text-xs text-muted">Preview uses the first saved media item.</p>
      </div>
    </ActionForm>
  );
}

function PreviewMedia({ url, tall }: { url?: string; tall: boolean }) {
  return (
    <div className={cn("bg-canvas", tall ? "aspect-[9/16]" : "aspect-square")}>
      {url ? <MediaThumb url={url} className="h-full w-full" /> : <div className="flex h-full items-center justify-center text-xs text-muted">No media yet</div>}
    </div>
  );
}
