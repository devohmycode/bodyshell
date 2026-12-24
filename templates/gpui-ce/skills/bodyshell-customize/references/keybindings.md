# Keyboard shortcuts: `keybindings.json`

Set them with `keybindings_set`, which replaces the whole list (read it first with `layer_read` to keep the others).

```json
{ "bindings": [
  { "key": "ctrl+1", "action": "page.home" },
  { "key": "ctrl+alt+t", "action": ["theme.toggle", "page.appearance"] }
] }
```

- **A key** is its modifiers (`ctrl`, `alt`, `shift`, `cmd`) and one key, joined by `+`: `a` to `z`, `0` to `9`, `f1` to
  `f24`, `left`, `right`, `up`, `down`, `home`, `end`, `pageup`, `pagedown`, `space`, `backspace`, `delete`, `insert`, or
  a comma, period, slash, semicolon, quote, bracket, minus, equals sign, backquote or backslash. It needs `ctrl`, `alt` or `cmd`, unless it is a function key, so that typing is never
  taken. `cmd` is the Windows key on Windows and Command on macOS.
- **A digit** is its key in the row above the letters, whatever the keyboard types with it: `ctrl+1` is Ctrl and the `&`
  key of a French keyboard. Where Ctrl, Alt and a key type a sign (AltGr: `~`, `#`, `@` …), that key goes on typing it.
- **Reserved** keys stay the app's and the text fields': `escape`, `enter`, `tab`, `shift+tab`, `ctrl+s`, `ctrl+a`,
  `ctrl+c`, `ctrl+v`, `ctrl+x`, `ctrl+z`, `ctrl+y`, `ctrl+shift+z`, `alt+f4`, `f11` (and the same with `cmd` for `ctrl`).
- **An action** is one of these, or a list of up to 10 run in order:

| Action | Does |
| --- | --- |
| `page.<id>` | Shows a page: `page.home`, `page.about` … (ids as in `layout.json`; a hidden page shows anyway) |
| `pane.toggle` | Folds or opens the navigation pane |
| `theme.toggle` | Switches between the light and the dark theme |
| `history.undo` | Undoes the last change of the user layer not undone yet |
| `layer.reload` | Reads the user layer's files again |

A binding with an error is refused (or, in a file edited by hand, left out while the others work). A key bound twice
keeps its first binding.
