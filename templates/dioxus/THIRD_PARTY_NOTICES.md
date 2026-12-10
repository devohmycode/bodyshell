# Third-party notices

This template is MIT-licensed (see `LICENSE`). It builds on the components below, each under its own licence. When
you distribute a build of your app, ship these notices with it.

## Libraries (crates.io)

| Component | Licence | Project |
|---|---|---|
| Dioxus (dioxus, dioxus-desktop, dioxus-core, dioxus-html, dioxus-signals, dioxus-hooks, dioxus-document and the other `dioxus-*` crates) | MIT or Apache-2.0 | https://github.com/DioxusLabs/dioxus |
| tao (window) | Apache-2.0 | https://github.com/tauri-apps/tao |
| wry (web view), muda (menus), tray-icon | MIT or Apache-2.0 | https://github.com/tauri-apps |
| webview2-com | MIT | https://github.com/wravery/webview2-rs |
| tokio | MIT | https://github.com/tokio-rs/tokio |
| windows | MIT or Apache-2.0 | https://github.com/microsoft/windows-rs |
| serde, toml, dirs | MIT or Apache-2.0 | https://crates.io |
| embed-resource (build only) | MIT | https://github.com/nabijaczleweli/rust-embed-resource |

Dioxus, wry and windows may be used under either licence. tao is under Apache-2.0 only: its text is in
`LICENSE-APACHE-2.0.txt`, to ship with a build. The full list of crates
in a build, with their licences, comes from `cargo tree` or from a tool such as `cargo about`.

The page is drawn by the system's web view (Microsoft Edge WebView2 on Windows, WKWebView on macOS, WebKitGTK on
Linux), which is part of the system or installed with it and is not shipped with the app.

## Icons

| Component | Licence | Project |
|---|---|---|
| Lucide (the outlines copied into `src/components/icons.rs`) | ISC; some icons derive from Feather, MIT, Copyright (c) 2013-present Cole Bemis | https://lucide.dev |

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

<!-- @bodyshell:if glass -->
## liquid-glass and Glass HQ's liquid-glass

Files: `src/components/glass/` (module `glass`): the Rust components and the JavaScript of `js/`, through the
Solid and React templates.

These files port a prototype of liquid glass built on two libraries: the lens shader draws their glass as formulas,
and the motion values (springs, press, pull, hover, flash and press light, the droplet of the action button, the
button group, slide to confirm, the controls, the tabs, the card, the badge, the field, the dialog, the popups, the
search, the accordions, the toasts and the sweep) are theirs.
Adaptation: one shared WebGL2 context, a picture of the page taken as an SVG `foreignObject`, Dioxus components on
the theme's tokens, texts passed through properties.

Sources:

- liquid-glass, https://github.com/bilalgursen/liquid-glass (`engine.ts`, `glass-layer.tsx`, the components and
  `controls/glass`). Copyright (c) 2026 Bilal Abdullah Gürşen. MIT licence.
- liquid-glass 0.0.2 by Glass HQ, https://github.com/Glass-HQ/liquid-glass (the pull and the press light).
  Copyright (c) 2026 Glass HQ. MIT licence.

## Distortion Waves

File: `src/components/glass/js/sweep.js` (module `glass`), through the Solid and React templates, where it draws the
wave of the sweep.

Its timeline, constants and shader port Distortion Waves 0.1.0 as formulas. Adaptation: drawn into a texture that
the stage's lens bends, its colours taken from the theme or from properties.

Source: Distortion Waves by Jakub Antalik, https://libraries.dev/waves, https://github.com/Jakubantalik/Libraries.dev.

Copyright (c) 2026 Jakub Antalik. MIT licence.
<!-- @bodyshell:end -->

## Fonts

None is shipped: the interface uses the system's font (Segoe UI Variable or Segoe UI on Windows).
