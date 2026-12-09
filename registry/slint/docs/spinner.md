# Spinner

Spinner: Slint's spinner in the accent colour with an optional text, named for screen readers; it goes when `running` ends, and stands still where the system asks for less motion.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/spinner.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/spinner.slint`
- `export { Spinner } from "components/spinner.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 346:

```slint
HorizontalLayout {
    spacing: 12px;
    alignment: start;
    Spinner {
        running: root.loading;
        text: @tr("Loading the messages…");
    }
    Button {
        text: root.loading ? @tr("Stop") : @tr("Start again");
        clicked => {
            root.loading = !root.loading;
        }
    }
}
```
