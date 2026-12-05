// The gallery's section for the rich text editor: the Markdown it gives is
// shown under it, and two buttons put a chip in from outside.
import { useRef, useState } from "react";

import { Button } from "../../components/ui/button.tsx";
import { RichTextEditor, type RichTextEditorHandle } from "../../components/ui/rich-text-editor.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

const START = [
  "## Release notes",
  "",
  "Write in **bold**, in *italic* or as `code`, and add a [link](https://example.com).",
  "",
  "- A list starts with a dash",
  '- A chip is one thing in the line: [chip kind="tag" id="draft" label="Draft"]',
  "",
  "> Paste from a web page: the structure stays, the styles go.",
].join("\n");

export function EditorGallery() {
  const { t } = useI18n();
  const [text, setText] = useState(START);
  const editor = useRef<RichTextEditorHandle>(null);
  return (
    <Section title="Rich text">
      {/* @bodyshell-example rich-text-editor */}
      {/* The value is Markdown; a chip is put in from outside, through the editor's handle. */}
      <RichTextEditor
        ref={editor}
        value={text}
        onValueChange={setText}
        placeholder="Write something…"
        labels={t.ui.richText}
      />
      <Row>
        <Button
          variant="outline"
          onClick={() => editor.current?.insertChip({ kind: "tag", id: "urgent", label: "Urgent" })}
        >
          Insert a tag
        </Button>
        <Button
          variant="outline"
          onClick={() => editor.current?.insertChip({ kind: "mention", id: "ada", label: "@Ada Martin" })}
        >
          Insert a mention
        </Button>
      </Row>
      {/* @bodyshell-example-end */}
      <Caption>The Markdown it gives</Caption>
      <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">{text}</pre>
    </Section>
  );
}
