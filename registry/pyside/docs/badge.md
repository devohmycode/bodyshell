# Badge

A small label or count: neutral, accent, success, warning or danger, each keeping a contrast of 4.5:1.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/badge.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Badge.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 800:

```qml
Card {
    title: tr["gallery.badge"]

    Flow {
        Layout.fillWidth: true
        spacing: 8

        Badge {
            objectName: "gallery-badge-neutral"
            text: tr["gallery.badge_neutral"]
        }

        Badge {
            objectName: "gallery-badge-accent"
            kind: "accent"
            text: tr["gallery.badge_count"].arg(3)
        }

        Badge {
            objectName: "gallery-badge-success"
            kind: "success"
            text: tr["gallery.badge_success"]
        }

        Badge {
            objectName: "gallery-badge-warning"
            kind: "warning"
            text: tr["gallery.badge_warning"]
        }

        Badge {
            objectName: "gallery-badge-danger"
            kind: "danger"
            text: tr["gallery.badge_danger"]
        }
    }
}
```
