# Third-party notices

This template is under the MIT licence (see `LICENSE`) and is written for create-bodyshell; no code is copied from
another project. It builds on the Go modules below, which `go mod download` fetches and `go build` compiles into the
app. Each stays under its own licence: when you distribute a build of your app, ship these notices with it.

## Go modules built into the app

| Module | Version | Licence | Copyright | Module |
| --- | --- | --- | --- | --- |
| Bubble Tea (`charm.land/bubbletea/v2`) | 2.2.0 | MIT | Copyright (c) 2020-2026 Charmbracelet, Inc. | `core` |
| Lip Gloss (`charm.land/lipgloss/v2`) | 2.1.1 | MIT | Copyright (c) 2021-2026 Charmbracelet, Inc. | `core` |
| Bubbles (`charm.land/bubbles/v2`) | 2.2.2 | MIT | Copyright (c) 2020-2026 Charmbracelet, Inc. | `gallery`, `agents` |
| `github.com/charmbracelet/colorprofile` | 0.4.3 | MIT | Copyright (c) 2020-2024 Charmbracelet, Inc | `core` |
| `github.com/charmbracelet/ultraviolet` | 0.0.0-20261008173134 | MIT | Copyright (c) 2025 Charmbracelet, Inc | `core` |
| `github.com/charmbracelet/x/ansi`, `x/term`, `x/termios`, `x/windows` | 0.12.0, 0.2.2, 0.1.1, 0.2.2 | MIT | Copyright (c) 2023 Charmbracelet, Inc. | `core` |
| `github.com/charmbracelet/harmonica` | 0.2.0 | MIT | Copyright (c) 2021 Charmbracelet, Inc. | `gallery` |
| `github.com/BurntSushi/toml` | 1.6.0 | MIT | Copyright (c) 2013 TOML authors | `core` |
| `github.com/clipperhouse/displaywidth` | 0.11.0 | MIT | Copyright (c) 2025 Matt Sherman | `core` |
| `github.com/clipperhouse/uax29/v2` | 2.7.0 | MIT | Copyright (c) 2020 Matt Sherman | `core` |
| `github.com/lucasb-eyer/go-colorful` | 1.4.1 | MIT | Copyright (c) 2013 Lucas Beyer | `core` |
| `github.com/mattn/go-runewidth` | 0.0.31 | MIT | Copyright (c) 2016 Yasuhiro Matsumoto | `core` |
| `github.com/muesli/cancelreader` | 0.2.2 | MIT | Copyright (c) 2022 Erik Geiser and Christian Muehlhaeuser | `core` |
| `github.com/rivo/uniseg` | 0.4.8-0.20261110175422 | MIT | Copyright (c) 2019 Oliver Kuederle | `core` |
| `github.com/xo/terminfo` | 1.0.0 | MIT | Copyright (c) 2016 Anmol Sethi | `core` |
| `github.com/sahilm/fuzzy` | 0.1.3 | MIT | Copyright (c) 2017 Sahil Muthoo | `gallery` |
| `github.com/atotto/clipboard` | 0.1.4 | BSD-3-Clause | Copyright (c) 2013 Ato Araki | `gallery`, `agents` |
| `golang.org/x/sys` | 0.47.0 | BSD-3-Clause | Copyright 2009 The Go Authors | `core` |
| `golang.org/x/sync` | 0.22.0 | BSD-3-Clause | Copyright 2009 The Go Authors | `core` |
| The Go standard library and runtime | the Go you build with | BSD-3-Clause | Copyright 2009 The Go Authors | `core` |

The last column says which module of the template brings it: a project made with the `minimal` profile has none of
the `gallery` and `agents` ones, and one made with the `agent` profile has Bubbles and the clipboard module only.
`go version -m <executable>` lists the modules of a build; each module's own `LICENSE` file is in the Go module cache
(`go env GOMODCACHE`).

## The MIT licence

The modules marked MIT above are distributed under this text, with the copyright line given in the table:

```
MIT License

Copyright (c) <year> <copyright holders>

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

## The BSD-3-Clause licence

`golang.org/x/sys`, `golang.org/x/sync` and the Go standard library ("Copyright 2009 The Go Authors"; the third
clause names Google LLC) and `github.com/atotto/clipboard` ("Copyright (c) 2013 Ato Araki. All rights reserved."; the
third clause names @atotto.) are distributed under this text:

```
Copyright <year> <copyright holder>.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

   * Redistributions of source code must retain the above copyright
notice, this list of conditions and the following disclaimer.
   * Redistributions in binary form must reproduce the above
copyright notice, this list of conditions and the following disclaimer
in the documentation and/or other materials provided with the
distribution.
   * Neither the name of <the organisation> nor the names of its
contributors may be used to endorse or promote products derived from
this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Palette

The palette, the layout and the keys follow `docs/tui-shell.md` of create-bodyshell, written for this project.
