# Button

A button that runs an action: primary, secondary, ghost and danger tones, three sizes, an icon beside its text or alone with an accessible name, and a busy state.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/button.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/button.luau`
- `Button = require("@self/button"),` in `ui/ds/components.luau`

## Example

From `ui/pages/buttons.luau`, line 14:

```lua
kit.block(
	ui.t("gallery.pages.buttons.blocks.tones"),
	kit.row(
		ds.Button { ui.t("gallery.pages.buttons.continue") },
		ds.Button { ui.t("gallery.pages.buttons.secondary"), tone = "secondary" },
		ds.Button { ui.t("gallery.pages.buttons.back"), tone = "ghost" },
		ds.Button { ui.t("gallery.pages.buttons.accent"), tone = "accent" }
	)
),
kit.block(
	ui.t("gallery.pages.buttons.blocks.sizes"),
	kit.row(
		ds.Button { ui.t("gallery.pages.buttons.small"), size = "sm" },
		ds.Button { ui.t("gallery.pages.buttons.medium") },
		ds.Button { ui.t("gallery.pages.buttons.large"), size = "lg" }
	)
),
kit.block(
	ui.t("gallery.pages.buttons.blocks.shapes"),
	kit.row(
		ds.Button { ui.t("gallery.pages.buttons.continue"), shape = "pill" },
		ds.Button { ui.t("gallery.pages.buttons.secondary"), tone = "secondary", shape = "pill" },
		ds.Button { ui.t("gallery.pages.buttons.back"), tone = "ghost", shape = "pill" },
		ds.Button { ui.t("gallery.pages.buttons.accent"), tone = "accent", shape = "pill" }
	)
),
kit.block(
	ui.t("gallery.pages.buttons.blocks.with_icon"),
	kit.row(
		ds.Button { ds.Icon { name = "plus" }, ui.t("gallery.pages.buttons.new") },
		ds.Button { tone = "secondary", ds.Icon { name = "copy" }, ui.t("gallery.pages.buttons.copy") },
		ds.Button { tone = "ghost", ds.Icon { name = "refresh" }, ui.t("gallery.pages.buttons.retry") },
		ds.Button { tone = "accent", ui.t("gallery.pages.buttons.open"), ds.Icon { name = "arrow-up-right" } },
		ds.Button { tone = "secondary", shape = "pill", ui.t("gallery.pages.buttons.continue"), ds.Icon { name = "arrow-right" } }
	)
),
kit.block(
	ui.t("gallery.pages.buttons.blocks.icon_only"),
	kit.row(
		ds.Button { icon = true, label = ui.t("gallery.pages.buttons.new"), ds.Icon { name = "plus" } },
		ds.Button { icon = true, tone = "secondary", label = ui.t("gallery.pages.buttons.settings"), ds.Icon { name = "settings-minimalistic" } },
		ds.Button { icon = true, tone = "ghost", label = ui.t("gallery.pages.buttons.more"), ds.Icon { name = "more-horizontal" } },
		ds.Button { icon = true, tone = "accent", label = ui.t("gallery.pages.buttons.done"), ds.Icon { name = "check" } },
		ds.Button { icon = true, tone = "ghost", label = ui.t("gallery.pages.buttons.delete"), ds.Icon { name = "trash-bin-minimalistic" } }
	),
	kit.row(
		ds.Button { icon = true, size = "sm", tone = "secondary", label = ui.t("gallery.pages.buttons.edit"), ds.Icon { name = "pen", size = 14 } },
		ds.Button { icon = true, tone = "secondary", label = ui.t("gallery.pages.buttons.edit"), ds.Icon { name = "pen" } },
		ds.Button { icon = true, size = "lg", tone = "secondary", label = ui.t("gallery.pages.buttons.edit"), ds.Icon { name = "pen", size = 18 } },
		ds.Button { icon = true, shape = "pill", tone = "secondary", label = ui.t("gallery.pages.buttons.close"), ds.Icon { name = "close" } },
		ds.Button { icon = true, shape = "pill", size = "lg", label = ui.t("gallery.pages.buttons.send"), ds.Icon { name = "arrow-right", size = 18 } }
	)
),
kit.block(ui.t("gallery.pages.buttons.blocks.states"), kit.row(ds.Button { ui.t("gallery.pages.buttons.disabled"), disabled = true }, ds.Button { icon = true, disabled = true, label = ui.t("gallery.pages.buttons.add"), ds.Icon { name = "plus" } }))
```
