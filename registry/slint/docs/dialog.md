# Dialog

Dialog: a modal panel over the window with a title, a message, extra content and two buttons; Tab stays inside, Escape cancels, and the page gives the focus back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/dialog.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/dialog.slint`
- the components it uses: [button](button.md)
- `export { Dialog } from "components/dialog.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 22:

```slint
export component GalleryDialog inherits Dialog {
    title: @tr("Publish the draft?");
    message: @tr("Everyone with the link will be able to read it.");
    primary-text: @tr("Publish");
    secondary-text: @tr("Cancel");
    accepted => {
        GalleryState.dialog-answer = 1;
        GalleryState.dialog-open = false;
    }
    cancelled => {
        GalleryState.dialog-answer = 2;
        GalleryState.dialog-open = false;
    }
}
```

From `ui/pages/gallery.slint`, line 463:

```slint
open-dialog := Button {
    text: @tr("Open the dialog");
    clicked => {
        GalleryState.dialog-open = true;
    }
}
```
