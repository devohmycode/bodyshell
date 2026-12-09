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
- The base the components stand on works alone: `src/theme.rs`, `src/accent.rs`, `src/fonts.rs` (with
  `assets/fonts/`), `src/i18n.rs` (with `locales/fr.toml`) and the shared `Ui` state of `src/controls.rs` no longer
  read the settings, the theme folders or the user layer.
  - The look reads the appearance through `theme::set_source`, which `settings::init` calls; without it,
    `theme::Appearance::default()`: the system's light or dark, frosted glass, the theme's tint, animations, a solid
    window. `ThemePref` and `BackdropPref` moved to `theme.rs` (`settings` re-exports them).
  - `theme::window_material` takes the app (`cx`), and `theme::window_shows_through` an `Appearance`
    (`Settings::appearance()` gives one).
  - The user layer's words reach `i18n::tr` through `i18n::set_own_words`.
  - The toasts and the open context menu keep their state in a global of their own, beside `Ui`; `Ui::context` is
    now a `bool`.
