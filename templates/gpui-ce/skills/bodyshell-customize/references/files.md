# Without the MCP server: the files

Use this only when the app's MCP server cannot be started. Changes made by hand are **not journaled**: the person cannot
undo them from the app. Copy a file before you change it, and tell the person what you changed.

The user layer is the folder `custom` in the app's settings folder:

| System | Settings folder |
| --- | --- |
| Windows | `%APPDATA%\bodyshell-gpui-ce\` |
| macOS | `~/Library/Application Support/bodyshell-gpui-ce/` |
| Linux | `~/.config/bodyshell-gpui-ce/` |

(`BODYSHELL_CONFIG_DIR` points it elsewhere.)

| File | Format |
| --- | --- |
| `custom/theme/tokens.json`, `tokens.dark.json`, `tokens.light.json` | references/tokens.md |
| `custom/layout.json` | references/layout.md |
| `custom/keybindings.json` | references/keybindings.md |
| `custom/locales/en.json`, `custom/locales/fr.json` | references/labels.md |
| `settings.toml` | references/settings.md (TOML, not JSON) |

The JSON Schemas in `assets/schemas/` describe the JSON files; an editor that reads `$schema` checks them as you type.

- Write each file whole and valid: the running app reads it again within a second. A file with an error is left out (a
  token file loses only its wrong tokens, a keybindings file only its wrong bindings, a layout file is ignored whole),
  and its errors are listed in Settings > Appearance > General > Customizations.
- Never write in `custom/.history/`: it is the journal of the changes made through the app and its server.
