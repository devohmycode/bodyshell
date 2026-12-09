# Collapsible

A header that shows or hides what is under it: a click, Enter or Space opens and closes it, its chevron turns, and assistive technology hears whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/collapsible.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/collapsible.luau`
- `Collapsible = require("@self/collapsible"),` in `ui/ds/components.luau`

## Example

From `ui/pages/collapsible.luau`, line 20:

```lua
kit.block(
	ui.t("gallery.pages.collapsible.closed"),
	Collapsible {
		open = advanced,
		title = ui.t("gallery.pages.collapsible.advanced"),
		description = ui.t("gallery.pages.collapsible.advanced_line"),
		w = 360,
		ds.Switch { value = proxy, label = ui.t("gallery.pages.collapsible.proxy") },
		ds.Switch { value = logs, label = ui.t("gallery.pages.collapsible.logs") },
	}
),
kit.block(
	ui.t("gallery.pages.collapsible.open"),
	Collapsible {
		open = details,
		title = ui.t("gallery.pages.collapsible.details"),
		w = 360,
		ds.Text { ui.t("gallery.pages.collapsible.details_body"), style = "caption", tone = "secondary", wrap = true },
	}
)
```
