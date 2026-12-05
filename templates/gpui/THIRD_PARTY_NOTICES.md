# Third-party notices

This template is MIT-licensed (see `LICENSE`). It reuses code from rustyfiles and builds on the components below.
Each one stays under its own licence. When you distribute a build of your app, ship these notices with it.

## Source code reused from rustyfiles

| Component | Licence | Project |
|---|---|---|
| rustyfiles (palette, appearance settings, settings controls) | MIT, Copyright (c) 2026 Özer Güzel (gelenmedya) | https://github.com/gelenmedya/rustyfiles |

Taken from rustyfiles, renamed and trimmed: the palette of `src/theme.rs` (`rf-app/src/theme.rs`), the theme folders
of `src/themes.rs` (`rf-app/src/themes.rs`), the accent shades of `src/accent.rs` (`rf-win/src/accent.rs`), the
appearance settings of `src/settings.rs` (`rf-app/src/settings.rs`), the switch, buttons, cards, expander and slider
of `src/controls.rs` (`rf-app/src/settings_view.rs`), the build script and the resource file, and `docs/themes.md`.
rustyfiles' MIT notice is kept in `LICENSE`.

## Libraries (crates.io)

| Component | Licence | Project |
|---|---|---|
| gpui-kit, gpui-component, gpui-base, gpui-kit-assets | Apache-2.0 | https://github.com/longbridge/gpui-kit |
| GPUI (published as `gpui-pre`) | Apache-2.0 | https://github.com/zed-industries/zed |
| windows, windows-registry | MIT or Apache-2.0 | https://github.com/microsoft/windows-rs |
| raw-window-handle | MIT, Apache-2.0 or Zlib | https://github.com/rust-windowing/raw-window-handle |
| serde, toml, dirs, log, env_logger | MIT or Apache-2.0 | https://crates.io |
| embed-resource (build only) | MIT | https://github.com/nabijaczleweli/rust-embed-resource |

The full list of crates in a build, with their licences, comes from `cargo tree` or from a tool such as
`cargo about`.

## Icons

| Component | Licence | Project |
|---|---|---|
| Lucide (the `IconName` set drawn by `Icon`, bundled in gpui-kit-assets) | ISC; some icons derive from Feather, MIT, Copyright (c) 2013-present Cole Bemis | https://lucide.dev |

```
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

## Example theme

| Component | Licence | Project |
|---|---|---|
| Nord palette (`docs/themes/Nord/theme.toml`, adapted to this palette) | MIT, Copyright (c) 2016-present Sven Greb | https://github.com/nordtheme/nord |

The Nord example is an adaptation to this app's surfaces, not an official port.

## Fonts

No font is bundled. On Windows 11 the app uses Segoe UI Variable, which ships with the system and is not
redistributed here.

## Not included

rustyfiles' HyperGlass material and its patched GPUI Windows backend are not part of this template: it builds on the
GPUI published on crates.io.
