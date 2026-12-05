# Third-party notices

This template is MIT-licensed (see `LICENSE`). It builds on the components below, each under its own licence. When
you distribute a build of your app, ship these notices with it, with `LICENSE-APACHE-2.0.txt` and
`LICENSE-UBUNTU-FONT-1.0.txt`.

## Libraries (crates.io)

| Component | Licence | Project |
| --- | --- | --- |
| egui, eframe, epaint, emath, ecolor, egui-winit, egui-wgpu, egui_system_font_provider, egui_extras (and egui_kittest, in the tests only) | MIT or Apache-2.0, Copyright (c) 2018-2021 Emil Ernerfeldt | https://github.com/emilk/egui |
| winit (window and events) | Apache-2.0 | https://github.com/rust-windowing/winit |
| AccessKit (accesskit, accesskit_windows and the other platform adapters) | MIT or Apache-2.0; accesskit_winit under Apache-2.0 | https://github.com/AccessKit/accesskit |
| wgpu, naga (rendering) | MIT or Apache-2.0 | https://github.com/gfx-rs/wgpu |
| skrifa, read-fonts (font files) | MIT or Apache-2.0 | https://github.com/googlefonts/fontations |
| harfrust (text shaping) | MIT | https://github.com/harfbuzz/harfrust |
| vello_cpu, kurbo, peniko, fontique (glyph drawing, the system's fonts) | Apache-2.0 or MIT | https://github.com/linebender |
| arboard (clipboard), webbrowser (links), image and png (the window's icon) | MIT or Apache-2.0 | https://crates.io |
| clipboard-win, error-code (clipboard on Windows) | BSL-1.0 | https://github.com/DoumanAsh/clipboard-win |
| toml, dirs, log, env_logger | MIT or Apache-2.0 | https://crates.io |
| option-ext (through dirs) | MPL-2.0 | https://github.com/soc/option-ext |
| ICU4X (icu_properties, icu_normalizer… through the links' address parser) | Unicode-3.0 | https://github.com/unicode-org/icu4x |
| embed-resource (build only) | MIT | https://github.com/nabijaczleweli/rust-embed-resource |

egui and eframe may be used under either licence; their MIT notice is below. winit and accesskit_winit are under
Apache-2.0 only: its text is in `LICENSE-APACHE-2.0.txt`, to ship with a build. The full list of crates in a build,
with their licences, comes from `cargo tree --format "{p} {l}"` or from a tool such as `cargo about`: besides the
ones named above, every crate of a Windows build is under MIT, Apache-2.0, Zlib, ISC, BSD, the Unlicense or a choice
of them (two, unicode-ident and unicode-properties, also under the Unicode licence for the tables they hold).

```
Copyright (c) 2018-2021 Emil Ernerfeldt <emil.ernerfeldt@gmail.com>

Permission is hereby granted, free of charge, to any
person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the
Software without restriction, including without
limitation the rights to use, copy, modify, merge,
publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software
is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice
shall be included in all copies or substantial portions
of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED
TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT
SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR
IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```

## Fonts

egui builds three fonts into the executable (the crate `epaint_default_fonts`, feature `default_fonts` of eframe).
They are part of every build of the app, so their notices go with it.

| Font | Use | Licence | Project |
| --- | --- | --- | --- |
| Ubuntu Light (`Ubuntu-Light.ttf`) | The interface's text | Ubuntu Font Licence 1.0, Copyright 2010, 2011 Canonical Ltd. | https://design.ubuntu.com/font |
| Hack Regular (`Hack-Regular.ttf`) | Monospace text | MIT, Copyright (c) 2018 Source Foundry Authors; Bitstream Vera licence, Copyright (c) 2003 Bitstream, Inc. | https://github.com/source-foundry/Hack |
| egui-icons (`egui-icons.ttf`): five glyphs taken from emoji-icon-font | The logos of `egui::special_emojis` (not used by this app) | MIT, Copyright (c) 2014 John Slegers | https://github.com/jslegers/emoji-icon-font |

The Ubuntu Font Licence is in `LICENSE-UBUNTU-FONT-1.0.txt`. Noto Emoji and the whole of emoji-icon-font are not
built in: they come only with egui's `monochrome_emoji_fonts` feature, which this template leaves off. For the
characters the built-in fonts lack, eframe reads the fonts installed on the system (feature `system_fonts`); those
are not shipped with the app.

### Hack

```
The work in the Hack project is Copyright 2018 Source Foundry Authors and licensed under the MIT License

The work in the DejaVu project was committed to the public domain.

Bitstream Vera Sans Mono Copyright 2003 Bitstream Inc. and licensed under the Bitstream Vera License with Reserved Font Names "Bitstream" and "Vera"

MIT License

Copyright (c) 2018 Source Foundry Authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

BITSTREAM VERA LICENSE

Copyright (c) 2003 by Bitstream, Inc. All Rights Reserved. Bitstream Vera is a trademark of Bitstream, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of the fonts accompanying this license ("Fonts") and associated documentation files (the "Font Software"), to reproduce and distribute the Font Software, including without limitation the rights to use, copy, merge, publish, distribute, and/or sell copies of the Font Software, and to permit persons to whom the Font Software is furnished to do so, subject to the following conditions:

The above copyright and trademark notices and this permission notice shall be included in all copies of one or more of the Font Software typefaces.

The Font Software may be modified, altered, or added to, and in particular the designs of glyphs or characters in the Fonts may be modified and additional glyphs or characters may be added to the Fonts, only if the fonts are renamed to names not containing either the words "Bitstream" or the word "Vera".

This License becomes null and void to the extent applicable to Fonts or Font Software that has been modified and is distributed under the "Bitstream Vera" names.

The Font Software may be sold as part of a larger software package but no copy of one or more of the Font Software typefaces may be sold by itself.

THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL BITSTREAM OR THE GNOME FOUNDATION BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.

Except as contained in this notice, the names of Gnome, the Gnome Foundation, and Bitstream Inc., shall not be used in advertising or otherwise to promote the sale, use or other dealings in this Font Software without prior written authorization from the Gnome Foundation or Bitstream Inc., respectively. For further information, contact: fonts at gnome dot org.
```

### emoji-icon-font (the five glyphs of egui-icons)

```
MIT License

Copyright (c) 2014 John Slegers

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Icons

The icons of the shell (`src/icons.rs`) and the app's icon (`assets/`, the "B" of the create-bodyshell templates)
were drawn for the templates and are under the template's MIT licence.

## Settings code

`src/settings.rs` follows the `gpui` template of create-bodyshell, whose settings come from rustyfiles (MIT,
Copyright (c) 2026 Özer Güzel "gelenmedya", https://github.com/gelenmedya/rustyfiles): the settings folder, the
variable that points it elsewhere and the file written beside itself then moved over. The code was rewritten for this
template, as were the build script and the resource file taken from the same template.
