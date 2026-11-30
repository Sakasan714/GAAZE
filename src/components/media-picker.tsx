"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { btn } from "./ui";
import { cn } from "@/lib/utils";

export type MediaItem = { id: string; url: string; filename: string; mimeType: string; alt: string };

export async function uploadFiles(files: FileList | File[]): Promise<MediaItem[]> {
  const out: MediaItem[] = [];
  for (const file of Array.from(files)) {
    const meta = { filename: file.name, mimeType: file.type, size: file.size };
    const pre = await fetch("/api/media/presign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(meta),
    }).then((r) => r.json());
    if (pre.error) throw new Error(`${file.name}: ${pre.error}`);

    let res: Response;
    if (pre.mode === "s3") {
      // Upload straight to the bucket, then register it.
      const put = await fetch(pre.uploadUrl, { method: "PUT", body: file, headers: { "content-type": file.type } });
      if (!put.ok) throw new Error(`${file.name}: upload to storage failed (check bucket CORS settings)`);
      res = await fetch("/api/media", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...meta, key: pre.key }),
      });
    } else {
      const fd = new FormData();
      fd.append("file", file);
      res = await fetch("/api/media", { method: "POST", body: fd });
    }
    const data = await res.json();
    if (!res.ok) throw new Error(`${file.name}: ${data.error || "upload failed"}`);
    out.push(data);
  }
  return out;
}

export function MediaThumb({ url, mimeType, className }: { url: string; mimeType?: string; className?: string }) {
  const isVideo = mimeType ? mimeType.startsWith("video/") : /\.(mp4|mov|webm)$/i.test(url);
  if (isVideo) return <video src={url} className={cn("object-cover", className)} muted />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className={cn("object-cover", className)} />;
}

/** Modal library browser. Calls onSelect with chosen items. */
export function MediaLibraryModal({
  open,
  onClose,
  onSelect,
  multiple,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/media?q=${encodeURIComponent(q)}`);
    if (res.ok) setItems(await res.json());
  }, [q]);

  useEffect(() => {
    if (open) {
      setSelected([]);
      load();
    }
  }, [open, load]);

  if (!open) return null;

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : multiple ? [...s, id] : [id]));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-lg bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line p-4">
          <h2 className="mr-auto font-semibold">Media library</h2>
          <input
            placeholder="Search…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-40 rounded-md border border-line px-2 py-1.5 text-sm"
          />
          <button type="button" className={btn.secondary} disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? "Uploading…" : "Upload"}
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,video/*"
            className="hidden"
            onChange={async (e) => {
              if (!e.target.files?.length) return;
              setBusy(true);
              setError("");
              try {
                const up = await uploadFiles(e.target.files);
                await load();
                setSelected((s) => (multiple ? [...s, ...up.map((u) => u.id)] : [up[0].id]));
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
        </div>
        {error && <p className="px-4 pt-3 text-sm text-red-600">{error}</p>}
        <div className="grid flex-1 grid-cols-3 gap-3 overflow-y-auto p-4 sm:grid-cols-4">
          {items.length === 0 && <p className="col-span-full py-10 text-center text-sm text-muted">No media yet. Upload something.</p>}
          {items.map((m) => (
            <button
              type="button"
              key={m.id}
              onClick={() => toggle(m.id)}
              className={cn(
                "overflow-hidden rounded-md border-2 text-left",
                selected.includes(m.id) ? "border-ink" : "border-transparent",
              )}
            >
              <MediaThumb url={m.url} mimeType={m.mimeType} className="aspect-square w-full bg-canvas" />
              <p className="truncate px-1 py-1 text-xs text-muted">{m.filename}</p>
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2 border-t border-line p-4">
          <button type="button" className={btn.ghost} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={btn.primary}
            disabled={!selected.length}
            onClick={() => {
              onSelect(selected.map((id) => items.find((i) => i.id === id)!).filter(Boolean));
              onClose();
            }}
          >
            Use {selected.length > 1 ? `${selected.length} items` : "selected"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Single image field. Controlled when `value`/`onChange` given; otherwise writes to a hidden input `name`. */
export function ImageField({
  name,
  defaultValue = "",
  value,
  onChange,
}: {
  name?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (url: string) => void;
}) {
  const [inner, setInner] = useState(defaultValue);
  const url = value ?? inner;
  const set = (v: string) => (onChange ? onChange(v) : setInner(v));
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-3">
      {name && <input type="hidden" name={name} value={url} />}
      <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-line bg-canvas">
        {url ? <MediaThumb url={url} className="h-full w-full" /> : <span className="text-xs text-muted">No image</span>}
      </div>
      <div className="flex gap-2">
        <button type="button" className={btn.secondary} onClick={() => setOpen(true)}>
          {url ? "Change" : "Choose"}
        </button>
        {url && (
          <button type="button" className={btn.ghost} onClick={() => set("")}>
            Remove
          </button>
        )}
      </div>
      <MediaLibraryModal open={open} onClose={() => setOpen(false)} onSelect={(m) => set(m[0]?.url ?? "")} />
    </div>
  );
}

/** Ordered multi-media field (carousel etc.) writing JSON array of URLs to hidden input. */
export function MultiMediaField({ name, defaultValue = [] }: { name: string; defaultValue?: string[] }) {
  const [urls, setUrls] = useState<string[]>(defaultValue);
  const [open, setOpen] = useState(false);
  const move = (i: number, d: number) =>
    setUrls((u) => {
      const n = [...u];
      const j = i + d;
      if (j < 0 || j >= n.length) return n;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      <div className="flex flex-wrap gap-3">
        {urls.map((u, i) => (
          <div key={u + i} className="group relative h-28 w-24 overflow-hidden rounded-md border border-line bg-canvas">
            <MediaThumb url={u} className="h-full w-full" />
            <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white">{i + 1}</span>
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 text-white opacity-0 transition group-hover:opacity-100">
              <button type="button" className="px-2 py-0.5 text-xs" onClick={() => move(i, -1)}>←</button>
              <button type="button" className="px-2 py-0.5 text-xs" onClick={() => setUrls((x) => x.filter((_, k) => k !== i))}>✕</button>
              <button type="button" className="px-2 py-0.5 text-xs" onClick={() => move(i, 1)}>→</button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-28 w-24 items-center justify-center rounded-md border border-dashed border-line text-sm text-muted hover:bg-white"
        >
          + Add
        </button>
      </div>
      <MediaLibraryModal open={open} multiple onClose={() => setOpen(false)} onSelect={(m) => setUrls((u) => [...u, ...m.map((x) => x.url)])} />
    </div>
  );
}
