# Third-party notices

This template is MIT-licensed (see `LICENSE`). It reuses code from rustyfiles, takes its hue palette from Zeron, and
builds on the components below.
<!-- @bodyshell:if agents -->
Its AI agents' pages follow Zeron's agent components and draw the providers' marks from Lobe Icons.
<!-- @bodyshell:end -->
Each one stays under its own licence. When you distribute a build of your app, ship these notices with it.

## Source code reused

| Component | Licence | Project |
|---|---|---|
| rustyfiles (appearance settings, theme folders, settings controls) | MIT, Copyright (c) 2026 Özer Güzel (gelenmedya) | https://github.com/gelenmedya/rustyfiles |
| Zeron's zgx app (`apps/zgx/ui/ds`: agent components, hue palette, themes) | MIT, Copyright (c) 2026 Wing | https://github.com/zeronsh/zeron |

Taken from rustyfiles, renamed and trimmed: the shape of the palette and `Palette::for_window` in `src/theme.rs`
(`rf-app/src/theme.rs`), the theme folders of `src/themes.rs` (`rf-app/src/themes.rs`), the way an accent colour is
written in `src/accent.rs` (`rf-win/src/accent.rs`), the appearance settings of `src/settings.rs`
(`rf-app/src/settings.rs`), the controls' functions, the expander and the slider's handling in `src/controls/`
(`rf-app/src/settings_view.rs`), the build script and the resource file, and `docs/themes.md`.

The built-in look, Graphite (its colours, shapes, sheen and the page resting on the glass), Verre teinté and Vice City
are the template's own. Taken from Zeron: the hue palette and the states of the agent components (`ui/ds/palette.luau`,
`ui/ds/status.luau`), and the shapes of the agent components (the composer and its mentions, the model picker, the activity
rail, the kbd, stat and segmented controls), redrawn in Rust. No Luau code is included.

Both MIT notices are kept in `LICENSE`. The name Zeron and its logo remain their owner's and are not part of this
template.

## Libraries (crates.io)

| Component | Licence | Project |
|---|---|---|
| gpui-ce and its crates (`gpui_ce_*`) | Apache-2.0 | https://github.com/gpui-ce/gpui-ce |
| gpui_ce_kit, gpui_ce_components, gpui_ce_components_base, gpui_ce_components_assets | Apache-2.0 | https://github.com/gpui-ce/gpui-component |
| windows, windows-registry | MIT or Apache-2.0 | https://github.com/microsoft/windows-rs |
| raw-window-handle | MIT, Apache-2.0 or Zlib | https://github.com/rust-windowing/raw-window-handle |
| serde, toml, dirs, log, env_logger | MIT or Apache-2.0 | https://crates.io |
| image (wallpaper decoding for Mica/Mica Alt; PNG previews with agents) | MIT or Apache-2.0 | https://github.com/image-rs/image |
| embed-resource (build only) | MIT | https://github.com/nabijaczleweli/rust-embed-resource |

<!-- @bodyshell:if agents -->
The AI agents' pages (the HTML artifacts and the chat's code blocks) add:

| Component | Licence | Project |
|---|---|---|
| gpui_ce_components_webview (Windows and macOS: the HTML artifacts' preview) | Apache-2.0 | https://github.com/gpui-ce/gpui-component |
| lb-wry, Longbridge's build of wry (Windows and macOS: the system's web view) | Apache-2.0 or MIT | https://github.com/tauri-apps/wry |
| webview2-com (Windows: the preview's picture through WebView2's `CapturePreview`) | MIT | https://github.com/wravery/webview2-rs |
| tree-sitter and its HTML, CSS, JavaScript, Markdown and Rust grammars (the code editor's colours, through gpui_ce_kit's features) | MIT | https://github.com/tree-sitter |

<!-- @bodyshell:end -->

