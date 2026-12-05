# Third-party notices

This template is MIT-licensed (see `LICENSE`). It takes no code from another project; it builds on the packages
below, each under its own licence. When you distribute your app (an npm package, a bundle, a single executable),
ship these notices with it.

## Packages the app runs with (npm)

| Component | Licence | Project |
|---|---|---|
| Ink | MIT, Copyright (c) Vadim Demedes | https://github.com/vadimdemedes/ink |
| React, react-reconciler, scheduler | MIT, Copyright (c) Meta Platforms, Inc. and affiliates | https://github.com/facebook/react |
| Yoga (`yoga-layout`, Ink's layout engine) | MIT, Copyright (c) Meta Platforms, Inc. and affiliates | https://github.com/facebook/yoga |
| smol-toml (reads `settings.toml`) | BSD-3-Clause, Copyright (c) Squirrel Chat et al. | https://github.com/squirrelchat/smol-toml |
| chalk, ansi-escapes, ansi-styles, cli-boxes, string-width, wrap-ansi and Ink's other small dependencies | MIT | https://www.npmjs.com/package/ink?activeTab=dependencies |
| signal-exit | ISC | https://github.com/tapjs/signal-exit |
| type-fest (types only) | MIT or CC0-1.0 | https://github.com/sindresorhus/type-fest |

The full list of packages in a build, with their licences, comes from `npm ls --omit=dev --all` or from a tool such
as `license-checker`. On 2026-12-04 the runtime tree held 43 packages: 40 under MIT, one under ISC (signal-exit),
one under BSD-3-Clause (smol-toml) and one under MIT or CC0-1.0 (type-fest).

## Packages used only to build and test

| Component | Licence | Project |
|---|---|---|
| TypeScript | Apache-2.0 | https://github.com/microsoft/TypeScript |
| ink-testing-library | MIT, Copyright (c) Vadim Demedes | https://github.com/vadimdemedes/ink-testing-library |
| @types/node, @types/react | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |

They are not part of what the app runs, so their notices need not ship with it.

## smol-toml's licence

The BSD-3-Clause licence asks that its text travel with the software:

```
Copyright (c) Squirrel Chat et al., All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software without
   specific prior written permission.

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

## Fonts and icons

None are bundled: the app draws with the terminal's own font, and its symbols are Unicode or ASCII characters.
