// The gallery's section for the rich text editor: the Markdown it gives is
// shown under it, and two buttons put a chip in from outside.
import { useRef, useState } from "react";

import { Button } from "../../components/ui/button.tsx";
import { RichTextEditor, type RichTextEditorHandle } from "../../components/ui/rich-text-editor.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

export function EditorGallery() {
  const { t } = useI18n();
  const texts = t.gallery.editorDemo;
  // The first text is in the language in use when the page opens; after that, it is the reader's.
  const [text, setText] = useState(() => texts.start.join("\n"));
  const editor = useRef<RichTextEditorHandle>(null);
  return (
    <Section title={texts.section}>
      {/* @bodyshell-example rich-text-editor */}
      {/* The value is Markdown; a chip is put in from outside, through the editor's handle. */}
      <RichTextEditor
        ref={editor}
        value={text}
        onValueChange={setText}
        placeholder={texts.placeholder}
        labels={t.ui.richText}
      />
      <Row>
        <Button
          variant="outline"
          onClick={() => editor.current?.insertChip({ kind: "tag", id: "urgent", label: texts.urgent })}
        >
          {texts.insertTag}
        </Button>
        <Button
          variant="outline"
          onClick={() => editor.current?.insertChip({ kind: "mention", id: "ada", label: "@Ada Martin" })}
        >
          {texts.insertMention}
        </Button>
      </Row>
      {/* @bodyshell-example-end */}
      <Caption>{texts.markdown}</Caption>
      <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">{text}</pre>
    </Section>
  );
}
