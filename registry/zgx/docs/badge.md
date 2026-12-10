# Badge

A small label or count: tones, looks and shapes, counts, dots and tags.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/badge.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/badge.luau`
- 21 texts in `ui/locales/en.json`
- 21 texts in `ui/locales/fr.json`
- `Badge = require("@self/badge").Badge,` in `ui/ds/components.luau`
- `Tag = require("@self/badge").Tag,` in `ui/ds/components.luau`
- `Count = require("@self/badge").Count,` in `ui/ds/components.luau`
- `Dot = require("@self/badge").Dot,` in `ui/ds/components.luau`

## Example

From `ui/pages/badges.luau`, line 63:

```lua
kit.block(ui.t("gallery.pages.badges.tones.block"), kit.row(table.unpack(tones)), kit.row(table.unpack(tones_md))),
kit.block(
	ui.t("gallery.pages.badges.looks.block"),
	kit.row(
		badge.Badge { ui.t("gallery.pages.badges.looks.soft"), tone = "accent", size = "md" },
		badge.Badge { ui.t("gallery.pages.badges.looks.solid"), tone = "accent", size = "md", look = "solid" },
		badge.Badge { ui.t("gallery.pages.badges.looks.outline"), tone = "accent", size = "md", look = "outline" },
		badge.Badge { ui.t("gallery.pages.badges.looks.pill"), tone = "success", size = "md", shape = "pill" },
		badge.Badge { ui.t("gallery.pages.badges.looks.new"), tone = "danger", look = "solid", shape = "pill" },
		badge.Badge { "v0.1.0", mono = true },
		badge.Badge { icon = "star-bold", tone = "warning", label = ui.t("gallery.pages.badges.looks.favourite") }
	)
),
```
