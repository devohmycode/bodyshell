# Empty state

What a page shows when it has nothing yet: an icon, a title, a text and optional actions.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/empty-state.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/empty_state.luau`
- the components it uses: [button](button.md)
- `EmptyState = require("@self/empty_state"),` in `ui/ds/components.luau`

## Example

From `ui/pages/feedback.luau`, line 20:

```lua
kit.block(
	ui.t("gallery.pages.feedback.empty.block"),
	ui.row {
		gap = "$space.4",
		items = "stretch",
		flex_wrap = true,
		Surface {
			kind = "raised",
			w = 400,
			EmptyState {
				icon = "pull-request",
				title = ui.t("gallery.pages.feedback.empty.prs"),
				body = ui.t("gallery.pages.feedback.empty.prs_body"),
				action = { label = ui.t("gallery.pages.feedback.empty.new_pr"), icon = "plus" },
				secondary = { label = ui.t("gallery.pages.feedback.empty.learn_more") },
			},
		},
		Surface {
			kind = "raised",
			w = 280,
			EmptyState {
				icon = "check-circle",
				size = "sm",
				fill = true,
				title = ui.t("gallery.pages.feedback.empty.clean"),
				body = ui.t("gallery.pages.feedback.empty.clean_body"),
			},
		},
		Surface {
			kind = "raised",
			w = 280,
			EmptyState {
				icon = "search",
				size = "sm",
				fill = true,
				-- (What was searched for is data, a value of the message.)
				title = ui.t("gallery.pages.feedback.empty.no_results", { query = "zgx" }),
				body = ui.t("gallery.pages.feedback.empty.no_results_body"),
				action = { label = ui.t("gallery.pages.feedback.empty.clear_filter") },
			},
		},
	}
),
```
