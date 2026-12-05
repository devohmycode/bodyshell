# Third-party notices

This template is MIT-licensed (see `LICENSE`). It builds on the NuGet packages below, each under its own licence;
`dotnet restore` fetches them and `dotnet build` copies them beside the app. When you distribute a build of your app,
ship these notices with it.

## Packages of the app

| Package | Licence | Project |
|---|---|---|
| Terminal.Gui 2.6.0 | MIT, Copyright 2007-2011 Novell Inc, Copyright 2017 Microsoft Corp | https://github.com/tui-cs/Terminal.Gui |
| Tomlyn 2.11.1 | BSD-2-Clause, Copyright (c) 2019-2026, Alexandre Mutel | https://github.com/xoofx/Tomlyn |
| .NET | MIT, Copyright (c) .NET Foundation and Contributors | https://github.com/dotnet/runtime |

Terminal.Gui brings these with it:

| Package | Licence | Project |
|---|---|---|
| ColorHelper | MIT, Artyom Gritsuk | https://github.com/iamartyom/ColorHelper |
| JetBrains.Annotations | MIT, Copyright (c) 2016-2025 JetBrains s.r.o. | https://github.com/JetBrains/JetBrains.Annotations |
| Markdig | BSD-2-Clause, Copyright (c) Alexandre Mutel | https://github.com/xoofx/markdig |
| Microsoft.Extensions.* (Configuration, FileProviders, FileSystemGlobbing, Logging.Abstractions, Options, Primitives, DependencyInjection.Abstractions), System.Diagnostics.DiagnosticSource, System.IO.Pipelines, System.Text.Encodings.Web, System.Text.Json | MIT, Copyright (c) Microsoft Corporation | https://github.com/dotnet/runtime |
| System.IO.Abstractions, TestableIO.System.IO.Abstractions | MIT, Copyright (c) Tatham Oddie & friends 2010-2026 | https://github.com/TestableIO/System.IO.Abstractions |
| Testably.Abstractions.FileSystem.Interface | MIT, Copyright (c) 2024-2026 Testably | https://github.com/Testably/Testably.Abstractions |
| TextMateSharp, TextMateSharp.Grammars | MIT, Daniel Peñalba; the grammars it carries keep their own licences | https://github.com/danipen/TextMateSharp |
| Onigwrap | MIT, Copyright (c) 2024 Aikawa Yataro; it carries Oniguruma, BSD-2-Clause, Copyright (c) 2002-2021 K.Kosako | https://github.com/aikawayataro/Onigwrap |
| Wcwidth | MIT, Patrik Svensson and contributors | https://github.com/spectreconsole/wcwidth |

The full list of the packages of a build, with their versions, is in `obj/project.assets.json` after a restore;
`dotnet list package --include-transitive` prints it.

## Packages of the tests

They build and run the tests and are not part of the app.

| Package | Licence | Project |
|---|---|---|
| xunit.v3 4.0.4 and its parts (assert, core, runner, analyzers) | Apache-2.0, Copyright (c) .NET Foundation | https://github.com/xunit/xunit |
| Microsoft.Testing.Platform, which xunit.v3 runs on | MIT, Copyright (c) Microsoft Corporation | https://github.com/microsoft/testfx |

## Terminal.Gui

```
Copyright 2007-2011 Novell Inc
Copyright 2017 Microsoft Corp

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Tomlyn

```
Copyright (c) 2019-2026, Alexandre Mutel
All rights reserved.

Redistribution and use in source and binary forms, with or without modification
, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## The shell and its settings

The layout, the keys, the palette and `settings.toml` follow the shell that every terminal template of
create-bodyshell shares. The code was written for this template; none is taken from another project.
