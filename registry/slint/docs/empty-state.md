# Empty state

EmptyState: an icon, a title, a text and an optional action, centred, for a page or a list that has nothing yet.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/empty-state.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/empty-state.slint`
- the components it uses: [button](button.md)
- `export { EmptyState } from "components/empty-state.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 620:

```slint
EmptyState {
    icon: @image-url("../icons/inbox.svg");
    title: @tr("No messages yet");
    text: @tr("The messages you receive show up here.");
    action-text: @tr("Refresh");
}
```
