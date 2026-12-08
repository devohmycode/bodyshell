# Third-party notices

This template takes the catalogue, the anatomy and some of the style rules of projects under the MIT or Apache 2.0
licence. Their copyright notices are to be kept in the projects started from it. The MIT licence text is at the end;
the Apache 2.0 text is in `LICENSE-APACHE-2.0.txt`.

Nothing comes from Sigma File Manager, which is GPL-3.0: SIGMA-UI is a separate project from it, under the MIT
licence.

## SIGMA-UI

Files: the components of `src/components/ui/` added after its catalogue, namely `AppAccordion`, `AppAlert`,
`AppAvatar`, `AppBadge`, `AppBreadcrumb`, `AppCollapsible`, `AppPagination`, `AppPopover`, `AppSeparator`,
`AppSheet`, `AppSpinner`, `AppStepper`, `AppTabs`, `ComboBox`, `CommandPalette`, `ConfirmDialog`, `ContextMenu`,
`DataTable`, `EmptyState`, `HoverCard`, `KbdKey`, `NumberField`, `PinInput`, `ProgressBar`, `RadioGroup`,
`RatingControl`, `ScrollArea`, `SkeletonBlock`, `TagsInput`, `TextArea` and `ToggleButton`.

Adaptation: each component is rewritten for this template, as one file driven by properties, with the HSL tokens of
`src/styles/theme.css` and texts from the translations. From SIGMA-UI, in its "css" style, come the list of
components, how they are built on Reka UI's primitives, variants and sizes, and style rules such as the avatar's halo
or the opening animations.

Source: https://github.com/sigma-hub/sigma-ui, folder `packages/lib/src/registry/css/ui`, as of 30 October 2026.

Copyright (c) 2025-present Aleksey Hoffman. MIT licence.

SIGMA-UI itself says it builds on the following projects, all under the MIT licence:

| Project | Source | Copyright |
| --- | --- | --- |
| shadcn/ui | https://github.com/shadcn-ui/ui | Copyright (c) 2023 shadcn |
| shadcn-vue | https://github.com/unovue/shadcn-vue | Copyright (c) 2023 unovue |
| Reka UI | https://github.com/unovue/reka-ui | Copyright (c) 2023 UnoVue |

## affectUI and beUI

Files: in `src/components/ui/`, `PromptInput`, `SuggestionChips`, `ChatMessage`, `MessageScroller`,
`MessageActions`, `ResponseStream`, `ThinkingLoader`, `AgentActivity`, `TodoList`, `ToolCall`, `ToolApproval`,
`CodeBlock`, `FileDiff`, `CitationMarker`, `SourceList` and `ContextMeter`, with `shared/agent.css`,
`shared/clipboard.ts` and `shared/highlight.ts`.

These components are written for this template: they take from these two libraries, made for React, the list of
components, the shape of their properties and their behaviour, not their files. Adaptation: single-file Vue
components, Reka UI primitives, plain CSS on the theme's HSL tokens, CSS animations instead of the `motion` library,
and texts passed as properties.

Sources:

- affectUI, https://www.affectui.com and https://github.com/flohoeller/affectui, as of 29 November 2026: its free
  items only (Thinking Loader, Tool Call Card, Message Actions, Code Block). Nothing from affectUI Pro is used.
  Copyright (c) 2026 Florian Höller (adfects). MIT licence.
- beUI, https://beui.dev and https://github.com/starc007/ui-components, as of 30 November 2026: its "AI Agents"
  category (Prompt Input, Message, Message Bubble, Message Scroller, Streaming Response, Agent Loading States,
  Agent Activity, Todo List, Tool Result, Tool Approval, Code Block, File Diff, Citations, Context Meter).
  Copyright (c) 2026 Saurabh Chauhan. MIT licence.

## assistant-ui, AI Elements and AI Elements Vue

Files: in `src/components/ui/`, `AttachmentList`, `ModelSelector`, `ReasoningBlock`, `MessageBranches`,
`MessageQueue`, `CheckpointMark`, `TerminalBlock`, `FileTree`, `StackTrace`, `TestResults`, `QuestionCard`,
`QuotaBanner`, `UsageBar`, `UsageCard`, `UsageGroup` and `ProviderIcon`, with `shared/ansi.ts` and
`shared/providers.ts`.

