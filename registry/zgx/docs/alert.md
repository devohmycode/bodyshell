# Alert

A message inside the page, a callout or a banner: info, success, warning, error and neutral tones with their icons, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/alert.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/banner.luau`
- the components it uses: [button](button.md), [tooltip](tooltip.md)
- `Callout = require("@self/banner").Callout,` in `ui/ds/components.luau`
- `Banner = require("@self/banner").Banner,` in `ui/ds/components.luau`

## Example

From `ui/pages/notices.luau`, line 61:

```lua
kit.block(
	ui.t("gallery.pages.notices.callouts.block"),
	ui.column {
		gap = "$space.3",
		w = 560,
		banner.Callout {
			tone = "info",
			title = ui.t("gallery.pages.notices.callouts.worktree"),
			body = ui.t("gallery.pages.notices.callouts.worktree_body"),
		},
		banner.Callout {
			tone = "warning",
			title = ui.t("gallery.pages.notices.callouts.conflicts"),
			body = ui.t("gallery.pages.notices.callouts.conflicts_body", { a = "tokens.luau", b = "zeron-dark.json" }),
			actions = {
				{ label = ui.t("gallery.pages.notices.callouts.resolve"), primary = true },
				{ label = ui.t("gallery.pages.notices.callouts.open_in_editor") },
			},
		},
		banner.Callout {
			tone = "success",
			title = ui.t("gallery.pages.notices.callouts.signed_in", { email = "ada@example.com" }),
			action = { label = ui.t("gallery.pages.notices.callouts.switch") },
		},
		ui.show(
			function()
				return shown:get()
			end,
			banner.Callout {
				tone = "danger",
				title = ui.t("gallery.pages.notices.callouts.check_failed"),
				body = ui.t("gallery.pages.notices.callouts.type_errors", { file = "badge.luau" }),
				action = { label = ui.t("gallery.pages.notices.show_output") },
				on_dismiss = function()
					shown:set(false)
				end,
			}
		),
		banner.Callout {
			tone = "neutral",
			title = ui.t("gallery.pages.notices.callouts.sync"),
			body = ui.t("gallery.pages.notices.callouts.sync_body"),
		},
	}
),
```
