# Confirm dialog

A dialog that asks before an action: a destructive one has its confirm in the danger colour and starts on Cancel, and Escape cancels.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/confirm-dialog.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/confirm_dialog.luau`
- the components it uses: [dialog](dialog.md)
- `ConfirmDialog = require("@self/confirm_dialog"),` in `ui/ds/components.luau`

## Example

From `ui/pages/overlays.luau`, line 39:

```lua
Button { ui.t("gallery.pages.overlays.discard.button"), tone = "secondary", on_click = ui.set(discard, true) },
Button { ui.t("gallery.pages.overlays.delete.action"), tone = "danger", on_click = ui.set(delete, true) }
```

From `ui/pages/overlays.luau`, line 76:

```lua
ConfirmDialog {
	open = discard,
	title = ui.t("gallery.pages.overlays.discard.title", { n = 3 }),
	-- File names are data, the same in every language.
	body = ui.t("gallery.pages.overlays.discard.body", {
		first = "badge.luau",
		second = "tokens.luau",
		third = "zeron-dark.json",
	}),
	tone = "danger",
	confirm = { label = ui.t("gallery.pages.overlays.discard.confirm") },
},
-- The branch's name is data: the word to type is the same in every
-- language.
ConfirmDialog {
	open = delete,
	title = ui.t("gallery.pages.overlays.delete.title", { branch = "feature/components" }),
	body = ui.t("gallery.pages.overlays.delete.body"),
	tone = "danger",
	size = "md",
	confirm_text = "feature/components",
	confirm = { label = ui.t("gallery.pages.overlays.delete.action") },
},
```
