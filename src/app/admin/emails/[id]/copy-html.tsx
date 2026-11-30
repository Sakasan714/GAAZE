"use client";

import { useState } from "react";
import { btn } from "@/components/ui";

export function CopyHtml({ html, subject }: { html: string; subject: string }) {
  const [msg, setMsg] = useState("");
  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 1500);
  };
  return (
    <div className="space-y-2">
      <button type="button" className={`${btn.secondary} w-full`} onClick={() => navigator.clipboard.writeText(html).then(() => flash("HTML copied"))}>
        {msg || "Copy email HTML"}
      </button>
      <button
        type="button"
        className={`${btn.ghost} w-full`}
        onClick={() => {
          const w = window.open("", "_blank");
          if (w) {
            w.document.write(html);
            w.document.title = subject || "Email preview";
            w.document.close();
          }
        }}
      >
        Preview in new tab ↗
      </button>
    </div>
  );
}
