# Changelog

What changes in the gpui-ce template. A release is tagged `gpui-ce-v<version>`; until the first one, projects are made
from the default branch.

## Unreleased

### Changed

- Each of the 24 base components has a file of its own in `src/controls/` (`button.rs`, `dialog.rs`, `select.rs` …).
  `src/controls.rs` declares them, re-exports what they offer, so `controls::button` and the other calls do not
  change, and keeps the interface state they share (`Ui`).
- What several components share has a file of its own: `common.rs` (the focus ring, the knob's shadow, `MenuRun`),
  `keys.rs` (the keys that move a cursor among items), `tone.rs`, `popup.rs` (the drop-down list's and menu's popup)
  and `context_menu.rs` (the menu a right click opens, and a text field's edit menu).
- The manifest lists, for each component, its own file first, then the shared files it uses, and the components it
  needs (`requires`: the dialog needs the button, the collapsible the card …).
