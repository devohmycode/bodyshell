// A rich text editor on Tiptap (MIT), which takes and gives Markdown. Its
// toolbar and the usual shortcuts set bold, italic, headings, lists, quotes,
// code and links; typing Markdown ("# ", "- ", "**bold**") does the same.
// Pasted text keeps its structure and loses its styles. A chip, such as a
// tag or a mention, is one thing in the line: one Backspace removes it.
import { Toolbar } from "@base-ui/react/toolbar";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { cn } from "cn";
import {
  BoldIcon,
  CodeIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  type LucideIcon,
  Redo2Icon,
  SquareCodeIcon,
  StrikethroughIcon,
  TextQuoteIcon,
  Undo2Icon,
} from "lucide-react";
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";

import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import {
  type ChipData,
  type RichTextAction,
  richTextExtensions,
  type RichTextState,
  richTextState,
  runRichTextAction,
  setRichTextLink,
} from "./lib/rich-text.ts";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export interface RichTextEditorLabels extends Readonly<Record<RichTextAction, string>> {
  /** Names the toolbar: "Formatting". */
  readonly toolbar: string;
  /** Names the text itself. */
  readonly content: string;
  readonly link: string;
  /** Names the field of the link's address. */
  readonly linkUrl: string;
  readonly linkApply: string;
  readonly linkRemove: string;
}

/** What a page does to the editor from outside. */
export interface RichTextEditorHandle {
  /** Puts a chip where the cursor is. */
  readonly insertChip: (chip: ChipData) => void;
  readonly focus: () => void;
}

interface Tool {
  readonly action: RichTextAction;
  readonly icon: LucideIcon;
  /** Shown as pressed where the cursor is in such text. */
  readonly pressed?: (state: RichTextState) => boolean;
  readonly disabled?: (state: RichTextState) => boolean;
}

const TOOLS: ReadonlyArray<ReadonlyArray<Tool>> = [
  [
    { action: "bold", icon: BoldIcon, pressed: (state) => state.bold },
    { action: "italic", icon: ItalicIcon, pressed: (state) => state.italic },
    { action: "strike", icon: StrikethroughIcon, pressed: (state) => state.strike },
    { action: "code", icon: CodeIcon, pressed: (state) => state.code },
  ],
  [
    { action: "heading1", icon: Heading1Icon, pressed: (state) => state.heading === 1 },
    { action: "heading2", icon: Heading2Icon, pressed: (state) => state.heading === 2 },
    { action: "heading3", icon: Heading3Icon, pressed: (state) => state.heading === 3 },
  ],
  [
    { action: "bulletList", icon: ListIcon, pressed: (state) => state.bulletList },
    { action: "orderedList", icon: ListOrderedIcon, pressed: (state) => state.orderedList },
    { action: "blockquote", icon: TextQuoteIcon, pressed: (state) => state.blockquote },
    { action: "codeBlock", icon: SquareCodeIcon, pressed: (state) => state.codeBlock },
  ],
];

const HISTORY: ReadonlyArray<Tool> = [
  { action: "undo", icon: Undo2Icon, disabled: (state) => !state.canUndo },
  { action: "redo", icon: Redo2Icon, disabled: (state) => !state.canRedo },
];

// The text as it is drawn: Tiptap gives the structure, these classes its look.
const CONTENT = cn(
  "[&_.ProseMirror]:min-h-28 [&_.ProseMirror]:px-3 [&_.ProseMirror]:py-2 [&_.ProseMirror]:text-sm [&_.ProseMirror]:outline-none",
  "[&_.ProseMirror>*+*]:mt-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li>*+*]:mt-1",
  "[&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_hr]:border-border",
  "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.85em]",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
  "[&_[data-chip]]:rounded-md [&_[data-chip]]:bg-primary/15 [&_[data-chip]]:px-1.5 [&_[data-chip]]:py-px [&_[data-chip]]:text-[0.85em] [&_[data-chip]]:font-medium [&_[data-chip]]:text-primary",
  "[&_[data-chip].ProseMirror-selectednode]:ring-2 [&_[data-chip].ProseMirror-selectednode]:ring-ring",
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
);

