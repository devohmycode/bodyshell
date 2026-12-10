# Progress bar

Qt Quick's ProgressBar, dressed by the window's palette: a value, or indeterminate when the total is unknown.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/progress-bar.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/ProgressBar.qml`
- `ProgressBar 1.0 ProgressBar.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 652:

```qml
Card {
    title: tr["gallery.progress"]

    RowLayout {
        Layout.fillWidth: true
        spacing: 12

        ProgressBar {
            objectName: "gallery-progress"
            Layout.fillWidth: true
            from: 0
            to: 100
            value: slider.value
            Accessible.name: tr["gallery.progress"]
        }

        Label {
            Layout.preferredWidth: 48
            text: tr["gallery.percent"].arg(Math.round(slider.value))
            horizontalAlignment: Text.AlignRight
        }
    }

    ProgressBar {
        objectName: "gallery-progress-unknown"
        Layout.fillWidth: true
        indeterminate: true
        Accessible.name: tr["gallery.progress_unknown"]
    }
}
```
