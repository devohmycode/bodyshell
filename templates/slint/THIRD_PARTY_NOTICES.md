# Third-party notices

This template is MIT-licensed (see `LICENSE`). It builds on the components below, each under its own licence. When
you distribute a build of your app, ship these notices with it, and read the Slint section first: Slint's licence
puts a condition on the app.

## Slint

| Component | Licence | Project |
| --- | --- | --- |
| Slint: `slint`, `slint-build`, the `i-slint-*` crates they bring (and `i-slint-backend-testing`, for the tests only) | `GPL-3.0-only OR LicenseRef-Slint-Royalty-free-2.0 OR LicenseRef-Slint-Software-3.0`, Copyright (c) SixtyFPS GmbH | https://slint.dev, https://github.com/slint-ui/slint |

Slint is offered under three licences, and whoever distributes an app built with it chooses one:

- **Slint Royalty-free Desktop, Mobile, and Web Applications License 2.0**, the one this template is set up for. It
  is free of charge for desktop, mobile and web apps, open or closed source. Its condition (section 2): show the
  `AboutSlint` widget in an "About" screen or dialog reached from the app's top-level menu, or show the Slint
  attribution badge on a public web page, preferably where the app is downloaded. The template shows `AboutSlint` on
  its About page, reached from the navigation pane (`ui/pages/about.slint`). Its limits (section 3): not for
  embedded systems; Slint may not be distributed alone, outside an app; the app may not expose Slint's APIs; Slint's
  licence notices stay as they are. Text:
  https://github.com/slint-ui/slint/blob/master/LICENSES/LicenseRef-Slint-Royalty-free-2.0.md
- **GNU GPL version 3**: the app as distributed, combined with Slint, falls under the GPL (its source offered to
  whoever gets the app). Text: https://github.com/slint-ui/slint/blob/master/LICENSES/GPL-3.0-only.txt
- **Slint Software License 3.0**, a paid licence, for embedded systems or without the conditions above:
  https://slint.dev/pricing

The copy of Slint that Cargo downloads keeps the three texts in its `LICENSES` folder
(`~/.cargo/registry/src/*/slint-1.19.1/LICENSES`). The template's own code stays MIT whichever licence you choose.

## Libraries (crates.io)

| Component | Licence | Project |
| --- | --- | --- |
| winit (window and events, through Slint) | Apache-2.0 | https://github.com/rust-windowing/winit |
| FemtoVG (drawing, through Slint) | MIT or Apache-2.0 | https://github.com/femtovg/femtovg |
| AccessKit (screen readers, through Slint) | MIT or Apache-2.0 | https://github.com/AccessKit/accesskit |
| windows | MIT or Apache-2.0 | https://github.com/microsoft/windows-rs |
| serde, toml, dirs, log, env_logger | MIT or Apache-2.0 | https://crates.io |
| embed-resource (build only) | MIT | https://github.com/nabijaczleweli/rust-embed-resource |

The full list of crates in a build, with their licences, comes from `cargo tree` or from a tool such as
`cargo about`.

## Icons and images

The icons of `ui/icons/` were drawn for this template and are under its MIT licence. The Slint logo that `AboutSlint`
shows comes with Slint.

## Fonts

No font is bundled. The app uses the system's fonts (Segoe UI on Windows), which are not redistributed here.

## Design

The palette follows the colour values of Microsoft's Fluent design for Windows 11 (light and dark themes, control
and text colours); no code or asset of Microsoft's is included.