These components are written for this template: they take from these catalogues the list of components, the shape
of their properties and their behaviour, not their files. Changes from the sources: single-file Vue components
driven by properties (AI Elements Vue's are composed of several pieces), Reka UI primitives, plain CSS on the
theme's HSL tokens instead of Tailwind, no tie to a conversation engine (each component shows the state it is
given), texts from the translations, and no added library for the terminal, ANSI colours or highlighting. The usage
bar, its card and its group start from assistant-ui's Quota banner and Cost meter, redrawn for a usage panel.

Sources, as of 1 December 2026:

- assistant-ui, https://www.assistant-ui.com/elements and https://github.com/assistant-ui/assistant-ui
  (`packages/ui/src/components/react/assistant-ui/elements`): Attachment, Model selector, Reasoning effort,
  Reasoning, Message branches, Message queue, Checkpoint history, Terminal block, File tree, Option list,
  Question flow, Quota banner, Cost meter and Logos. Copyright (c) 2026 AgentbaseAI Inc. MIT licence.
- The shadcn/ui registry, https://ui.shadcn.com/docs/ai-elements and https://github.com/shadcn-ui/ui, which
  distributes AI Elements. Copyright (c) 2023 shadcn. MIT licence.
- AI Elements, https://github.com/vercel/ai-elements (`packages/elements/src`): Attachments, Model Selector,
  Reasoning, Message (its branches), Queue, Checkpoint, Terminal, File Tree, Stack Trace, Test Results and
  Question. Copyright 2023 Vercel, Inc. Apache 2.0 licence.
- AI Elements Vue, https://www.ai-elements-vue.com and https://github.com/vuepont/ai-elements-vue, the port of the
  same components to Vue. Copyright 2025 cwandev. Apache 2.0 licence.

## Lobe Icons and the providers' marks

File: `src/components/ui/shared/providers.ts`, the paths of the sixteen marks `ProviderIcon` draws (OpenAI, Codex,
Anthropic, Claude, Claude Code, Gemini, Antigravity, Grok, xAI, Cursor, Mistral, DeepSeek, Meta, GitHub Copilot,
Ollama, OpenRouter).

Source: Lobe Icons, https://github.com/lobehub/lobe-icons, package `@lobehub/icons-static-svg` 1.107.0. The paths
are used as they are, in their 24 × 24 box and in one colour; the colour of each provider is chosen for this
template.

Copyright (c) 2023 LobeHub. MIT licence.

The licence covers the drawing files, not the marks: each name and logo remains its owner's mark and is only used
here to name its service. Using them in a product follows each owner's rules.

<!-- @bodyshell:if files && desktop -->
## Rust crates of the file browser

`src-tauri/src/files.rs` uses sysinfo (drives and free space, https://github.com/GuillaumeGomez/sysinfo, MIT) and
open (opening a path with the system's app, https://github.com/Byron/open-rs, MIT).

<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
## liquid-glass and Glass HQ's liquid-glass

Files: in `src/components/ui/`, the `Glass*.vue` components and `shared/glass/` (module `glass`).

These files port a prototype of liquid glass built on two libraries: the lens shader draws their glass as
formulas, and the motion values (springs, press, pull, hover, flash and press light, the droplet of the action
button, the button group, slide to confirm, the controls, the tabs, the card, the badge, the input, the dialog,
the popups and menus, the search, the accordions, the toasts and the sweep) are theirs.
Adaptation: one shared WebGL2 context, a picture of the page taken as an SVG `foreignObject`, Vue components on
the HSL tokens of `src/styles/theme.css`, texts passed through properties.

Sources:

- liquid-glass, https://github.com/bilalgursen/liquid-glass (`engine.ts`, `glass-layer.tsx`, the components
  and `controls/glass`). Copyright (c) 2026 Bilal Abdullah Gürşen. MIT licence.
- liquid-glass 0.0.2 by Glass HQ, https://github.com/Glass-HQ/liquid-glass (the pull and the press light).
  Copyright (c) 2026 Glass HQ. MIT licence.

## Distortion Waves

File: `src/components/ui/shared/glass/sweep.ts`, the wave of a sweep (module `glass`).

Its timeline, constants and shader port Distortion Waves 0.1.0 as formulas. Adaptation: drawn into a texture
that the stage's lens bends, its colours taken from the theme or from properties.

Source: Distortion Waves by Jakub Antalik, https://libraries.dev/waves,
https://github.com/Jakubantalik/Libraries.dev.

Copyright (c) 2026 Jakub Antalik. MIT licence.

<!-- @bodyshell:end -->
## MIT licence text

```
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
