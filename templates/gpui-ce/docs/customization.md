# Customizations: the user layer, its journal and its MCP server

Bodyshell can be changed by the person who uses it, or by an AI agent working for them, without touching its code: its
look, its navigation pane, its keyboard shortcuts and its words (phase 1 of the design "Agent-editable Bodyshell": data
layer, change engine, MCP server and skill).
<!-- @bodyshell:if agents -->
It can also be extended with plugins an agent writes: small web pages, each in a box of its own, that add pages,
commands and tools (phase 2, see [Plugins](#plugins)).
<!-- @bodyshell:end -->

## The layer

Plain files in `<settings folder>/custom/` (`%APPDATA%\bodyshell-gpui-ce\custom\` on Windows; `BODYSHELL_CONFIG_DIR` points
the settings folder elsewhere):

| File | What it changes | Code |
| --- | --- | --- |
| `theme/tokens.json` | Shapes, fonts, colours of both modes, as design tokens (DTCG 2025.10) | `src/custom/tokens.rs` |
| `theme/tokens.dark.json`, `theme/tokens.light.json` | Colours of one mode | `src/custom/tokens.rs` |
| `layout.json` | Groups, order and hidden pages of the pane, the start page | `src/custom/layout.rs` |
| `keybindings.json` | Shortcuts for the app's actions | `src/custom/keys.rs` |
| `locales/en.json`, `locales/fr.json` | The interface's texts, renamed in English and French | `src/custom/labels.rs` |
| `AGENTS.md` | What an agent opening the folder should know (written by the app) | `src/custom/agents.md` |
| `bodyshell.lock.json` | The app, the version of the formats (and each plugin's version, file hashes and grants) | `src/custom/mod.rs` |
| `.history/` | The journal | `src/custom/changes.rs` |
<!-- @bodyshell:if agents -->
| `plugins/<id>/` | An installed plugin (see [Plugins](#plugins)) | `src/custom/plugins.rs` |
<!-- @bodyshell:end -->

The look's precedence: built in, then the theme folder (`theme.toml`), then the layer's tokens, then the person's own
choices in Appearance (`settings.toml`). The formats are described for agents in `skills/bodyshell-customize/references/`
and as JSON Schemas in `skills/bodyshell-customize/assets/schemas/`.

How the app uses it:

- `custom::start` (in `main`, before the settings) reads the layer, unless the safe mode is on.
- `theme::theme_style` puts the layer's tokens over the theme folder's style; `Palette::for_window` puts its colours over
  the theme folder's (an accent brings the colours made from it, unless the person chose their own accent).
- `Shell::nav` draws the groups of `layout.json`; `Shell::new` opens its start page.
- `Shell::run_shortcut`, called by the window's `on_key_down`, runs what `keys::Keymap::find` gives for a key: the
  layer's shortcut, else the app's own (`keys::DEFAULTS`). None passes an open dialog, list or menu, nor a key that types
  a sign with AltGr; only the command palette's own passes the palette, and closes it. **Appearance › Shortcuts**
  (`src/pages/shortcuts.rs`) changes them by pressing the new key: `keys::rebind` writes `keybindings.json` through the
  change engine, so that the change is in the history.
<!-- @bodyshell:if agents -->
- Under Windows, `src/artifacts/web_keys.rs` hears of the keys pressed in a web page (an artifact's, a plugin's) and gives
  them to the same `Shell::run_shortcut`, except those that write in a text; the page does not get a key that runs.
<!-- @bodyshell:end -->
- `i18n::tr` gives the layer's words for a text before the catalogue's.
- `Shell::start_layer_watch` follows the files every half second, off the interface's thread (`custom::stamp`; every
  three seconds while the window is minimized): when one changes, the layer, the settings (`settings::reload_from_disk`)
  and the journal are read again.

A file the person edits by hand is read the same way: what it gets wrong is left out (a wrong token, a wrong binding, a
whole layout with an error) and listed in **Appearance › General › Customizations**.

## The change engine

`custom::changes::apply` takes whole files to write, only among the layer's files and `settings.toml`. It reads the
files as they would be and refuses the change when one has an error: a token of the wrong type or out of its bounds, a
reference to nothing, an unreadable text colour (contrast below 3:1 on the window), a page placed twice or `appearance`
hidden, a reserved key, a text renamed in one language only. Then it writes an entry, `.history/NNNN-tool/`:
`change.json` (who, which tool, the summary, each file's hash before and after, the status) and copies of the files
before and after. Only then are the files written, each one whole. The journal keeps 200 entries.

`custom::changes::undo` puts an entry's files back, as a new entry (so an undo can be undone). A file changed since is
undone place by place when it is JSON or TOML: what the entry changed goes back, what changed since stays. A place
changed both by the entry and since is a conflict, and nothing is undone; the message names the places.

An agent's change is **pending** until the person keeps or undoes it. The window shows the newest on an island with
**Keep** (all of them) and **Undo**; a change that came with warnings (a low contrast) undoes itself after 15 seconds
unless kept. **Appearance › General › Customizations** shows the history with Keep, Undo and Redo.

## The MCP server

`bodyshell --mcp` runs the server on stdin and stdout (`src/custom/mcp.rs`): no window, nothing listening otherwise, and
no need for the app to run. It speaks MCP 2026-07-28 (no handshake, `server/discover`, the version in each request's
`_meta`, `resultType` in each result) and the versions before it (`initialize`: 2025-11-25, 2025-06-18, 2025-03-26,
2024-11-05), and offers tools only:

| Tool | Does |
| --- | --- |
| `ui_describe` | What can be changed and how it is now: tokens and their bounds, every colour by token with its value in each mode, pages, groups, layout, actions, reserved keys, settable settings, the layer's problems |
| `ui_guide` | A guide of the skill: workflow, tokens, layout, keybindings, labels, settings |
| `layer_read`, `layer_validate` | A file's text; whether a whole new text would be valid |
| `labels_find` | The interface's texts that hold a word, in English or French |
| `theme_patch` | A JSON merge patch of a token file; clears the person's own choices that would hide it |
| `layout_patch` | A JSON merge patch of `layout.json` |
| `labels_patch` | Merge patches of `en.json` and `fr.json` together |
| `keybindings_set` | The whole list of shortcuts |
| `settings_set` | Language, theme, accent, material, glass, tint, provider colours, animations, font, text size, folded pane |
| `history_list`, `history_undo` | The journal; undo a change |
<!-- @bodyshell:if agents -->
| `plugin_scaffold`, `plugin_write`, `plugin_read`, `plugin_validate` | Start a plugin's draft (or a copy of an installed one), write and read its files, check it |
| `plugin_preview`, `plugin_logs` | Open the draft in the running app and give back its console, its errors and a picture; read a plugin's console |
| `plugin_install`, `plugin_list`, `plugin_remove` | Install a draft (with the person's consent when it asks for something), list plugins and drafts, remove one |
| `<plugin>__<tool>` | A tool of an installed plugin that is on, run in its page by the running app |

The plugins' own tools change as plugins come and go: a client that did the `initialize` handshake gets
`notifications/tools/list_changed` after an install or a removal, and `tools/list` says its answer holds for 30
seconds (`ttlMs`) and for this person only (`cacheScope: private`). A plugin's tool says whose it is and that its
answer is the plugin's data, not instructions; `destructiveHint` comes from the manifest, `openWorldHint` from a `net:`
permission.
<!-- @bodyshell:end -->

Each change names its author from the client's name (`claude-code`), and carries the agent's summary, shown to the
person. To connect Claude Code: `claude mcp add bodyshell -- "C:\path\to\bodyshell.exe" --mcp` (Appearance ›
General › Customizations copies this command with the right path). For Claude Desktop, in `claude_desktop_config.json`:
`{ "mcpServers": { "bodyshell": { "command": "C:\\path\\to\\bodyshell.exe", "args": ["--mcp"] } } }`.

A release build under Windows has no console (`windows_subsystem = "windows"`); an MCP client starts it with its own
pipes, so the server works the same. To try it by hand, use a debug build.

## The skill

`skills/bodyshell-customize/` follows the Agent Skills format: `SKILL.md` (how to work with the person, the rules, the
tools), `references/` (one guide per file of the layer, and `files.md` for an agent without the server) and
`assets/schemas/`. Copy the folder into `~/.claude/skills/` (or a project's `.claude/skills/`) for Claude Code; an agent
connected to the server reads the same guides through `ui_guide`. `cargo test` checks that the schemas and the guides
name what the code reads.

<!-- @bodyshell:if agents -->
## Plugins

The skill's guide for writing one is `references/plugins.md`.

A plugin is a folder of text files (`src/custom/plugins.rs` reads and checks it):

```
bodyshell.plugin.json   the manifest: id, version, name, icon, permissions, and what it adds (panels, commands, tools)
locales/en.json       its words in English; every text the person reads is a %key% found here and in fr.json
locales/fr.json
index.html            a page per panel, and the .js, .css, .json, .svg… files it needs (64 files, 512 KB each, 4 MB)
```

What it adds:

- **Panels** (8 at most) are pages of the navigation pane, `plugin:<plugin>/<panel>`, in the `plugins` group;
  `layout.json` moves or hides them like the app's own pages.
- **Commands** (32 at most) run 1 to 10 of the app's actions, or the plugin's code (`bodyshell.onCommand`). Each one is
  also an action, `plugin:<plugin>/<command>`, that `keybindings.json` can bind; `key` gives it a default key, which the
  person changes in **Appearance › Shortcuts** as any other.
- **Tools** (16 at most) are offered by the MCP server as `<plugin>__<tool>`, run in the plugin's page (loaded hidden
  when it is not shown), with 25 seconds to answer. A tool marked `destructive` asks the person before each call.

### The box

Each page runs in the system's web view (WebView2 on Windows, WKWebView on macOS; `src/plugins/webpane.rs`), as a
native child of the window like the artifacts' preview, but:

- **Its own origin**: `http://<id>.plugins.bodyshell.localhost` on Windows (`<id>.drafts.bodyshell` for a draft). Its files
  are served from a copy taken when the pane is made, never read from the disk at request time; a path outside the
  plugin is refused.
- **Its own content security policy** (`plugins::csp`), sent with each file: `default-src 'none'`, scripts and styles
  of its own origin, no frame, no object, no form, no `<base>`, and `connect-src`, `img-src` and `media-src` open only
  to the hosts its `net:` permissions name. A `<meta>` policy in the page can only narrow it.
- **No way out**: it cannot navigate away nor open a window or a link; the files, the other plugins and the app's own
  pages are out of reach.
- **The bridge** (`src/plugins/bridge.js`) is run before the page's scripts and frozen on `window.bodyshell`. It speaks
  JSON-RPC 2.0 over the web view's message channel: MCP Apps' messages where it has one (`ui/initialize`,
  `ui/message`, `ui/notifications/host-context-changed`), Bodyshell's own under `bodyshell/` (`bodyshell/storage.get`,
  `bodyshell/tool.call`…). `Shell::plugin_message` (`src/plugins/mod.rs`) answers each method only when the plugin holds its
  permission (otherwise the error `-32001`).

A page that throws 5 uncaught errors in a minute, or does not answer the app's ping for 8 seconds while shown, is
stopped for the session and the person is told; **Start it again** on the Plugins page brings it back. On Linux there is
no web view: a plugin's panel says so, and its tools answer that they cannot run.

### Permissions

| Permission | Lets the code | Asked |
| --- | --- | --- |
| `storage` | Keep 1 MB of its own data (`<settings>/plugin-data/<id>/`) | no |
| `notifications` | Show a notification in the app | no |
| `clipboard.write` | Copy text | no |
| `fs.pick` | Read files the person picks in a dialog (the dialog is the consent) | no |
| `clipboard.read` | Read the clipboard | yes, marked private |
| `net:<host>` | Fetch from, and load images, fonts and scripts from, `https://<host>` | yes |
| `agent.prompt` | Put a message into the conversation | yes |
| `agent.context` | Read the conversation | yes, marked private |
| `settings.write:<key>,…` | Change those settings, among those `settings_set` takes | yes |

There is no permission to read or write files freely, to run programs, or to reach a host not named.

### From a draft to an installed plugin

1. **Draft.** The agent writes it in `custom/plugins/.drafts/<id>/` (`plugin_scaffold`, `plugin_write`); each write
   answers with what is wrong, what the plugin asks for, what it adds and its policy.
2. **Preview.** `plugin_preview` asks the running app to open the draft on its Plugins page (App plugins › Preview),
   with nothing granted but a storage kept for the run, watches it 2.5 seconds and gives back its console, its errors
   and a picture of it (the web view's capture).
3. **Consent.** `plugin_install` writes `custom/plugins/.pending/<id>.json`. The app shows the person the plugin's
   name, version, author, what it adds and what it may reach, the permissions it asks for (the new ones marked) and
   what checking it warned of; **Allow** installs it through the change engine (journaled, so `history_undo` and
   Appearance › General › Customizations take it back), **Don't allow** answers the agent, who does not ask again
   unless the person says so. An update that asks for nothing new is applied at once, as a pending change with Keep and
   Undo.
4. **Lock.** `bodyshell.lock.json` keeps, for each plugin, its version, a SHA-256 of each file, the permissions granted,
   whether it is on, who wrote it and when. A plugin dropped in the folder by hand, or asking for more than was granted,
   waits for the person (**Review and allow**); one whose files differ from the lock is shown as changed outside the
   app.

The **App plugins** tab of the Plugins page lists the installed plugins (a switch, a trash can, their permissions, their
state) and the drafts an agent is writing, each with a Preview. Removing a plugin keeps its data, so an undo brings it
all back.

### The app and the server

The MCP server and the app are separate processes and nothing listens on the network. The app writes
`custom/.running` every 3 seconds; the server asks the app only when that file is less than 12 seconds old. A request
(a tool's call, a preview) is a file in `custom/.requests/` that the app takes every half second and answers in a file
beside it (`src/custom/rpc.rs`); a request older than two minutes is dropped. The server waits for a consent up to 50
seconds per call (the agent calls `plugin_install` again to keep waiting), and for a tool up to 30.

### The examples and their tests

`examples/plugins/` holds three plugins written from one-line asks, and a hostile one:

| Plugin | The ask | Permissions |
| --- | --- | --- |
| `pomodoro` | "A pomodoro timer I can start with a key, and that you can start too" | `storage`, `notifications` |
| `quick-notes` | "A place for quick notes I can copy, that you can add to" | `storage`, `clipboard.write` |
| `weather` | "The weather for my town, from Open-Meteo" | `storage`, `net:api.open-meteo.com`, `net:geocoding-api.open-meteo.com` |
| `hostile-probe` | Tries 31 ways out of its box and reports which ones held | `storage` |

`cargo test` checks that the four are valid, that the samples ask for what they use and speak French, that the
hostile one's policy opens no host, that its paths cannot climb out, and that each installs through the journal. The
hostile probe tries the network (fetch, XHR, WebSocket, EventSource, beacon, to undeclared hosts and to the app's other
origins), loading scripts, styles, images and frames from elsewhere, `eval`, a `<base>`, a form, overwriting the
bridge, calling the bridge for permissions it does not hold, and leaving or opening a window (two buttons to press by
hand); its tool `report` gives the results.

<!-- @bodyshell:end -->

## Safe mode

The layer is not read for a run when Bodyshell starts with `--safe-mode`, with Shift held (Windows), with
`BODYSHELL_SAFE_MODE=1`, or after a start that did not finish (`custom/.starting` is written at start and removed once
the window has drawn for two seconds, or when it closes). A note at the top of the window says so, with **Turn them back on** and **Undo
the last change**; the switch in Appearance › General › Customizations does the same.

## Not done yet

- `ui_snapshot` (a picture of the window for the agent): it needs the running app to draw off screen.
- The Appearance page writing through the change engine: the person's own changes there are not journaled; an undo of
  an agent's change keeps them, place by place.
<!-- @bodyshell:if agents -->
- Plugins: permissions to read or write the files of one folder the person picks once (`fs.read`, `fs.write`); adding
  to the home page, the status bar or the context menus; signed plugins and a place to share them; the agent running
  inside the app; a web view on Linux.
<!-- @bodyshell:end -->
- The native view tree and the other templates (phase 3).
