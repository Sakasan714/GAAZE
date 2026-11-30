"use client";

import { useState } from "react";
import { blockMeta, newBlock, type Block, type BlockType } from "@/lib/blocks";
import { RichTextEditor } from "./rich-text";
import { ImageField } from "./media-picker";
import { Card, Field, btn, inputCls } from "./ui";

type Patch = (p: Partial<Block>) => void;

function Text({ label, value, onChange, multiline }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  return (
    <Field label={label}>
      {multiline ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      )}
    </Field>
  );
}

function BlockFields({ block, patch }: { block: Block; patch: Patch }) {
  switch (block.type) {
    case "hero":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Heading" value={block.heading} onChange={(v) => patch({ heading: v })} />
          <Text label="Subheading" value={block.subheading} onChange={(v) => patch({ subheading: v })} />
          <Text label="Button label" value={block.ctaLabel} onChange={(v) => patch({ ctaLabel: v })} />
          <Text label="Button link" value={block.ctaUrl} onChange={(v) => patch({ ctaUrl: v })} />
          <Field group label="Background image" className="sm:col-span-2">
            <ImageField value={block.imageUrl} onChange={(v) => patch({ imageUrl: v })} />
          </Field>
        </div>
      );
    case "text":
      return <RichTextEditor compact defaultValue={block.html} onChange={(v) => patch({ html: v })} />;
    case "image":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field group label="Image" className="sm:col-span-2">
            <ImageField value={block.url} onChange={(v) => patch({ url: v })} />
          </Field>
          <Text label="Alt text (accessibility)" value={block.alt} onChange={(v) => patch({ alt: v })} />
          <Text label="Caption" value={block.caption} onChange={(v) => patch({ caption: v })} />
        </div>
      );
    case "product":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Product name" value={block.name} onChange={(v) => patch({ name: v })} />
          <Text label="Price" value={block.price} onChange={(v) => patch({ price: v })} />
          <Text label="Shopify link" value={block.url} onChange={(v) => patch({ url: v })} />
          <Field group label="Image">
            <ImageField value={block.imageUrl} onChange={(v) => patch({ imageUrl: v })} />
          </Field>
          <div className="sm:col-span-2">
            <Text label="Description" multiline value={block.description} onChange={(v) => patch({ description: v })} />
          </div>
        </div>
      );
    case "cta":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Heading" value={block.heading} onChange={(v) => patch({ heading: v })} />
          <Text label="Text" value={block.text} onChange={(v) => patch({ text: v })} />
          <Text label="Button label" value={block.buttonLabel} onChange={(v) => patch({ buttonLabel: v })} />
          <Text label="Button link" value={block.buttonUrl} onChange={(v) => patch({ buttonUrl: v })} />
        </div>
      );
    case "faq":
      return (
        <div className="space-y-3">
          <Text label="Heading" value={block.heading} onChange={(v) => patch({ heading: v })} />
          {block.items.map((it, i) => (
            <div key={i} className="rounded-md border border-line p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-muted">Question {i + 1}</span>
                <button type="button" className="text-xs text-muted hover:text-red-600" onClick={() => patch({ items: block.items.filter((_, k) => k !== i) })}>
                  Remove
                </button>
              </div>
              <input placeholder="Question" value={it.q} onChange={(e) => patch({ items: block.items.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)) })} className={`${inputCls} mb-2`} />
              <textarea placeholder="Answer" rows={2} value={it.a} onChange={(e) => patch({ items: block.items.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)) })} className={inputCls} />
            </div>
          ))}
          <button type="button" className={btn.secondary} onClick={() => patch({ items: [...block.items, { q: "", a: "" }] })}>+ Add question</button>
        </div>
      );
  }
}

export function BlockEditor({ name, defaultValue }: { name: string; defaultValue: Block[] }) {
  const [blocks, setBlocks] = useState<Block[]>(defaultValue);
  const [adding, setAdding] = useState<number | null>(null);

  const patch = (id: string) => (p: Partial<Block>) => setBlocks((b) => b.map((x) => (x.id === id ? ({ ...x, ...p } as Block) : x)));
  const move = (i: number, d: number) =>
    setBlocks((b) => {
      const n = [...b];
      const j = i + d;
      if (j < 0 || j >= n.length) return n;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const insert = (at: number, type: BlockType) => {
    setBlocks((b) => [...b.slice(0, at), newBlock(type), ...b.slice(at)]);
    setAdding(null);
  };

  const AddMenu = ({ at }: { at: number }) =>
    adding === at ? (
      <Card className="grid gap-2 p-3 sm:grid-cols-3">
        {(Object.keys(blockMeta) as BlockType[]).map((t) => (
          <button key={t} type="button" onClick={() => insert(at, t)} className="rounded-md border border-line p-3 text-left hover:border-ink">
            <p className="text-sm font-medium">{blockMeta[t].label}</p>
            <p className="text-xs text-muted">{blockMeta[t].description}</p>
          </button>
        ))}
        <button type="button" className={`${btn.ghost} sm:col-span-3`} onClick={() => setAdding(null)}>Cancel</button>
      </Card>
    ) : (
      <div className="flex justify-center">
        <button type="button" onClick={() => setAdding(at)} className="rounded-full border border-dashed border-line px-3 py-1 text-xs text-muted hover:border-ink hover:text-ink">
          + Add block
        </button>
      </div>
    );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(blocks)} />
      {blocks.length === 0 && <p className="py-6 text-center text-sm text-muted">This page has no content yet. Add a block to start.</p>}
      <AddMenu at={0} />
      {blocks.map((b, i) => (
        <div key={b.id} className="space-y-3">
          <Card>
            <div className="flex items-center gap-1 border-b border-line px-4 py-2">
              <span className="mr-auto text-sm font-medium">{blockMeta[b.type].label}</span>
              <button type="button" className={btn.ghost} disabled={i === 0} onClick={() => move(i, -1)} title="Move up">↑</button>
              <button type="button" className={btn.ghost} disabled={i === blocks.length - 1} onClick={() => move(i, 1)} title="Move down">↓</button>
              <button
                type="button"
                className={`${btn.ghost} text-red-600`}
                onClick={() => confirm("Remove this block?") && setBlocks((x) => x.filter((y) => y.id !== b.id))}
              >
                Remove
              </button>
            </div>
            <div className="p-4">
              <BlockFields block={b} patch={patch(b.id)} />
            </div>
          </Card>
          <AddMenu at={i + 1} />
        </div>
      ))}
    </div>
  );
}
