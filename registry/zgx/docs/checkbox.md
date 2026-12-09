# Checkbox

A yes or no applied later, in a form: on, off and mixed, its label toggling it too, with a line under the label saying more.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/checkbox.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/checkbox.luau`
- `Checkbox = require("@self/checkbox"),` in `ui/ds/components.luau`

## Example

From `ui/pages/checkbox.luau`, line 61:

```lua
kit.block(
	ui.t("gallery.pages.checkbox.states.block"),
	kit.row(
		Checkbox { value = a, label = ui.t("gallery.pages.checkbox.states.checked") },
		Checkbox { value = b, label = ui.t("gallery.pages.checkbox.states.unchecked") },
		Checkbox {
			value = function()
				return false
			end,
			mixed = function()
				return true
			end,
			label = ui.t("gallery.pages.checkbox.states.mixed"),
		},
		Checkbox { value = c, label = ui.t("gallery.pages.checkbox.states.disabled"), disabled = true },
		Checkbox { value = b, name = ui.t("gallery.pages.checkbox.states.alone") }
	)
),
kit.block(
	ui.t("gallery.pages.checkbox.described.block"),
	ui.column {
		w = 360,
		gap = "$space.3",
		Checkbox { value = a, label = ui.t("gallery.pages.checkbox.described.sign"), description = ui.t("gallery.pages.checkbox.described.sign_line") },
		Checkbox { value = b, label = ui.t("gallery.pages.checkbox.described.push"), description = ui.t("gallery.pages.checkbox.described.push_line") },
	}
),
kit.block(
	ui.t("gallery.pages.checkbox.folder.block"),
	ui.column {
		gap = "$space.2",
		Checkbox {
			value = all,
			mixed = some,
			on_change = function(on)
				staged:set { on, on, on }
			end,
			label = "ds/",
		},
		table.unpack(files),
	}
),
```
