"use client";

import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { useState } from "react";
import { MediaLibraryModal } from "./media-picker";
import { cn } from "@/lib/utils";

function ToolbarButton({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title: string }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("rounded px-2 py-1 text-sm hover:bg-black/5", active && "bg-black/10 font-semibold")}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const c = () => editor.chain().focus();
  return (
    <div className="flex flex-wrap gap-0.5 border-b border-line bg-canvas/60 p-1.5">
      <ToolbarButton title="Bold" active={editor.isActive("bold")} onClick={() => c().toggleBold().run()}><b>B</b></ToolbarButton>
      <ToolbarButton title="Italic" active={editor.isActive("italic")} onClick={() => c().toggleItalic().run()}><i>I</i></ToolbarButton>
      <ToolbarButton title="Heading" active={editor.isActive("heading", { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
      <ToolbarButton title="Subheading" active={editor.isActive("heading", { level: 3 })} onClick={() => c().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
      <ToolbarButton title="Bullet list" active={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()}>• List</ToolbarButton>
      <ToolbarButton title="Numbered list" active={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()}>1. List</ToolbarButton>
      <ToolbarButton title="Quote" active={editor.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()}>❝</ToolbarButton>
      <ToolbarButton
        title="Link"
        active={editor.isActive("link")}
        onClick={() => {
          const prev = editor.getAttributes("link").href as string | undefined;
          const url = window.prompt("Link URL (leave empty to remove)", prev ?? "https://");
          if (url === null) return;
          if (!url) c().unsetLink().run();
          else c().extendMarkRange("link").setLink({ href: url }).run();
        }}
      >
        Link
      </ToolbarButton>
      <ToolbarButton title="Image" onClick={onImage}>Image</ToolbarButton>
      <ToolbarButton title="Divider" onClick={() => c().setHorizontalRule().run()}>―</ToolbarButton>
      <span className="mx-1 w-px bg-line" />
      <ToolbarButton title="Undo" onClick={() => c().undo().run()}>↶</ToolbarButton>
      <ToolbarButton title="Redo" onClick={() => c().redo().run()}>↷</ToolbarButton>
    </div>
  );
}

/** Rich text editor that stores HTML in a hidden input named `name`. */
export function RichTextEditor({
  name,
  defaultValue = "",
  placeholder = "Start writing…",
  onChange,
  compact,
}: {
  name?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: (html: string) => void;
  compact?: boolean;
}) {
  const [html, setHtml] = useState(defaultValue);
  const [pick, setPick] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Link.configure({ openOnClick: false }),
      Image,
      Placeholder.configure({ placeholder }),
    ],
    content: defaultValue,
    editorProps: { attributes: { class: cn("prose-gaaze px-4 py-3", compact && "!min-h-[120px]") } },
    onUpdate: ({ editor }) => {
      const v = editor.isEmpty ? "" : editor.getHTML();
      setHtml(v);
      onChange?.(v);
    },
  });

  return (
    <div className="overflow-hidden rounded-md border border-line bg-white focus-within:border-ink">
      {name && <input type="hidden" name={name} value={html} />}
      {editor && <Toolbar editor={editor} onImage={() => setPick(true)} />}
      <EditorContent editor={editor} />
      <MediaLibraryModal
        open={pick}
        onClose={() => setPick(false)}
        onSelect={(items) => items[0] && editor?.chain().focus().setImage({ src: items[0].url, alt: items[0].alt }).run()}
      />
    </div>
  );
}
