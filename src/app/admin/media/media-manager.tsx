"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MediaThumb, uploadFiles } from "@/components/media-picker";
import { Card, Field, btn, inputBase, inputCls } from "@/components/ui";
import { cn } from "@/lib/utils";

type Item = { id: string; url: string; filename: string; mimeType: string; alt: string; size: number; tags: string[]; createdAt: string };

function bytes(n: number) {
  return n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`;
}

export function MediaManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/media?q=${encodeURIComponent(q)}`);
    if (r.ok) setItems(await r.json());
  }, [q]);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const upload = async (files: FileList | File[]) => {
    setBusy(true);
    setMsg("");
    try {
      const up = await uploadFiles(files);
      setMsg(`Uploaded ${up.length} file${up.length > 1 ? "s" : ""}`);
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!sel) return;
    await fetch(`/api/media/${sel.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ alt: sel.alt, tags: sel.tags }),
    });
    setMsg("Details saved");
    load();
  };

  const remove = async () => {
    if (!sel || !confirm("Delete this file? Anything still using it will show a broken image.")) return;
    await fetch(`/api/media/${sel.id}`, { method: "DELETE" });
    setSel(null);
    load();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
          }}
          className={cn("mb-4 flex flex-wrap items-center gap-3 rounded-lg border-2 border-dashed p-5", drag ? "border-ink bg-white" : "border-line")}
        >
          <button className={btn.primary} disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? "Uploading…" : "Upload files"}
          </button>
          <span className="text-sm text-muted">or drag & drop images and videos here</span>
          <input ref={fileRef} type="file" multiple accept="image/*,video/*" className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} />
          <input placeholder="Search name, alt text or tag…" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputBase} w-full sm:ml-auto sm:w-60`} />
        </div>
        {msg && <p className="mb-3 text-sm text-muted">{msg}</p>}
        {items.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted">{q ? "Nothing matches that search." : "No media yet."}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((m) => (
              <button
                key={m.id}
                onClick={() => setSel(m)}
                className={cn("overflow-hidden rounded-lg border-2 bg-white text-left", sel?.id === m.id ? "border-ink" : "border-transparent")}
              >
                <MediaThumb url={m.url} mimeType={m.mimeType} className="aspect-square w-full bg-canvas" />
                <p className="truncate px-2 py-1.5 text-xs">{m.filename}</p>
              </button>
            ))}
          </div>
        )}
      </div>
      <div>
        {sel ? (
          <Card className="space-y-4 p-4 lg:sticky lg:top-6">
            <MediaThumb url={sel.url} mimeType={sel.mimeType} className="max-h-60 w-full rounded-md bg-canvas object-contain" />
            <div className="text-xs text-muted">
              <p className="break-all font-medium text-ink">{sel.filename}</p>
              <p>
                {sel.mimeType} · {bytes(sel.size)}
              </p>
            </div>
            <Field label="Alt text" hint="Describe the image for screen readers and SEO.">
              <input value={sel.alt} onChange={(e) => setSel({ ...sel, alt: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Tags" hint="Comma separated, e.g. product, launch, logo">
              <input
                defaultValue={sel.tags.join(", ")}
                key={sel.id}
                onChange={(e) => setSel({ ...sel, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })}
                className={inputCls}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button className={btn.primary} onClick={save}>
                Save
              </button>
              <button
                className={btn.secondary}
                onClick={() => {
                  navigator.clipboard.writeText(new URL(sel.url, location.origin).href);
                  setMsg("Link copied");
                }}
              >
                Copy link
              </button>
              <button className={btn.danger} onClick={remove}>
                Delete
              </button>
            </div>
          </Card>
        ) : (
          <p className="text-sm text-muted">Select a file to edit its details.</p>
        )}
      </div>
    </div>
  );
}
