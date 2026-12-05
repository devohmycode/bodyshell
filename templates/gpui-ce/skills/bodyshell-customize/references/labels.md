# The interface's words: `locales/en.json` and `locales/fr.json`

Rename texts with `labels_patch`, in English and in French in the same call.

```json
{ "summary": "Call the conversation page Chat",
  "en": { "Conversation": "Chat" },
  "fr": { "Conversation": "Discussion" } }
```

- The **keys** are the texts as the code writes them, in English: find them with `labels_find` (it searches the English,
  the French and the words already renamed). A key that is not a text of the interface is refused.
- The **values** are the words to show instead: 1 to 120 characters, keeping the text's `{values}` exactly
  (`"Open “{page}”"` becomes `"Go to {page}"`, not `"Go there"`).
- A text renamed in one language must be renamed in the other: the interface is always in English and in French.
- `null` puts a text back: `{ "en": { "Conversation": null }, "fr": { "Conversation": null } }`.

A page's name in the pane, the title bar and its header is one text: renaming `Conversation` renames all three. Group
headings are texts too (`Application`, `Components`, `AI agents`), or give your own group a title in `layout.json`.

Keep the person's words: rename what they asked, in the tone of the rest of the interface (short, plain, sentence case).
