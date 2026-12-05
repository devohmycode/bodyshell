// What the rich text editor is made of, on Tiptap (MIT): the usual formats
// (headings, lists, quotes, code, links), Markdown in and out, and chips,
// small marks in a line of text, such as a tag or a mention, that one
// Backspace removes. Also what its toolbar shows and does. Nothing here
// depends on React.
import { createInlineMarkdownSpec, type Editor, type Extensions, mergeAttributes, Node } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import { StarterKit } from "@tiptap/starter-kit";

/** A chip in the text: what kind it is (a tag, a mention, or the application's own), its id and what it shows. */
export interface ChipData {
  readonly kind: string;
  readonly id: string;
  readonly label: string;
}

/** What the toolbar shows of the text under the cursor. */
export interface RichTextState {
  readonly bold: boolean;
  readonly italic: boolean;
  readonly strike: boolean;
  readonly code: boolean;
  /** The level of the heading, or 0 in any other block. */
  readonly heading: number;
  readonly bulletList: boolean;
  readonly orderedList: boolean;
  readonly blockquote: boolean;
  readonly codeBlock: boolean;
  /** The address of the link, or null outside one. */
  readonly link: string | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

/** What a button of the toolbar does. */
export type RichTextAction =
  | "bold"
  | "italic"
  | "strike"
  | "code"
  | "heading1"
  | "heading2"
  | "heading3"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "codeBlock"
  | "undo"
  | "redo";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    chip: {
      /** Puts a chip where the cursor is, with a space after it. */
      insertChip: (chip: ChipData) => ReturnType;
    };
  }
}

/**
 * A chip: one whole thing in a line of text, which the cursor steps over
 * and one Backspace removes. In Markdown it is written
 * `[chip kind="tag" id="draft" label="Draft"]`.
 */
export const Chip = Node.create({
  name: "chip",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      kind: {
        default: "tag",
        parseHTML: (element) => element.getAttribute("data-chip"),
        renderHTML: (attributes) => ({ "data-chip": attributes["kind"] as string }),
      },
      id: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-id"),
        renderHTML: (attributes) => ({ "data-id": attributes["id"] as string }),
      },
      label: {
        default: "",
        parseHTML: (element) => element.textContent,
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-chip]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), String(node.attrs["label"])];
  },
  renderText({ node }) {
    return String(node.attrs["label"]);
  },
  ...createInlineMarkdownSpec({ nodeName: "chip", selfClosing: true, allowedAttributes: ["kind", "id", "label"] }),
  addCommands() {
    return {
      insertChip:
        (chip) =>
        ({ commands }) =>
          commands.insertContent([
            { type: "chip", attrs: { kind: chip.kind, id: chip.id, label: chip.label } },
            { type: "text", text: " " },
          ]),
    };
  },
});

/** The extensions of the editor: formats, Markdown, chips, and a placeholder when one is given. */
export function richTextExtensions(placeholder?: string): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      // A click in the text places the cursor: the link opens from the page that shows the text.
      link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
    }),
    Markdown,
    Chip,
    ...(placeholder === undefined ? [] : [Placeholder.configure({ placeholder })]),
  ];
}

/** What the toolbar shows for the place of the cursor. */
export function richTextState(editor: Editor): RichTextState {
  const level = [1, 2, 3].find((heading) => editor.isActive("heading", { level: heading })) ?? 0;
  const href: unknown = editor.getAttributes("link")["href"];
  return {
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    strike: editor.isActive("strike"),
    code: editor.isActive("code"),
    heading: level,
    bulletList: editor.isActive("bulletList"),
    orderedList: editor.isActive("orderedList"),
    blockquote: editor.isActive("blockquote"),
    codeBlock: editor.isActive("codeBlock"),
    link: editor.isActive("link") && typeof href === "string" ? href : null,
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
  };
}

/** Does what a button of the toolbar asks, and gives the focus back to the text. */
export function runRichTextAction(editor: Editor, action: RichTextAction): void {
  const chain = editor.chain().focus();
  switch (action) {
    case "bold":
      chain.toggleBold().run();
      break;
    case "italic":
      chain.toggleItalic().run();
      break;
    case "strike":
      chain.toggleStrike().run();
      break;
    case "code":
      chain.toggleCode().run();
      break;
    case "heading1":
      chain.toggleHeading({ level: 1 }).run();
      break;
    case "heading2":
      chain.toggleHeading({ level: 2 }).run();
      break;
    case "heading3":
      chain.toggleHeading({ level: 3 }).run();
      break;
    case "bulletList":
      chain.toggleBulletList().run();
      break;
    case "orderedList":
      chain.toggleOrderedList().run();
      break;
    case "blockquote":
      chain.toggleBlockquote().run();
      break;
    case "codeBlock":
      chain.toggleCodeBlock().run();
      break;
    case "undo":
      chain.undo().run();
      break;
    case "redo":
      chain.redo().run();
      break;
  }
}

/**
 * An address as typed, made whole: "example.com" becomes
 * "https://example.com" and "ada@example.com" a mailto link; an address
 * with a scheme, or one that starts from the page ("/", "#", "?", "."),
 * stays as it is.
 */
export function linkAddress(typed: string): string {
  const address = typed.trim();
  if (address === "" || /^[a-z][a-z0-9+.-]*:/i.test(address) || /^[/#?.]/.test(address)) return address;
  return /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(address) ? `mailto:${address}` : `https://${address}`;
}

/**
 * Makes the selection a link to an address, or takes the link off when the
 * address is empty. Tiptap refuses an address it does not allow, such as a
 * `javascript:` one: the text then stays as it was.
 */
export function setRichTextLink(editor: Editor, href: string): void {
  const address = linkAddress(href);
  const chain = editor.chain().focus().extendMarkRange("link");
  if (address === "") chain.unsetLink().run();
  else chain.setLink({ href: address }).run();
}
