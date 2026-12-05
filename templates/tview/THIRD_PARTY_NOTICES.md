# Third-party notices

This template is under the MIT licence (see `LICENSE`) and is written for create-bodyshell; no code is copied from
another project. It builds on the Go modules below, which `go mod download` fetches and `go build` compiles into the
app. Each stays under its own licence: when you distribute a build of your app, ship these notices with it, and
`LICENSE-APACHE-2.0.txt` for the modules under the Apache licence.

## Go modules built into the app

| Module | Version | Licence | Copyright |
| --- | --- | --- | --- |
| tview (`github.com/rivo/tview`) | 0.42.0 | MIT | Copyright (c) 2018 Oliver Kuederle |
| tcell (`github.com/gdamore/tcell/v2`) | 2.13.10 | Apache-2.0 | Copyright 2015-2026 The TCell Authors |
| `github.com/gdamore/encoding` | 1.0.1 | Apache-2.0 | Copyright 2015 Garrett D'Amore |
| uniseg (`github.com/rivo/uniseg`) | 0.4.7 | MIT | Copyright (c) 2019 Oliver Kuederle |
| `github.com/lucasb-eyer/go-colorful` | 1.3.0 | MIT | Copyright (c) 2013 Lucas Beyer |
| `github.com/BurntSushi/toml` | 1.6.0 | MIT | Copyright (c) 2013 TOML authors |
| `golang.org/x/sys` | 0.50.0 | BSD-3-Clause | Copyright 2009 The Go Authors |
| `golang.org/x/term` | 0.37.0 | BSD-3-Clause | Copyright 2009 The Go Authors |
| `golang.org/x/text` | 0.31.0 | BSD-3-Clause | Copyright 2009 The Go Authors |
| The Go standard library and runtime | the Go you build with | BSD-3-Clause | Copyright 2009 The Go Authors |

Every profile of the template builds the same modules. `go version -m <executable>` lists the modules of a build;
each module's own `LICENSE` file is in the Go module cache (`go env GOMODCACHE`).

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

## The Apache licence, version 2.0

tcell and `github.com/gdamore/encoding` are distributed under the Apache License, Version 2.0, whose full text is
in `LICENSE-APACHE-2.0.txt`. Neither comes with a NOTICE file. Their source files carry this notice:

```
Copyright 2015 The TCell Authors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use file except in compliance with the License.
You may obtain a copy of the license at

   http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

## The BSD-3-Clause licence

`golang.org/x/sys`, `golang.org/x/term`, `golang.org/x/text` and the Go standard library ("Copyright 2009 The Go
Authors"; the third clause names Google LLC) are distributed under this text:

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
