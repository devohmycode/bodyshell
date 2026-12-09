# Toast

A notification at the bottom right of the window: `ToastState.show(severity, title, text, action)` from Slint or Rust, with info, success, warning and error looks, an optional action and a close button. It goes away after five seconds, stays while hovered, never takes the focus and is announced as a live region; ui/app.slint lays the ToastLayer over the window.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/toast.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/toast.slint`
- `ui/icons/close.svg`
- the components it uses: [alert](alert.md), [button](button.md)
- 1 text in `locales/fr/LC_MESSAGES/{slug}.po`
- `export { ToastState, ToastLayer } from "components/toast.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 530:

```slint
HorizontalLayout {
    spacing: 8px;
    alignment: start;
    Button {
        text: @tr("Information");
        clicked => {
            ToastState.show(Severity.info, @tr("Sync is on"), @tr("Your files are kept up to date."), "");
        }
    }
    Button {
        text: @tr("Success");
        clicked => {
            root.undone = false;
            ToastState.show(Severity.success, @tr("Message archived"), "", @tr("Undo"));
        }
    }
    Button {
        text: @tr("Warning");
        clicked => {
            ToastState.show(Severity.warning, @tr("Low disk space"), @tr("Less than 1 GB is left."), "");
        }
    }
    Button {
        text: @tr("Error");
        clicked => {
            ToastState.show(Severity.error, @tr("Upload failed"), @tr("The connection was lost."), "");
        }
    }
}
Text {
    text: root.undone ? @tr("The message is back in the inbox.") : @tr("A toast goes away after five seconds; it stays while the pointer is over it.");
    color: Theme.c.text-secondary;
    wrap: word-wrap;
}
```
