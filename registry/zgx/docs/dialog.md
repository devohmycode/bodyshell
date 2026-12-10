# Dialog

A window over the app with a title, content and actions: the focus stays inside, Escape closes it and the focus goes back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/dialog.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/dialog.luau`
- the components it uses: [button](button.md), [text-field](text-field.md), [tooltip](tooltip.md)
- 3 texts in `ui/locales/en.json`
- 3 texts in `ui/locales/fr.json`
- `Dialog = require("@self/dialog").Dialog,` in `ui/ds/components.luau`
- `Sheet = require("@self/dialog").Sheet,` in `ui/ds/components.luau`

## Example

From `ui/pages/overlays.luau`, line 34:

```lua
kit.block(
	ui.t("gallery.pages.overlays.dialogs"),
	kit.row(
		Button { ui.t("gallery.pages.overlays.rename.action"), tone = "secondary", on_click = ui.set(ask, true) },
		Button { ui.t("gallery.pages.overlays.discard.button"), tone = "secondary", on_click = ui.set(discard, true) },
		Button { ui.t("gallery.pages.overlays.delete.action"), tone = "danger", on_click = ui.set(delete, true) }
	)
),
```

From `ui/pages/overlays.luau`, line 62:

```lua
dialog.Dialog {
	open = ask,
	title = ui.t("gallery.pages.overlays.rename.title"),
	confirm = { label = ui.t("gallery.pages.overlays.rename.action") },
	TextField {
		value = name,
		placeholder = ui.t("gallery.pages.overlays.components"),
		w_full = true,
		autofocus = true,
		name = ui.t("gallery.pages.overlays.rename.name"),
	},
},
```
