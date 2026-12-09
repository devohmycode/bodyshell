# Toast

A notification that goes away by itself, kept while hovered, with info, success, warning and error tones and an optional action; it never takes the focus.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/toast.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/toast.luau`
- the components it uses: [button](button.md), [tooltip](tooltip.md)
- `toast = require("@self/toast"),` in `ui/ds/components.luau`

## Example

From `ui/pages/notices.luau`, line 108:

```lua
kit.block(
	ui.t("gallery.pages.notices.toasts.block"),
	kit.row(
		Button {
			ui.t("gallery.pages.notices.toasts.success"),
			tone = "secondary",
			on_click = function()
				toast.show {
					title = ui.t("gallery.pages.notices.toasts.pushed"),
					body = ui.t("gallery.pages.notices.toasts.pushed_body", { branch = "feature/components" }),
					tone = "success",
				}
			end,
		},
		Button {
			ui.t("gallery.pages.notices.toasts.with_action"),
			tone = "secondary",
			on_click = function()
				toast.show {
					title = ui.t("gallery.pages.notices.toasts.deleted"),
					body = "feature/old",
					action = { label = ui.t("gallery.pages.notices.toasts.undo"), run = function() end },
				}
			end,
		},
		Button {
			ui.t("gallery.pages.notices.toasts.warning"),
			tone = "secondary",
			on_click = function()
				toast.show {
					title = ui.t("gallery.pages.notices.toasts.slow"),
					body = ui.t("gallery.pages.notices.toasts.queued"),
					tone = "warning",
				}
			end,
		},
		Button {
			ui.t("gallery.pages.notices.toasts.danger"),
			tone = "secondary",
			on_click = function()
				toast.show {
					title = ui.t("gallery.pages.notices.toasts.save_failed"),
					body = ui.t("gallery.pages.notices.toasts.exit_code"),
					tone = "danger",
					action = { label = ui.t("gallery.pages.notices.show_output"), run = function() end },
				}
			end,
		},
		Button {
			ui.t("gallery.pages.notices.toasts.plain"),
			tone = "ghost",
			on_click = function()
				toast.show { title = ui.t("gallery.pages.notices.toasts.copied") }
			end,
		}
	)
)
```
