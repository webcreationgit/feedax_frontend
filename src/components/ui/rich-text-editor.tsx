"use client";

import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableRow } from "@tiptap/extension-table-row";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/utils/cn";

interface RichTextEditorProps {
  /** Form field name for the hidden HTML input submitted with the form. */
  name: string;
  defaultValue?: string | null;
  id?: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-control border text-ink transition-colors hover:bg-canvas disabled:opacity-40",
        active ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line bg-surface",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Rich text editor with headings, lists, links, tables and image upload.
 * The HTML is kept in a hidden input so it submits with a normal form action.
 */
export function RichTextEditor({
  name,
  defaultValue,
  id,
  placeholder,
  ariaLabel,
  className,
}: RichTextEditorProps) {
  const [html, setHtml] = useState(defaultValue ?? "");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true },
        heading: { levels: [2, 3, 4] },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: defaultValue ?? "",
    editorProps: {
      attributes: {
        class: "website-rich-text min-h-40 w-full px-3 py-2 focus:outline-none",
        "aria-label": ariaLabel ?? name,
        ...(placeholder ? { "data-placeholder": placeholder } : {}),
      },
    },
    onUpdate: ({ editor: current }) => {
      setHtml(current.getHTML());
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      underline: current?.isActive("underline") ?? false,
      strike: current?.isActive("strike") ?? false,
      h2: current?.isActive("heading", { level: 2 }) ?? false,
      h3: current?.isActive("heading", { level: 3 }) ?? false,
      bulletList: current?.isActive("bulletList") ?? false,
      orderedList: current?.isActive("orderedList") ?? false,
      blockquote: current?.isActive("blockquote") ?? false,
      link: current?.isActive("link") ?? false,
      table: current?.isActive("table") ?? false,
      alignLeft: current?.isActive({ textAlign: "left" }) ?? false,
      alignCenter: current?.isActive({ textAlign: "center" }) ?? false,
      alignRight: current?.isActive({ textAlign: "right" }) ?? false,
      canUndo: current?.can().undo() ?? false,
      canRedo: current?.can().redo() ?? false,
    }),
  });

  const handleLink = () => {
    if (!editor) return;
    const previous = String(editor.getAttributes("link").href ?? "");
    const url = window.prompt("Link URL (https://… or /path)", previous);
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  };

  const handleImageFile = async (file: File | null) => {
    if (!file || !editor) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const response = await fetch("/api/website-media/upload?inline=1", {
        method: "POST",
        body: form,
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: { url?: string };
      } | null;
      if (!response.ok || !json?.success || !json.data?.url) {
        window.alert(json?.message ?? "Image upload failed.");
        return;
      }
      editor.chain().focus().setImage({ src: json.data.url, alt: file.name }).run();
    } catch {
      window.alert("Image upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!editor) {
    return (
      <input
        className="min-h-40 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm"
        placeholder="Loading editor…"
        disabled
      />
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-control border border-line bg-surface focus-within:border-brand-600",
        className,
      )}
    >
      <input type="hidden" name={name} value={html} />

      <div
        role="toolbar"
        aria-label={ariaLabel ?? "Text formatting"}
        className="flex flex-wrap items-center gap-1 border-b border-line bg-canvas/50 p-1.5"
      >
        <ToolbarButton
          label="Bold"
          active={state?.bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          active={state?.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          active={state?.underline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Strikethrough"
          active={state?.strike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough aria-hidden="true" className="size-4" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

        <ToolbarButton
          label="Heading 2"
          active={state?.h2}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 3"
          active={state?.h3}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Bulleted list"
          active={state?.bulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          active={state?.orderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Quote"
          active={state?.blockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Horizontal rule"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus aria-hidden="true" className="size-4" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

        <ToolbarButton
          label="Align left"
          active={state?.alignLeft}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeft aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Align center"
          active={state?.alignCenter}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenter aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Align right"
          active={state?.alignRight}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
        >
          <AlignRight aria-hidden="true" className="size-4" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

        <ToolbarButton label="Add link" active={state?.link} onClick={handleLink}>
          <Link2 aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label={uploading ? "Uploading image…" : "Insert image"}
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(event) => {
            void handleImageFile(event.target.files?.[0] ?? null);
          }}
        />
        <ToolbarButton
          label="Insert table"
          active={state?.table}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <Table2 aria-hidden="true" className="size-4" />
        </ToolbarButton>

        {state?.table && (
          <>
            <ToolbarButton
              label="Add row"
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              <span className="text-[10px] font-bold">+R</span>
            </ToolbarButton>
            <ToolbarButton
              label="Add column"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              <span className="text-[10px] font-bold">+C</span>
            </ToolbarButton>
            <ToolbarButton
              label="Delete row"
              onClick={() => editor.chain().focus().deleteRow().run()}
            >
              <span className="text-[10px] font-bold">-R</span>
            </ToolbarButton>
            <ToolbarButton
              label="Delete column"
              onClick={() => editor.chain().focus().deleteColumn().run()}
            >
              <span className="text-[10px] font-bold">-C</span>
            </ToolbarButton>
            <ToolbarButton
              label="Delete table"
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              <span className="text-[10px] font-bold">×T</span>
            </ToolbarButton>
          </>
        )}

        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

        <ToolbarButton
          label="Undo"
          disabled={!state?.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 aria-hidden="true" className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          disabled={!state?.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 aria-hidden="true" className="size-4" />
        </ToolbarButton>
      </div>

      <div id={id} className="max-h-[28rem] overflow-y-auto">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
