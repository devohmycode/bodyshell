# Dropdown menu

A menu opened from a button, with headings, separators, checked, disabled and danger items and their shortcuts, moved with the arrows.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/dropdown-menu.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/menu.luau`
- `Menu = require("@self/menu"),` in `ui/ds/components.luau`

## Example

From `ui/pages/menu.luau`, line 64:

```lua
block(ui.t("gallery.pages.menu.in_place"), panel()),
```

From `ui/pages/menu.luau`, line 87:

```lua
block(
	ui.t("gallery.pages.menu.open"),
	ui.row {
		-- (The popover draws its anchor, the trigger, in place.)
		ui.popover(Menu.panel {
			open = open,
			anchor = trigger,
			placement = { side = "bottom", align = "start", offset = 4 },
			w = "$zeron.menu.width",
			build = function()
				return Menu.Group {
					Menu.Row { icon = "pen", label = ui.t("gallery.pages.menu.rename"), on_click = function() open:set(false) end },
					Menu.Row { icon = "archive-minimalistic", label = ui.t("gallery.pages.menu.archive_all"), on_click = function() open:set(false) end },
					Menu.Row { icon = "trash-bin-minimalistic", label = ui.t("gallery.pages.menu.delete"), danger = true, on_click = function() open:set(false) end },
				}
			end,
		}),
	}
),
```
