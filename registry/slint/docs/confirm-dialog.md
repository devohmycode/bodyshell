# Confirm dialog

ConfirmDialog: a dialog before an action that cannot be undone, with the action in the danger colour and the focus on the safe answer; Escape answers it too.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/confirm-dialog.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/confirm-dialog.slint`
- the components it uses: [button](button.md), [dialog](dialog.md)
- `export { ConfirmDialog } from "components/confirm-dialog.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 40:

```slint
export component GalleryConfirm inherits ConfirmDialog {
    title: @tr("Delete the report?");
    message: @tr("The file goes for good: it cannot be brought back.");
    primary-text: @tr("Delete");
    secondary-text: @tr("Keep it");
    accepted => {
        GalleryState.confirm-answer = 1;
        GalleryState.confirm-open = false;
    }
    cancelled => {
        GalleryState.confirm-answer = 2;
        GalleryState.confirm-open = false;
    }
}
```

From `ui/pages/gallery.slint`, line 480:

```slint
open-confirm := Button {
    text: @tr("Delete the report…");
    kind: ButtonKind.danger;
    clicked => {
        GalleryState.confirm-open = true;
    }
}
```
