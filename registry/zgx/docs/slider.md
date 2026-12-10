# Slider

A value within a range, with a step and its value shown; the arrows, Page Up and Page Down, Home and End move it.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/slider.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/slider.luau`
- 1 text in `ui/locales/en.json`
- 1 text in `ui/locales/fr.json`
- `Slider = require("@self/slider"),` in `ui/ds/components.luau`

## Example

From `ui/pages/choices.luau`, line 111:

```lua
kit.block(
	ui.t("gallery.pages.choices.blocks.slider"),
	ui.column {
		gap = "$space.5",
		w = 360,
		Slider {
			value = volume,
			min = 0,
			max = 100,
			step = 1,
			label = ui.t("gallery.pages.choices.volume"),
			w_full = true,
			format = function(v)
				-- (A percentage in the locale's way: "60%", "60 %".)
				return ui.t("gallery.pages.choices.percent", { n = math.floor(v) }):get()
			end,
		},
		Slider {
			value = scale,
			min = 75,
			max = 150,
			label = ui.t("gallery.pages.choices.scale"),
			w_full = true,
			marks = {
				{ value = 75, label = ui.t("gallery.pages.choices.percent", { n = 75 }) },
				{ value = 100, label = ui.t("gallery.pages.choices.percent", { n = 100 }) },
				{ value = 125, label = ui.t("gallery.pages.choices.percent", { n = 125 }) },
				{ value = 150, label = ui.t("gallery.pages.choices.percent", { n = 150 }) },
			},
		},
		Slider {
			value = opacity,
			min = 0.5,
			max = 1,
			step = 0.01,
			label = ui.t("gallery.pages.choices.opacity"),
			w_full = true,
			disabled = true,
			format = function(v)
				return ui.t("gallery.pages.choices.percent", { n = math.floor(v * 100 + 0.5) }):get()
			end,
		},
	}
),
```
