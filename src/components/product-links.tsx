"use client";

import { useState } from "react";
import { btn, inputCls } from "./ui";

type Product = { name: string; url: string };

/** Products referenced by name + Shopify link. Stored as JSON in hidden input. */
export function ProductLinks({ name, defaultValue = [] }: { name: string; defaultValue?: Product[] }) {
  const [rows, setRows] = useState<Product[]>(defaultValue);
  const update = (i: number, patch: Partial<Product>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(rows.filter((r) => r.name || r.url))} />
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input placeholder="Product name" value={r.name} onChange={(e) => update(i, { name: e.target.value })} className={inputCls} />
          <input placeholder="https://gaaze.myshopify.com/products/…" value={r.url} onChange={(e) => update(i, { url: e.target.value })} className={inputCls} />
          <button type="button" className={btn.ghost} onClick={() => setRows((x) => x.filter((_, k) => k !== i))} aria-label="Remove">✕</button>
        </div>
      ))}
      <button type="button" className={btn.secondary} onClick={() => setRows((r) => [...r, { name: "", url: "" }])}>+ Add product</button>
    </div>
  );
}
