# Third-party notices

This template is MIT-licensed (see `LICENSE`). It takes no code from another project; it builds on the packages
below, each under its own licence. When you distribute your app (the project with its `node_modules`, or a single
executable made by `bun build --compile`, which holds them), ship these notices with it. This file lists what was
found in the packages; it is not legal advice.

## Packages the app runs with (npm)

| Component | Licence | Project |
|---|---|---|
| OpenTUI: `@opentui/core`, `@opentui/react` | MIT, Copyright (c) 2025 opentui | https://github.com/anomalyco/opentui |
| OpenTUI's native library: `@opentui/core-<system>-<cpu>`, the one of the machine among eight | MIT and LGPL-2.1-or-later (see "The native library" below) | https://github.com/anomalyco/opentui |
| React, react-reconciler, scheduler | MIT, Copyright (c) Meta Platforms, Inc. and affiliates | https://github.com/facebook/react |
| bun-ffi-structs | MIT, Copyright 2025 Anomaly | https://github.com/anomalyco/bun-ffi-structs |
| diff (jsdiff) | BSD-3-Clause, Copyright (c) 2009-2015, Kevin Decker | https://github.com/kpdecker/jsdiff |
| string-width, strip-ansi, ansi-regex, get-east-asian-width, emoji-regex | MIT | https://www.npmjs.com/package/string-width?activeTab=dependencies |
| web-tree-sitter, ws, react-devtools-core (with its own ws and shell-quote): packages OpenTUI names as peers, which Bun installs with it | MIT | https://github.com/tree-sitter/tree-sitter, https://github.com/websockets/ws, https://github.com/facebook/react |

The full list of packages in an install, with their licences, is in `bun.lock` and in each package's `package.json`
under `node_modules`. On 2026-12-05, on Windows x64, the tree held 18 packages the app runs with: all under MIT,
except diff (BSD-3-Clause) and the native library (MIT and LGPL-2.1-or-later).

## The native library

`@opentui/core` draws through a native library (`opentui.dll` on Windows) that comes in a package of its own for
each system. That package is under "MIT AND LGPL-2.1-or-later" and carries the licence files of what the library
holds. In `@opentui/core-win32-x64` 0.9.13:

| Part | Licence | File in the package |
|---|---|---|
| OpenTUI's own code | MIT | `LICENSE` |
| FFmpeg 9.0.2, a decode-only build (MOV/MP4, H.264, AAC) for OpenTUI's video component, linked statically | LGPL-2.1-or-later | `LICENSE-FFMPEG`, `FFMPEG-SOURCE.md` |
| zlib 1.3.2 | zlib | `LICENSE-ZLIB` |
| libwebp | BSD-3-Clause | `LICENSE-LIBWEBP`, `AUTHORS-LIBWEBP`, `PATENTS-LIBWEBP` |
| Little CMS | MIT | `LICENSE-LCMS2` |
| stb | MIT or public domain | `LICENSE-STB` |
| Wuffs | Apache-2.0 | `LICENSE-WUFFS` |
| Yoga (layout) | MIT | `LICENSE-YOGA` |
| Ghostty | MIT | `LICENSE-GHOSTTY` |
| Zig | MIT | `LICENSE-ZIG` |
| LLVM | Apache-2.0 with LLVM exceptions | `LICENSE-LLVM` |
| MinGW-w64's runtime and its gdtoa code (in the Windows libraries) | Zope Public License 2.1 and others | `LICENSE-MINGW-W64`, `LICENSE-GDTOA` |

The packages of the other systems carry their own list. The template uses nothing of FFmpeg (it shows no video),
but the library holds it whatever the app does. `FFMPEG-SOURCE.md` says where FFmpeg's source is, that it is not
modified, and that OpenTUI's source and build script let anyone rebuild the library with another FFmpeg. Read it and
`LICENSE-FFMPEG` before you distribute the app: the LGPL asks, among other things, that its text goes with the
library and that the people who receive the library may replace it.

## Bun

Bun runs the app and is not part of it. A single executable made by `bun build --compile` holds Bun's runtime, which
is under MIT and holds parts under other licences (JavaScriptCore among them): see
https://bun.sh/docs/project/licensing.

## Packages used only to check and test

| Component | Licence | Project |
|---|---|---|
| TypeScript (`typescript`, and its package for the machine's system) | Apache-2.0 | https://github.com/microsoft/TypeScript |
| @types/bun, bun-types | MIT | https://github.com/oven-sh/bun |
| @types/react, @types/node, csstype, undici-types | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |

They are not part of what the app runs, so their notices need not ship with it.

## diff's licence

The BSD-3-Clause licence asks that its text travel with the software:

```
BSD 3-Clause License

Copyright (c) 2009-2015, Kevin Decker <kpdecker@gmail.com>
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Fonts and icons

None are bundled: the app draws with the terminal's own font, and its symbols are Unicode or ASCII characters.
