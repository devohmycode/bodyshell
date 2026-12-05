# Third-party notices

This template is MIT-licensed (see `LICENSE`). It reuses code from Zeron and builds on the components below.
Each one stays under its own licence. When you distribute a build of your app, ship these notices with it.

## Source code reused from Zeron

| Component | Licence | Project |
|---|---|---|
| Zeron's zgx app (`apps/zgx`): design system, window frame, appearance settings, host actions | MIT, Copyright (c) 2026 Wing | https://github.com/zeronsh/zeron |

Taken from Zeron, some of it trimmed or renamed:

- `ui/ds/` is Zeron's design system (`apps/zgx/ui/ds`), its general-purpose modules copied as they are, with a
  shorter `init.luau`. The modules made for Zeron's own screens (composer, transcript, sessions' sidebar, onboarding,
  code editor, git) are left out.
- `ui/ds/themes/zeron-dark.json` and `zeron-light.json` are Zeron's themes.
- `ui/app.luau` follows Zeron's workbench (`apps/zgx/ui/gallery.luau`) and main window (`apps/zgx/ui/screens/shell`).
- `ui/pages/` adapts the workbench's demo pages (`apps/zgx/ui/demos`, `gallery.luau`), their sample texts rewritten;
  `ui/pages/appearance.luau` adapts `apps/zgx/ui/screens/settings/appearance.luau`.
- `ui/shell/prefs.luau` adapts `apps/zgx/ui/screens/onboarding/actions.luau` and `screens/language.luau`.
- `ui/locales/en.json` keeps the messages the design system reads from `apps/zgx/ui/locales/en.json`.
- `src/main.rs`, `src/fonts.rs`, `src/transparency.rs` and `src/editor_menu.rs` come from `apps/zgx/src`
  (`main.rs`, `fonts.rs`, `transparency.rs`, `editor_menu.rs`), as do `build.rs`, `Cargo.toml`'s zgx settings and
  `.cargo/config.toml`.

Zeron's MIT notice is kept in `LICENSE`. The name Zeron and its logo (the `zeron-logo` glyph and the marks in
`ui/ds/mark.luau`, `agent_mark.luau` and `registry_mark.luau`, which travel with the design system) remain their
owner's; they identify Zeron and are not part of this template's own identity. Do not use them as your app's.

## Engine

| Component | Licence | Project |
|---|---|---|
| zgx, zgx-desktop, zgx-script (pinned by commit in `Cargo.toml`) | MIT, Copyright (c) 2026 zgx contributors; the `zgx` crate declares `MIT AND Unicode-3.0` | https://github.com/zeronsh/zgx, https://zgx.zeron.sh |
| Luau (the scripting language, built by zgx) | MIT, Roblox Corporation and Lua.org, PUC-Rio | https://github.com/luau-lang/luau |

These terms were read in zgx's checkout at the pinned commit (its `LICENSE` file and the `license` fields of its
`Cargo.toml` files); the crates it vendors are under MIT or Apache-2.0. Cargo fetches zgx into
`~/.cargo/git/checkouts/`, with its licence files: read them again when you move the pinned commit.

## Libraries (crates.io)

| Component | Licence | Project |
|---|---|---|
| open | MIT | https://github.com/Byron/open-rs |
| fontdb | MIT | https://github.com/RazrFalcon/fontdb |
| ttf-parser | MIT or Apache-2.0 | https://github.com/harfbuzz/ttf-parser |
| windows-sys (Windows) | MIT or Apache-2.0 | https://github.com/microsoft/windows-rs |
| objc2, objc2-foundation (macOS) | MIT | https://github.com/madsmtm/objc2 |
| libdbus-sys (Linux, with libdbus built in by its `vendored` feature) | See the crate and libdbus for their terms | https://github.com/diwic/dbus-rs |
| embed-resource (build only) | MIT | https://github.com/nabijaczleweli/rust-embed-resource |

zgx brings many more crates (wgpu, winit, accesskit, mimalloc and others). The full list of crates in a build, with
their licences, comes from `cargo tree` or from a tool such as `cargo about`.

## Fonts

Each font's licence is kept beside it in `fonts/`.

| Font | Licence | Project | Licence file |
|---|---|---|---|
| Geist and Geist Mono | SIL Open Font License 1.1 | https://github.com/vercel/geist-font | `fonts/Geist-OFL.txt` |

The fonts are built into the executable. The OFL asks that the licence travel with the fonts: ship
`fonts/Geist-OFL.txt` (or these notices with its text) with your builds.

## Icons

The interface glyphs carried as code in `ui/ds/icon_svgs.luau` are from the Solar Icons set (Linear weight) by
480 Design, https://github.com/480-Design/Solar-Icon-Set, licensed under the Creative Commons Attribution 4.0
International License (https://creativecommons.org/licenses/by/4.0/). Some are adapted (resized, mirrored or
recoloured), and a few are drawn by Zeron in the same style.

"Solar Icons by 480 Design."

CC BY 4.0 requires this attribution wherever the icons are distributed: the About page shows it
(`ui/pages/about.luau`); keep it there or in your own credits.

## Agent and service marks

The agent, registry and service marks that `ui/ds/agent_mark.luau` and `ui/ds/registry_mark.luau` can draw are
trademarks of their respective owners. They are used only to identify the corresponding products, and their use
does not imply affiliation with or endorsement by those owners. The template's own pages do not show them.
