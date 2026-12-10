# Third-party notices

Code taken from other projects in this template, with the notice each licence asks to keep. The MIT licence
text is at the end; the Apache 2.0 licence, which covers two of the sources, is in `LICENSE-APACHE-2.0.txt`.

## Decurion

Files: the whole template. The tokens of `src/index.css`, the preferences, the theme tracking, the veil, the
shell and the Electron window come from Decurion (`apps/web`, `apps/desktop`, `packages/ui`,
`packages/contracts`, `packages/shared`), without its server or its translations.

Copyright (c) 2026 DevOhMyCode. MIT licence.

## shadcn/ui

Files: in `src/components/ui/`, `alert.tsx`, `badge.tsx`, `button.tsx`, `color-picker.tsx`,
`confirm-dialog.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `form-field.tsx`, `input.tsx`, `kbd.tsx`, `label.tsx`,
`native-select.tsx`, `popover.tsx`, `separator.tsx`, `sliding-marker.tsx`, `spinner.tsx` and `textarea.tsx`, and
the neutral theme colours in `src/index.css`.

Source: the shadcn/ui registry, "base-nova" style (components on Base UI), as Decurion adapted it: relative
imports, Lucide icons, texts passed through a `labels` property.

Copyright (c) 2023 shadcn. MIT licence.

## affectUI and beUI

Files: in `src/components/ui/`, `avatar.tsx`, `card.tsx`, `checkbox.tsx`, `switch.tsx`, `tooltip.tsx`,
`tabs.tsx`, `collapsible.tsx`, `progress.tsx`, `scroll-area.tsx`, `skeleton.tsx`, `empty-state.tsx`,
`prompt-input.tsx`, `message.tsx`, `message-scroller.tsx`, `message-actions.tsx`, `response-stream.tsx`,
`thinking-loader.tsx`, `agent-activity.tsx`, `todo-list.tsx`, `tool-call.tsx`, `tool-approval.tsx`,
`code-block.tsx`, `file-diff.tsx`, `citations.tsx` and `context-meter.tsx`, with `lib/clipboard.ts`,
`lib/highlight.ts` and the animations they use in `src/index.css`.

These components are written for this template: they take from these two libraries the list of components,
the shape of their properties and their behaviour, not their files. Adaptation: Base UI controls, Tailwind
classes on the theme tokens, CSS animations instead of the `motion` library, texts passed through a `labels`
property.

Sources:

- affectUI, https://www.affectui.com and https://github.com/flohoeller/affectui, as of 29 November 2026: its
  free elements only (Avatar, Card, Checkbox, Switch, Tooltip, Skeleton, Empty State, Scroll Area, Thinking
  Loader, Tool Call Card, Message Actions, Code Block). No affectUI Pro element is used. Copyright (c) 2026
  Florian Höller (adfects). MIT licence.
- beUI, https://beui.dev and https://github.com/starc007/ui-components, as of 30 November 2026: its "AI Agents"
  category (Prompt Input, Message, Message Bubble, Message Scroller, Streaming Response, Agent Loading States,
  Agent Activity, Todo List, Tool Result, Tool Approval, Code Block, File Diff, Citations, Context Meter) and
  its Tabs, Tooltip and Animated Collapsible components. Copyright (c) 2026 Saurabh Chauhan. MIT licence.

## assistant-ui, AI Elements and AI Elements Vue

Files: in `src/components/ui/`, `attachments.tsx`, `checkpoint.tsx`, `file-tree.tsx`, `message-branches.tsx`,
`message-queue.tsx`, `model-selector.tsx`, `provider-icon.tsx`, `questionnaire.tsx`, `quota-banner.tsx`,
`reasoning.tsx`, `stack-trace.tsx`, `terminal.tsx`, `test-results.tsx` and `usage-meter.tsx`, with
`lib/ansi.ts` and `lib/providers.ts`.

These components are written for this template: they take from these catalogues the list of components, the
shape of their properties and their behaviour, not their files. Changes from the sources: Base UI controls
instead of Radix, Tailwind classes on the theme tokens, no tie to a conversation engine (each component shows
the state it is given), texts passed through a `labels` property, and no added library for the terminal, ANSI
colours or highlighting. The header of each file names the components it starts from. The usage bar, its card
and its group start from assistant-ui's Quota banner and Cost meter, redrawn for a usage panel.

Sources, as of 1 December 2026:

- assistant-ui, https://www.assistant-ui.com/elements and https://github.com/assistant-ui/assistant-ui
  (`packages/ui/src/components/react/assistant-ui/elements`): Attachment, Model selector, Reasoning effort,
  Reasoning, Message branches, Message queue, Checkpoint history, Terminal block, File tree, Option list,
  Question flow, Quota banner, Cost meter and Logos. Copyright (c) 2026 AgentbaseAI Inc. MIT licence.
- The shadcn/ui registry, https://ui.shadcn.com/docs/ai-elements and https://github.com/shadcn-ui/ui, which
  distributes AI Elements. Copyright (c) 2023 shadcn. MIT licence.
- AI Elements, https://github.com/vercel/ai-elements (`packages/elements/src`): Attachments, Model Selector,
  Reasoning, Message (its versions), Queue, Checkpoint, Terminal, File Tree, Stack Trace, Test Results and
  Question. Copyright 2023 Vercel, Inc. Apache 2.0 licence.
- AI Elements Vue, https://www.ai-elements-vue.com and https://github.com/vuepont/ai-elements-vue, the port of
  the same components to Vue. Copyright 2025 cwandev. Apache 2.0 licence.

## Lobe Icons and provider marks

File: `src/components/ui/lib/providers.ts`, the paths of the sixteen marks that `provider-icon.tsx` draws
(OpenAI, Codex, Anthropic, Claude, Claude Code, Gemini, Antigravity, Grok, xAI, Cursor, Mistral, DeepSeek,
Meta, GitHub Copilot, Ollama, OpenRouter).

Source: Lobe Icons, https://github.com/lobehub/lobe-icons, package `@lobehub/icons-static-svg` 1.107.0. The
paths are used as they are, in their 24 by 24 box and in one colour; the colour tied to each provider is chosen
for this template.

Copyright (c) 2023 LobeHub. MIT licence.

The licence covers the drawing files, not the marks: each name and logo remains its owner's trademark and is
used here only to name its service. Their use in a product follows each owner's rules.

## T3 Code

File: `src/theme/color.ts` (conversions between sRGB and OKLCH, gamut mapping into sRGB, the contrast of two
colours and the search for a lightness that reaches a contrast), after `apps/web/src/themePalette.ts`.

Source: T3 Code, https://github.com/pingdotgg/t3code, as Decurion adapted it.

Copyright (c) 2026 T3 Tools Inc. MIT licence.

<!-- @bodyshell:if glass -->
## liquid-glass and Glass HQ's liquid-glass

Files: in `src/components/ui/`, the `glass-*.tsx` components and `lib/glass/` (module `glass`).

These files port a prototype of liquid glass built on two libraries: the lens shader draws their glass as
formulas, and the motion values (springs, press, pull, hover, flash and press light, the droplet of the action
button, the button group, slide to confirm, the controls, the tabs, the card, the badge, the input, the dialog,
the popups and menus, the search, the accordions, the toasts and the sweep) are theirs.
Adaptation: one shared WebGL2 context, a picture of the page taken as an SVG `foreignObject`, React components
on theme tokens, texts passed through properties.

Sources:

- liquid-glass, https://github.com/bilalgursen/liquid-glass (`engine.ts`, `glass-layer.tsx`, the components
  and `controls/glass`). Copyright (c) 2026 Bilal Abdullah Gürşen. MIT licence.
- liquid-glass 0.0.2 by Glass HQ, https://github.com/Glass-HQ/liquid-glass (the pull and the press light).
  Copyright (c) 2026 Glass HQ. MIT licence.

## Distortion Waves

File: `src/components/ui/lib/glass/sweep.ts` (the wave of `glass-sweep.tsx`, module `glass`).

Its timeline, constants and shader port Distortion Waves 0.1.0 as formulas. Adaptation: drawn into a texture
that the stage's lens bends, its colours taken from the theme or from properties.

Source: Distortion Waves by Jakub Antalik, https://libraries.dev/waves,
https://github.com/Jakubantalik/Libraries.dev.

Copyright (c) 2026 Jakub Antalik. MIT licence.
<!-- @bodyshell:end -->

## Editor themes

File: `src/theme/bundledThemes.ts`, the themes bundled with the template.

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
