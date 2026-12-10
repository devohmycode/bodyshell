# Card

A framed group on the theme's surface colour (raised, sunken or overlay) that holds a title, content and actions, and may be selected.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/card.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/surface.luau`
- `Surface = require("@self/surface"),` in `ui/ds/components.luau`

## Example

From `ui/pages/surfaces.luau`, line 61:

```lua
kit.block(
	ui.t("gallery.pages.surfaces.card.block"),
	ds.Surface {
		kind = "raised",
		w = 320,
		p = "$space.4",
		gap = "$space.3",
		ds.Text { ui.t("gallery.pages.surfaces.card.title"), style = "heading" },
		ds.Text { ui.t("gallery.pages.surfaces.card.body"), style = "caption", tone = "secondary", wrap = true },
		ui.row {
			gap = "$space.2",
			justify = "end",
			ds.Button { ui.t("gallery.pages.surfaces.card.later"), tone = "ghost", size = "sm" },
			ds.Button { ui.t("gallery.pages.surfaces.card.open"), size = "sm" },
		},
	}
)
```
