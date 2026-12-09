# Separator

A hairline between groups, across or down, stronger for the rule that divides a page, or with a word in it.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/separator.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/separator.luau`
- `Separator = require("@self/separator"),` in `ui/ds/components.luau`

## Example

From `ui/pages/separator.luau`, line 15:

```lua
kit.block(
	ui.t("gallery.pages.separator.across"),
	ui.column {
		w = 360,
		gap = "$space.3",
		ds.Text { ui.t("gallery.pages.separator.above"), tone = "secondary" },
		Separator {},
		ds.Text { ui.t("gallery.pages.separator.below"), tone = "secondary" },
		Separator { strong = true },
		ds.Button { ui.t("gallery.pages.separator.sign_in"), tone = "secondary", w_full = true },
		Separator { label = ui.t("gallery.pages.separator.or") },
		ds.Button { ui.t("gallery.pages.separator.new_account"), tone = "ghost", w_full = true },
	}
),
kit.block(
	ui.t("gallery.pages.separator.down"),
	ds.Glass {
		kind = "island",
		p = "$space.1",
		ui.row {
			gap = "$space.1",
			items = "center",
			ds.IconButton { icon = "copy", label = ui.t("gallery.pages.separator.copy") },
			ds.IconButton { icon = "scissors", label = ui.t("gallery.pages.separator.cut") },
			Separator { vertical = true },
			ds.IconButton { icon = "trash-bin-minimalistic", label = ui.t("gallery.pages.separator.delete") },
		},
	},
	ui.row {
		gap = "$space.4",
		items = "center",
		ui.column {
			gap = "$space.1",
			ds.Text { ui.t("gallery.pages.separator.left_title"), style = "heading" },
			ds.Text { ui.t("gallery.pages.separator.left_body"), style = "caption", tone = "secondary" },
		},
		Separator { vertical = true, length = "full" },
		ui.column {
			gap = "$space.1",
			ds.Text { ui.t("gallery.pages.separator.right_title"), style = "heading" },
			ds.Text { ui.t("gallery.pages.separator.right_body"), style = "caption", tone = "secondary" },
		},
	}
)
```
