# Progress bar

How far a task has gone, as a bar: its value shown, or an indeterminate sweep while the total is unknown.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/progress-bar.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/progress.luau`
- `ui/ds/progress_common.luau`
- 3 texts in `ui/locales/en.json`
- 3 texts in `ui/locales/fr.json`
- `ProgressBar = require("@self/progress").ProgressBar,` in `ui/ds/components.luau`

## Example

From `ui/pages/feedback.luau`, line 65:

```lua
kit.block(
	ui.t("gallery.pages.feedback.bar.block"),
	ui.column {
		gap = "$space.4",
		w = 360,
		progress.ProgressBar { value = amount, w_full = true, label = ui.t("gallery.pages.feedback.bar.uploading") },
		progress.ProgressBar { value = amount, w_full = true, size = "thin", tone = "success" },
		progress.ProgressBar { w_full = true, label = ui.t("gallery.pages.feedback.bar.indexing") },
		progress.ProgressBar { value = amount, w_full = true, size = "thick", tone = "warning" },
	},
	kit.row(
		Button {
			ui.t("gallery.pages.feedback.bar.less"),
			size = "sm",
			tone = "secondary",
			on_click = function()
				amount:set(math.max(0, amount:peek() - 0.2))
			end,
		},
		Button {
			ui.t("gallery.pages.feedback.bar.more"),
			size = "sm",
			tone = "secondary",
			on_click = function()
				amount:set(math.min(1, amount:peek() + 0.2))
			end,
		}
	)
),
```
