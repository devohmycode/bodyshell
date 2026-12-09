# Radio group

One choice among a few, all in sight: one Tab stop for the group, the arrows moving and choosing.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/radio-group.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/radio.luau`
- `RadioGroup = require("@self/radio"),` in `ui/ds/components.luau`

## Example

From `ui/pages/checkbox.luau`, line 105:

```lua
kit.block(
	ui.t("gallery.pages.checkbox.radio.block"),
	ui.row {
		gap = "$space.7",
		items = "start",
		flex_wrap = true,
		ui.column {
			w = 300,
			RadioGroup {
				value = strategy,
				label = ui.t("gallery.pages.checkbox.radio.strategy"),
				options = {
					{ value = "merge", label = ui.t("gallery.pages.checkbox.radio.merge"), description = ui.t("gallery.pages.checkbox.radio.merge_line") },
					{ value = "squash", label = ui.t("gallery.pages.checkbox.radio.squash"), description = ui.t("gallery.pages.checkbox.radio.squash_line") },
					{ value = "rebase", label = ui.t("gallery.pages.checkbox.radio.rebase"), description = ui.t("gallery.pages.checkbox.radio.rebase_line") },
					{ value = "ff", label = ui.t("gallery.pages.checkbox.radio.ff"), description = ui.t("gallery.pages.checkbox.radio.ff_line"), disabled = true },
				},
			},
		},
		RadioGroup {
			value = density,
			label = ui.t("gallery.pages.checkbox.radio.density"),
			direction = "row",
			options = {
				{ value = "compact", label = ui.t("gallery.pages.checkbox.radio.compact") },
				{ value = "regular", label = ui.t("gallery.pages.checkbox.radio.regular") },
				{ value = "roomy", label = ui.t("gallery.pages.checkbox.radio.roomy") },
			},
		},
	}
)
```
