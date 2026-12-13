# Third-party notices

Code taken from other projects in this template, with the notice each licence asks to keep. The MIT licence text,
which every one of them grants, is at the end.

This template is the Angular port of the `solid` template of Bodyshell, itself the SolidJS port of the `react`
template: its files were rewritten for Angular and the Angular CDK from those templates', which took them from the
sources below. The libraries it depends on (Angular, the Angular CDK, RxJS, Tailwind CSS, Lucide, Tauri) are
installed by npm or Cargo with their own licence files; none of their code is copied here.

## Decurion

Files: the whole template, through the React and Solid templates. The tokens of `src/components/ui/theme.css`, the preferences,
the theme tracking, the veil, the bundled themes' palette roles and the shell come from Decurion (`apps/web`,
`packages/ui`, `packages/contracts`, `packages/shared`), without its server or its translations.

Copyright (c) 2026 DevOhMyCode. MIT licence.

## shadcn/ui

Files: in `src/components/ui/`, `alert.ts`, `badge.ts`, `button.ts`, `confirm-dialog.ts`, `dialog.ts`,
`dropdown-menu.ts`, `form-field.ts`, `input.ts`, `kbd.ts`, `label.ts`, `native-select.ts`, `popover.ts`,
`separator.ts`, `sliding-marker.ts`, `spinner.ts` and `textarea.ts`, and the neutral theme colours in
`src/components/ui/theme.css`.

Source: the shadcn/ui registry, "base-nova" style (components on Base UI), as Decurion and the React template adapted
it: Lucide icons, texts passed through a `labels` property. Here the classes are kept and the components rewritten
for Angular, on the Angular CDK's primitives where the React ones use Base UI.

Copyright (c) 2023 shadcn. MIT licence.

## affectUI and beUI

Files: in `src/components/ui/`, `avatar.ts`, `card.ts`, `checkbox.ts`, `switch.ts`, `tooltip.ts`, `tabs.ts`,
`collapsible.ts`, `progress.ts`, `scroll-area.ts`, `skeleton.ts` and `empty-state.ts`, with the animations they
use in `src/components/ui/theme.css`.

These components were written for the React template, which takes from these two libraries the list of components,
the shape of their properties and their behaviour, not their files; this template ports them to Angular and the
Angular CDK.

Sources:

- affectUI, https://www.affectui.com and https://github.com/flohoeller/affectui, as of 29 November 2026: its free
  elements only (Avatar, Card, Checkbox, Switch, Tooltip, Skeleton, Empty State, Scroll Area). No affectUI Pro
  element is used. Copyright (c) 2026 Florian Höller (adfects). MIT licence.
- beUI, https://beui.dev and https://github.com/starc007/ui-components, as of 30 November 2026: its Tabs, Tooltip
  and Animated Collapsible components and the progress marks of its agent states. Copyright (c) 2026 Saurabh
  Chauhan. MIT licence.

## T3 Code

File: `src/theme/color.ts` (conversions between sRGB and OKLCH, gamut mapping into sRGB, the contrast of two
colours and the search for a lightness that reaches a contrast), after `apps/web/src/themePalette.ts`.

Source: T3 Code, https://github.com/pingdotgg/t3code, as Decurion adapted it.

Copyright (c) 2026 T3 Tools Inc. MIT licence.

<!-- @bodyshell:if glass -->
## liquid-glass and Glass HQ's liquid-glass

Files: in `src/components/ui/`, the `glass-*.ts` components and `lib/glass/` (module `glass`), through the React
template.

These files port a prototype of liquid glass built on two libraries: the lens shader draws their glass as
formulas, and the motion values (springs, press, pull, hover, flash and press light, the droplet of the action
button, the button group, slide to confirm, the controls, the tabs, the card, the badge, the input, the dialog,
the popups and menus, the search, the accordions, the toasts and the sweep) are theirs. Adaptation: one shared
WebGL2 context, a picture of the page taken as an SVG `foreignObject`, Angular components on theme tokens, texts
passed through inputs.

Sources:

- liquid-glass, https://github.com/bilalgursen/liquid-glass (`engine.ts`, `glass-layer.tsx`, the components
  and `controls/glass`). Copyright (c) 2026 Bilal Abdullah Gürşen. MIT licence.
- liquid-glass 0.0.2 by Glass HQ, https://github.com/Glass-HQ/liquid-glass (the pull and the press light).
  Copyright (c) 2026 Glass HQ. MIT licence.

## Distortion Waves

File: `src/components/ui/lib/glass/sweep.ts` (module `glass`), through the React template, where it draws the wave
of the sweep.

