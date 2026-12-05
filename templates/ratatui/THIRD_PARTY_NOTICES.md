# Third-party notices

This template is MIT-licensed (see `LICENSE`). It builds on the crates below, each under its own licence. When you
distribute a build of your app, ship these notices with it.

## Libraries (crates.io)

| Component | Licence | Project |
|---|---|---|
| Ratatui (`ratatui`, `ratatui-core`, `ratatui-widgets`, `ratatui-crossterm`) | MIT, Copyright (c) 2016-2022 Florian Dehau, Copyright (c) 2023-2025 The Ratatui Developers | https://github.com/ratatui/ratatui |
| crossterm, crossterm_winapi | MIT, Copyright (c) 2019 Timon | https://github.com/crossterm-rs/crossterm |
| toml, serde, dirs, sys-locale | MIT or Apache-2.0 | https://crates.io |
| option-ext (through dirs) | MPL-2.0 | https://github.com/soc/option-ext |

The full list of crates in a build, with their licences, comes from `cargo tree` or from a tool such as
`cargo about`. Apart from option-ext, every crate of a build is under MIT, Apache-2.0, Zlib or a choice of them.

## Ratatui

```
The MIT License (MIT)

Copyright (c) 2016-2022 Florian Dehau
Copyright (c) 2023-2025 The Ratatui Developers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## crossterm

```
MIT License

Copyright (c) 2019 Timon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Settings code from the `gpui` template

`src/settings.rs` follows the `gpui` template of create-bodyshell, whose settings come from rustyfiles (MIT,
Copyright (c) 2026 Özer Güzel "gelenmedya", https://github.com/gelenmedya/rustyfiles): the settings folder, the
variable that points it elsewhere and the file written beside itself then moved over. The code was rewritten for this
template.
