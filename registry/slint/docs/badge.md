# Badge

Badge: a small label or count, neutral, accent, success, warning or danger.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/badge.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/badge.slint`
- `export { Badge, BadgeKind } from "components/badge.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 589:

```slint
HorizontalLayout {
    spacing: 8px;
    alignment: start;
    Badge {
        text: @tr("Draft");
    }
    Badge {
        text: "3";
        kind: BadgeKind.accent;
    }
    Badge {
        text: @tr("Done");
        kind: BadgeKind.success;
    }
    Badge {
        text: @tr("Pending");
        kind: BadgeKind.warning;
    }
    Badge {
        text: @tr("Failed");
        kind: BadgeKind.danger;
    }
}
```
