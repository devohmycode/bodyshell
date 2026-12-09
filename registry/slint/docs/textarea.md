# Text area

TextArea: several lines of text with its label above (a click on it focuses the area), a placeholder, and a hint or an error under it; it grows with its text from `min-lines` to `max-lines`, then scrolls and keeps the caret in view.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/textarea.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/text-area.slint`
- `export { TextArea } from "components/text-area.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 225:

```slint
TextArea {
    label: @tr("Message");
    placeholder: @tr("A few words for the team");
    hint: @tr("It grows with the text, then scrolls. At most 200 characters.");
    error: root.message.character-count > 200 ? @tr("At most 200 characters: {} too many.", root.message.character-count - 200) : "";
    text <=> root.message;
}
```
