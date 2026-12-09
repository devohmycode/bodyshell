# Progress bar

ProgressBar: how far a task has gone, from 0 to 1, with its value for screen readers, or a bar that runs across it while the total is unknown (`indeterminate`), still where the system asks for less motion.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/progress-bar.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/progress-bar.slint`
- `export { ProgressBar } from "components/progress-bar.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 334:

```slint
ProgressBar {
    label: @tr("Progress");
    progress: root.volume / 100;
}
// a task whose total is unknown, which ends with the spinner's below
ProgressBar {
    label: @tr("Copying the files");
    indeterminate: root.loading;
    progress: 1;
}
```
