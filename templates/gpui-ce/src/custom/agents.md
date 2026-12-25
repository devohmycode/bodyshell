# This folder is Bodyshell's user layer

Bodyshell reads this folder to change its look, its navigation pane, its keyboard shortcuts and its words, without
touching its code. The person's own choices in Settings > Appearance (`../settings.toml`) come over it.
<!-- @bodyshell:if agents -->
It also runs the plugins the person allowed.
<!-- @bodyshell:end -->

## If you are an AI agent

**Use Bodyshell's MCP server, not these files.** Start it with `bodyshell --mcp` (the app's own executable). Its tools
validate each change, journal it so that the person can undo it, and show it in the running app with Keep and Undo.
Call `ui_describe` first, then `ui_guide` for the topic you need. The skill `bodyshell-customize` (in the app's
repository, `skills/bodyshell-customize/`) says the same at more length.

If you have no MCP server and must edit the files by hand:

- Keep each file valid. The running app reads a file again within a second of a change; a file with an error is left
  out and its errors are listed in Settings > Appearance > General > Customizations.
- A change made by hand is **not journaled** and cannot be undone from the app. Copy a file before you change it.
- Every word you rename goes in both `locales/en.json` and `locales/fr.json`.
- Never write in `.history/`: it is the journal.
<!-- @bodyshell:if agents -->
- Never add or change a plugin by hand: a plugin put in `plugins/` outside the server waits for the person's consent,
  and one whose files changed is shown as changed outside the app's tools. Write it with the server's `plugin_*` tools.
<!-- @bodyshell:end -->

## The files

| File | What it changes |
| --- | --- |
| `theme/tokens.json` | Shapes, fonts and colours of both modes, as design tokens (DTCG 2025.10) |
| `theme/tokens.dark.json`, `theme/tokens.light.json` | Colours of one mode, over the shared ones |
| `layout.json` | The navigation pane: groups, order, hidden pages, the start page |
| `keybindings.json` | Keyboard shortcuts for the app's actions, over its own and those the plugins ask for |
| `locales/en.json`, `locales/fr.json` | The interface's words, renamed, in English and in French |
| `bodyshell.lock.json` | The app, the version of these formats (and each plugin's version, files and permissions) |
<!-- @bodyshell:if agents -->
| `plugins/<id>/` | An installed plugin: its manifest, its words in both languages, its pages |
| `plugins/.drafts/<id>/` | A plugin an agent is writing, run only in the preview |
| `plugins/.pending/` | Installs waiting for the person's consent |
<!-- @bodyshell:end -->
| `.history/` | The journal: one folder per change, with the files as they were before |

## If something goes wrong

Hold Shift while Bodyshell starts, or start it with `--safe-mode`: this folder is not read for that run, and Settings >
Appearance > General > Customizations can undo the last changes. A start that does not finish turns the safe mode on by
itself at the next one.