`vendor/gpui_ce_windows` is gpui_ce_windows 0.3.0 (Apache-2.0, its licence in `vendor/gpui_ce_windows/LICENSE-APACHE`)
with four changes. In `src/directx_renderer.rs`, a backdrop blur is only worked out where it shows, with the pixels
around it that it reads (`src/blur_region.rs`, new, declared in `src/gpui_windows.rs`), instead of on the whole window
for each glass; and `CreateTargetForHwnd(hwnd, false)` instead of `true` puts GPUI's DirectComposition tree below the
window's child windows, so that a web view set in the window is not drawn under it. Windows' software adapter draws
when the graphics card refuses the first window (`src/platform.rs`, `src/window.rs`) or is lost while a window is open
(`src/events.rs`, `src/directx_renderer.rs`), or from the start with the environment variable
`GPUI_SOFTWARE_RENDERER=1` (`src/directx_devices.rs`). And a key that another message loop than GPUI's reads, such as
WebView2's while it makes a view, is no longer lost (`src/events.rs`, `src/platform.rs`, `src/window.rs`).

gpui-ce is a community fork of GPUI, Zed's UI framework (Apache-2.0, https://github.com/zed-industries/zed), and
gpui_ce_kit a port of GPUI Kit (Apache-2.0, https://github.com/longbridge/gpui-kit). The full list of crates in a
build, with their licences, comes from `cargo tree` or from a tool such as `cargo about`.

## Windows installer

The installer that `installer/build.ps1` makes, and the uninstaller that it leaves, hold programs of NSIS, the Nullsoft
Scriptable Install System (Copyright (C) 1999-2026 Contributors, https://nsis.sourceforge.io): zlib/libpng licence, and
Common Public License 1.0 for its LZMA module, with an exception that leaves your app out of it.

## Fonts

| Font | Licence | Project | Licence file |
|---|---|---|---|
| Instrument Sans (Regular, Medium, SemiBold, Bold): the interface | SIL Open Font License 1.1, Copyright 2022 The Instrument Sans Project Authors | https://github.com/Instrument/instrument-sans | `assets/fonts/InstrumentSans-OFL.txt` |
| JetBrains Mono (Regular, Medium, Bold): code | SIL Open Font License 1.1, Copyright 2020 The JetBrains Mono Project Authors | https://github.com/JetBrains/JetBrainsMono | `assets/fonts/JetBrainsMono-OFL.txt` |
| Geist (Regular, Medium, SemiBold, Bold) | SIL Open Font License 1.1, Copyright 2024 The Geist Project Authors | https://github.com/vercel/geist-font | `assets/fonts/Geist-OFL.txt` |
| Barlow (Regular, Medium, SemiBold, Bold): Vice City theme | SIL Open Font License 1.1, Copyright 2017 The Barlow Project Authors | https://github.com/jpt/barlow | `assets/fonts/Barlow-OFL.txt` |
| Barlow Condensed (SemiBold, Bold): Vice City display titles | SIL Open Font License 1.1, Copyright 2017 The Barlow Project Authors | https://github.com/jpt/barlow | `assets/fonts/BarlowCondensed-OFL.txt` |

The fonts are built into the executable (the static instances served by Google Fonts). The OFL asks that the licence
travel with the fonts: ship the `assets/fonts/*-OFL.txt` files (or these notices with their text) with your
builds.

## Icons

| Component | Licence | Project |
|---|---|---|
| Lucide (the `IconName` set drawn by `Icon`, bundled in gpui_ce_components_assets) | ISC; some icons derive from Feather, MIT, Copyright (c) 2013-present Cole Bemis | https://lucide.dev |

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
OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

<!-- @bodyshell:if agents -->
## Provider marks (Lobe Icons)

| Component | Licence | Project |
|---|---|---|
| The sixteen provider marks in `assets/providers/*.svg` (OpenAI, Codex, Anthropic, Claude, Claude Code, Gemini, Antigravity, Grok, xAI, Cursor, Mistral, DeepSeek, Meta, GitHub Copilot, Ollama, OpenRouter) | MIT, Copyright (c) 2023 LobeHub | https://github.com/lobehub/lobe-icons |

The paths come from the package `@lobehub/icons-static-svg` 1.107.0, as the Vue and React templates use them: one
colour, in their 24 by 24 box. The colour given to each provider is this template's choice (`src/ai/provider.rs`).

The licence covers the drawings, not the marks: each name and logo stays its owner's trademark and is used here only
to name its service. Using them in a product follows each owner's rules.

## Design inspiration (no code)

The AI agents' pages (`src/ai/`, `src/pages/` from `agents.rs` to `providers.rs`) follow Zeron's agent components
(MIT, above: the composer and its mentions, the model picker, the activity tree, the status hues) and the agent panel
of Zed's documentation (the files changed to accept or reject, feedback under a reply, the tool permissions). Zed's
code is GPL-3.0 and was not read or copied: only what its public documentation describes was taken as an idea.

<!-- @bodyshell:end -->

## Themes of the library

| Component | Licence | Project |
|---|---|---|
| Nord palette (`assets/themes/nord.toml`, adapted to this palette) | MIT, Copyright (c) 2016-present Sven Greb | https://github.com/nordtheme/nord |
| Catppuccin palette, Mocha and Latte (`assets/themes/catppuccin.toml`, adapted to this palette) | MIT, Copyright (c) 2021 Catppuccin | https://github.com/catppuccin/catppuccin |
| Rosé Pine palette, main and Dawn (`assets/themes/rose-pine.toml`, adapted to this palette) | MIT, Copyright (c) 2023 Rosé Pine | https://github.com/rose-pine/rose-pine-theme |
| Dracula palette, Dracula and Alucard (`assets/themes/dracula.toml`, adapted to this palette) | MIT, Copyright (c) 2023 Dracula Theme | https://github.com/dracula/dracula-theme |
| Gruvbox palette, dark and light (`assets/themes/gruvbox.toml`, adapted to this palette) | MIT/X11, Pavel Pertsev (morhetz) | https://github.com/morhetz/gruvbox |
| Solarized palette, dark and light (`assets/themes/solarized.toml`, adapted to this palette) | MIT, Copyright (c) 2011 Ethan Schoonover | https://github.com/altercation/solarized |
| Tokyo Night palette, Night and Day (`assets/themes/tokyo-night.toml`, adapted to this palette) | MIT, Copyright (c) 2018-present Enkia | https://github.com/enkia/tokyo-night-vscode-theme |
| Everforest palette, dark and light (`assets/themes/everforest.toml`, adapted to this palette) | MIT, Copyright (c) 2019 sainnhe | https://github.com/sainnhe/everforest |
| Kanagawa palette, Wave and Lotus (`assets/themes/kanagawa.toml`, adapted to this palette) | MIT, Copyright (c) 2021 Tommaso Laurenzi | https://github.com/rebelot/kanagawa.nvim |
| One palette, One Dark and One Light (`assets/themes/one.toml`, adapted to this palette) | MIT, Copyright (c) 2016 GitHub Inc. | https://github.com/atom/one-dark-syntax |
| Ayu palette, Dark and Light (`assets/themes/ayu.toml`, adapted to this palette) | MIT, Copyright (c) Konstantin Pschera | https://github.com/ayu-theme/ayu-colors |
| GitHub palette, Dark and Light (`assets/themes/github.toml`, adapted to this palette) | MIT, Copyright (c) 2020 Primer | https://github.com/primer/github-vscode-theme |
| Night Owl palette, Night Owl and Light Owl (`assets/themes/night-owl.toml`, adapted to this palette) | MIT, Copyright (c) 2018 Sarah Drasner | https://github.com/sdras/night-owl-vscode-theme |
| Nightfox palette, Nightfox and Dayfox (`assets/themes/nightfox.toml`, adapted to this palette) | MIT, Copyright (c) 2021 James Simpson | https://github.com/EdenEast/nightfox.nvim |
| Oxocarbon palette, dark and light (`assets/themes/oxocarbon.toml`, adapted to this palette) | MIT, Copyright (c) 2022 Riccardo Mazzarini | https://github.com/nyoom-engineering/oxocarbon.nvim |

These themes are adaptations to this app's surfaces, not official ports; some tones are deepened or lightened so that
text reads at 4.5:1.

## Not included

rustyfiles' HyperGlass material and its patched GPUI Windows backend are not part of this template, nor is Zeron's
Luau design system or its Solar icons: the frosted glass here is gpui-ce's own backdrop blur.