Its timeline, constants and shader port Distortion Waves 0.1.0 as formulas. Adaptation: drawn into a texture
that the stage's lens bends, its colours taken from the theme or from properties.

Source: Distortion Waves by Jakub Antalik, https://libraries.dev/waves,
https://github.com/Jakubantalik/Libraries.dev.

Copyright (c) 2026 Jakub Antalik. MIT licence.
<!-- @bodyshell:end -->

## Editor themes

File: `src/theme/bundled-themes.ts`, the themes bundled with the template.

Their colours are the ones each theme publishes. Adaptation: mapped to the template's colour roles, the
in-between surfaces stepped from the background towards the text, and a text, state or accent colour moved in
lightness only where it would not be readable (a contrast of at least 4.5). Each one is under the MIT licence.

| Themes                                            | Source                                                                       | Notice                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Ayu Light, Ayu Dark, Ayu Mirage                   | ayu-theme/ayu-colors                                                         | Copyright (c) Konstantin Pschera                                                        |
| Catppuccin Latte, Frappé, Macchiato, Mocha        | catppuccin/vscode                                                            | Copyright (c) 2021 Catppuccin                                                           |
| Solarized Light, Solarized Dark                   | microsoft/vscode (extensions/theme-solarized-*), after altercation/solarized | Copyright (c) 2015 - present Microsoft Corporation; Copyright (c) 2011 Ethan Schoonover |
| GitHub Light, GitHub Dark                         | primer/github-vscode-theme                                                   | Copyright (c) 2020 Primer                                                               |
| One Light, One Dark                               | atom/one-light-syntax, atom/one-dark-syntax                                  | Copyright (c) 2014 GitHub Inc.                                                          |
| Gruvbox Light, Gruvbox Dark                       | jdinhify/vscode-theme-gruvbox, after morhetz/gruvbox                         | Copyright (c) 2017 JD; Copyright (c) 2017 Pavel Pertsev                                 |
| Rosé Pine, Rosé Pine Moon, Rosé Pine Dawn         | rose-pine/vscode                                                             | Copyright (c) 2021 Rosé Pine                                                            |
| Tokyo Night, Tokyo Night Storm, Tokyo Night Light | enkia/tokyo-night-vscode-theme                                               | Copyright (c) 2018-present Enkia                                                        |
| Everforest Light, Everforest Dark                 | sainnhe/everforest                                                           | Copyright (c) 2019 sainnhe                                                              |
| Dracula                                           | dracula/visual-studio-code                                                   | Copyright (c) 2016 Dracula Theme                                                        |
| Nord                                              | nordtheme/visual-studio-code                                                 | Copyright (c) 2016-present Sven Greb                                                    |
| Monokai                                           | microsoft/vscode (extensions/theme-monokai), after Wimer Hazenberg's Monokai | Copyright (c) 2015 - present Microsoft Corporation                                      |
| Kanagawa Wave, Kanagawa Dragon, Kanagawa Lotus    | metapho-re/kanagawa-vscode-theme, after rebelot/kanagawa.nvim                | Copyright (c) 2025 Pierre-Alain Castella; Copyright (c) 2021 Tommaso Laurenzi           |
| Night Owl, Light Owl                              | sdras/night-owl-vscode-theme                                                 | Copyright (c) 2018 Sarah Drasner                                                        |

## Fonts

Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono (Braille Institute of America), under the SIL Open
Font License 1.1. They are not copied into this repository: they come from the
`@fontsource-variable/atkinson-hyperlegible-next` and `@fontsource-variable/atkinson-hyperlegible-mono`
packages, which hold their licence text.

## Icons

`src/components/ui/icon.ts` draws the icons of Lucide from the data of the `lucide` package (ISC licence), which
npm installs with its licence file; no icon is copied into this repository.

## Tauri

Files: `src-tauri/build.rs`, `src-tauri/src/main.rs`, `src-tauri/src/lib.rs`, `src-tauri/tauri.conf.json` and
`src-tauri/capabilities/default.json` follow the layout of a project made by create-tauri-app, as the `solid`
template of Bodyshell has it; the icons in `src-tauri/icons/` are Bodyshell's own "B".

Source: Tauri, https://github.com/tauri-apps/tauri and https://github.com/tauri-apps/create-tauri-app. Copyright (c)
2019 - present Tauri Programme within The Commons Conservancy. MIT licence or Apache License 2.0, at the user's
choice; this template uses it under the MIT licence.

## MIT licence

The text that each of the notices above grants:

```text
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
