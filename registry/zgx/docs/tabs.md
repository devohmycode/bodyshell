# Tabs

Switches between the views of one thing, underline or pill, the chosen tab marked by an indicator; one Tab stop, the arrows move between tabs.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/tabs.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/tab_strip.luau`
- `ui/ds/tabs.luau`
- `Tabs = require("@self/tabs"),` in `ui/ds/components.luau`

## Example

From `ui/pages/tabs.luau`, line 19:

```lua
kit.block(
	ui.t("gallery.pages.tabs.sections.block"),
	ui.column {
		w = 560,
		Tabs {
			value = section,
			label = ui.t("gallery.pages.tabs.sections.label"),
			options = {
				{ value = "conversation", label = ui.t("gallery.pages.tabs.sections.conversation"), icon = "chat-round-line", count = 8 },
				{ value = "commits", label = ui.t("gallery.pages.tabs.sections.commits"), icon = "git-branch", count = 3 },
				{ value = "checks", label = ui.t("gallery.pages.tabs.sections.checks"), icon = "checklist", count = 12 },
				{ value = "files", label = ui.t("gallery.pages.tabs.sections.files"), icon = "document", count = 21 },
			},
		},
	}
),
kit.block(
	ui.t("gallery.pages.tabs.plain.block"),
	ui.column {
		w = 420,
		Tabs {
			value = settings,
			options = {
				{ value = "general", label = ui.t("gallery.pages.tabs.plain.general") },
				{ value = "agents", label = ui.t("gallery.pages.tabs.plain.agents") },
				-- (Git is a name, the same in every language.)
				{ value = "git", label = "Git" },
				{ value = "beta", label = ui.t("gallery.pages.tabs.plain.beta"), disabled = true },
			},
		},
	}
),
kit.block(
	ui.t("gallery.pages.tabs.pill.block"),
	Tabs {
		value = view,
		look = "pill",
		label = ui.t("gallery.pages.tabs.pill.label"),
		options = {
			{ value = "open", label = ui.t("gallery.pages.tabs.pill.open"), count = 14 },
			{ value = "review", label = ui.t("gallery.pages.tabs.pill.review"), count = 3 },
			{ value = "mine", label = ui.t("gallery.pages.tabs.pill.mine") },
			{ value = "closed", label = ui.t("gallery.pages.tabs.pill.closed") },
		},
	},
	Tabs {
		value = small,
		look = "pill",
		size = "sm",
		options = {
			{ value = "unified", label = ui.t("gallery.pages.tabs.pill.unified") },
			{ value = "split", label = ui.t("gallery.pages.tabs.pill.split") },
		},
	}
)
```
