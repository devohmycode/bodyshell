# Switch

An on or off applied at once, as a setting is: the label toggles it too, and assistive technology hears its state.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/switch.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/switch.luau`
- `Switch = require("@self/switch"),` in `ui/ds/components.luau`

## Example

From `ui/pages/toggles.luau`, line 17:

```lua
kit.block(
	ui.t("gallery.pages.toggles.blocks.switch"),
	kit.row(
		ds.Switch { value = on, label = ui.t("gallery.pages.toggles.example") },
		ds.Text {
			function()
				return if on:get() then ui.t("gallery.pages.toggles.on"):get() else ui.t("gallery.pages.toggles.off"):get()
			end,
			tone = "secondary",
		}
	)
),
```
