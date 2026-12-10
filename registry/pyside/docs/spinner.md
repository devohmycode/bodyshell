# Spinner

Qt Quick's BusyIndicator with a label for assistive technology; it stops with the task and only fades where the system asks for less motion.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/spinner.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Spinner.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 685:

```qml
Card {
    title: tr["gallery.spinner"]

    RowLayout {
        Layout.fillWidth: true
        spacing: 12

        Button {
            objectName: "gallery-task"
            text: tr["gallery.task_start"]
            enabled: !task.running
            onClicked: task.start()
        }

        Spinner {
            objectName: "gallery-spinner"
            running: task.running
            label: tr["gallery.busy"]
        }

        Label {
            objectName: "gallery-task-state"
            Layout.fillWidth: true
            text: task.running ? tr["gallery.busy"] : tr["gallery.task_done"]
            color: theme.textMuted
        }
    }

    Timer {
        id: task

        interval: 1500
    }
}
```