function RichTextEditor({
  value,
  onValueChange,
  placeholder,
  disabled = false,
  labels,
  className,
  ref,
}: {
  /** The text, in Markdown. */
  readonly value: string;
  readonly onValueChange: (markdown: string) => void;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly labels: RichTextEditorLabels;
  readonly className?: string;
  readonly ref?: Ref<RichTextEditorHandle>;
}) {
  // The Markdown last given out: a value that differs from it comes from outside.
  const given = useRef(value);
  const [linking, setLinking] = useState(false);
  const [address, setAddress] = useState("");
  const editor = useEditor({
    extensions: richTextExtensions(placeholder),
    content: value,
    contentType: "markdown",
    editable: !disabled,
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": labels.content } },
    onUpdate: ({ editor: current }) => {
      // An empty last line, which the editor keeps to type in, is not part of the text.
      given.current = current.getMarkdown().replace(/\s+$/, "");
      onValueChange(given.current);
    },
  });
  const state = useEditorState({ editor, selector: ({ editor: current }) => richTextState(current) });

  useEffect(() => {
    if (value === given.current) return;
    given.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);
  useEffect(() => {
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);
  useImperativeHandle(
    ref,
    () => ({
      insertChip: (chip) => {
        editor.chain().focus().insertChip(chip).run();
      },
      focus: () => {
        editor.commands.focus();
      },
    }),
    [editor],
  );

  const tool = ({ action, icon: Icon, pressed, disabled: off }: Tool) => {
    const on = pressed?.(state) ?? false;
    return (
      <Toolbar.Button
        key={action}
        render={<Button variant="ghost" size="icon-sm" />}
        aria-label={labels[action]}
        aria-pressed={pressed === undefined ? undefined : on}
        title={labels[action]}
        disabled={disabled || (off?.(state) ?? false)}
        // The press keeps the selection in the text.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => runRichTextAction(editor, action)}
        className={cn(on && "bg-muted text-foreground")}
      >
        <Icon />
      </Toolbar.Button>
    );
  };
  const applyLink = (href: string) => {
    setRichTextLink(editor, href);
    setLinking(false);
  };

  return (
    <div
      data-slot="rich-text-editor"
      className={cn(
        "rounded-lg border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "opacity-60",
        className,
      )}
    >
      <Toolbar.Root aria-label={labels.toolbar} className="flex flex-wrap items-center gap-0.5 border-b p-1">
        {TOOLS.map((group) => (
          <Toolbar.Group
            key={group[0]?.action}
            className="flex items-center gap-0.5 after:mx-1 after:h-5 after:w-px after:bg-border"
          >
            {group.map(tool)}
          </Toolbar.Group>
        ))}
        <Popover
          open={linking}
          onOpenChange={(open) => {
            setLinking(open);
            if (open) setAddress(state.link ?? "");
          }}
        >
          <Toolbar.Button
            render={<PopoverTrigger render={<Button variant="ghost" size="icon-sm" />} />}
            aria-label={labels.link}
            aria-pressed={state.link !== null}
            title={labels.link}
            disabled={disabled}
            className={cn(state.link !== null && "bg-muted text-foreground")}
          >
            <LinkIcon />
          </Toolbar.Button>
          <PopoverContent align="start" className="w-72">
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                applyLink(address);
              }}
            >
              <Input
                aria-label={labels.linkUrl}
                inputMode="url"
                placeholder="https://"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
              <div className="flex justify-end gap-1.5">
                {state.link === null ? null : (
                  <Button type="button" variant="ghost" size="sm" onClick={() => applyLink("")}>
                    {labels.linkRemove}
                  </Button>
                )}
                <Button type="submit" size="sm">
                  {labels.linkApply}
                </Button>
              </div>
            </form>
          </PopoverContent>
        </Popover>
        <Toolbar.Group className="ml-auto flex items-center gap-0.5">{HISTORY.map(tool)}</Toolbar.Group>
      </Toolbar.Root>
      <EditorContent editor={editor} className={CONTENT} />
    </div>
  );
}

export { RichTextEditor };
