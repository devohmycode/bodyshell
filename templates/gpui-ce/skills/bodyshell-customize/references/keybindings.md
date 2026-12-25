# Keyboard shortcuts: `keybindings.json`

Set them with `keybindings_set`, which replaces the whole list (read it first with `layer_read` to keep the others: the
person changes shortcuts too, in Appearance > Shortcuts, which writes this file).

```json
{ "bindings": [
  { "key": "ctrl+1", "action": "page.home" },
  { "key": "ctrl+alt+t", "action": ["theme.toggle", "page.appearance"] }
] }
```

- **A key** is its modifiers (`ctrl`, `alt`, `shift`, `cmd`) and one key, joined by `+`: a letter, a digit, `f1` to
  `f24`, `left`, `right`, `up`, `down`, `home`, `end`, `pageup`, `pagedown`, `space`, `backspace`, `delete`, `insert`, or
  the sign the key types on the person's keyboard (`;`, `,`, `ù`, `$` …; the `+` sign is `plus`). It needs `ctrl`, `alt`
  or `cmd`, unless it is a function key, so that typing is never taken. `cmd` is the Windows key on Windows and Command on
  macOS.
- **A digit** is its key in the row above the letters, whatever the keyboard types with it: `ctrl+1` is Ctrl and the `&`
  key of a French keyboard. Where Ctrl, Alt and a key type a sign (AltGr: `~`, `#`, `@` …), that key goes on typing it.
- **Reserved** keys stay the app's and the text fields': `escape`, `enter`, `tab`, `shift+tab`, `ctrl+s`, `ctrl+a`,
  `ctrl+c`, `ctrl+v`, `ctrl+x`, `ctrl+z`, `ctrl+y`, `ctrl+shift+z`, `alt+f4` (and the same with `cmd` for `ctrl`).
- **Keys taken first** (`keysTakenFirst` in `ui_describe`) can be bound, but a text field, a list or the window keeps them
  while it has the keyboard: `ctrl+left` moves by a word in a text. Choose another key.
- **The app's own shortcuts** (`defaultBindings`) work without being listed: `ctrl+k` opens the command palette, `ctrl+b`
  folds the pane, `ctrl+1` to `ctrl+9` show its entries. A binding of this file wins over them: give the key another
  action, or `none` to free it.
<!-- @bodyshell:if agents -->
- **A plugin's command** may ask for a key. A binding of this file wins over it too.
<!-- @bodyshell:end -->
- **An action** is one of these, or a list of up to 10 run in order:

| Action | Does |
| --- | --- |
| `page.<id>` | Shows a page: `page.home`, `page.about` … (ids as in `layout.json`; a hidden page shows anyway) |
<!-- @bodyshell:if agents -->
| `page.plugin:<plugin>/<panel>` | Shows a panel of a plugin that is on |
| `plugin:<plugin>/<command>` | Runs a command of a plugin that is on |
<!-- @bodyshell:end -->
| `palette.toggle` | Opens or closes the command palette, which finds a page or an action |
| `pane.toggle` | Folds or opens the navigation pane |
| `pane.entry-<n>` | Shows the page of an entry of the pane, from 1 to 9, as the pane shows them (its foot comes last) |
| `theme.toggle` | Switches between the light and the dark theme |
| `history.undo` | Undoes the last change of the user layer not undone yet |
| `layer.reload` | Reads the user layer's files again |
| `none` | Nothing, alone: frees the key |

A binding with an error is refused (or, in a file edited by hand, left out while the others work). A key bound twice
keeps its first binding.
<!-- @bodyshell:if agents -->
A binding to a plugin that is off or gone waits for it, with a warning.
<!-- @bodyshell:end -->
