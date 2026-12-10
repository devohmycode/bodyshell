# Third-party notices

This template is the Svelte counterpart of the Bodyshell `vue` template. It takes the catalogue, the anatomy and
some of the style rules of projects under the MIT licence. Their copyright notices are to be kept in the projects
started from it. The MIT licence text is at the end.

Nothing comes from Sigma File Manager, which is GPL-3.0: SIGMA-UI is a separate project from it, under the MIT
licence.

## SIGMA-UI

Files: the components of `src/components/ui/` added after its catalogue, namely `AppAccordion`, `AppAlert`,
`AppAvatar`, `AppBadge`, `AppBreadcrumb`, `AppCollapsible`, `AppPagination`, `AppPopover`, `AppSeparator`,
`AppSheet`, `AppSpinner`, `AppStepper`, `AppTabs`, `ComboBox`, `CommandPalette`, `ConfirmDialog`, `ContextMenu`,
`DataTable`, `EmptyState`, `HoverCard`, `KbdKey`, `NumberField`, `PinInput`, `ProgressBar`, `RadioGroup`,
`RatingControl`, `ScrollArea`, `SkeletonBlock`, `TagsInput`, `TextArea` and `ToggleButton`.

Adaptation: each component was rewritten for the `vue` template, then ported to this one as a single Svelte 5
file driven by properties, with the HSL tokens of `src/styles/theme.css` and texts from the translations. From
SIGMA-UI, in its "css" style, come the list of components, how they are built on Reka UI's primitives (here on
those of Bits UI, their Svelte counterpart), variants and sizes, and style rules such as the avatar's halo
or the opening animations.

Source: https://github.com/sigma-hub/sigma-ui, folder `packages/lib/src/registry/css/ui`, as of 30 October 2026.

Copyright (c) 2025-present Aleksey Hoffman. MIT licence.

SIGMA-UI itself says it builds on the following projects, all under the MIT licence:

| Project | Source | Copyright |
| --- | --- | --- |
| shadcn/ui | https://github.com/shadcn-ui/ui | Copyright (c) 2023 shadcn |
| shadcn-vue | https://github.com/unovue/shadcn-vue | Copyright (c) 2023 unovue |
| Reka UI | https://github.com/unovue/reka-ui | Copyright (c) 2023 UnoVue |

<!-- @bodyshell:if glass -->
## liquid-glass and Glass HQ's liquid-glass

Files: in `src/components/ui/`, the `Glass*.svelte` components and `shared/glass/` (module `glass`).

Adaptation: these files port a prototype of liquid glass built on two libraries, first written for the
`react` template, then ported to the `vue` template and to this one as Svelte 5 components on the HSL tokens
of `src/styles/theme.css`, with texts passed through properties. The lens shader draws their glass as
formulas, and the motion values (springs, press, pull, hover, flash and press light, the droplet of the
action button, the button group, slide to confirm, the controls, the tabs, the card, the badge, the input,
the dialog, the popups and menus, the search, the accordions, the toasts and the sweep) are theirs. Every
stage draws into one shared WebGL2 context, over a picture of the page taken as an SVG `foreignObject`.

Sources:

- liquid-glass, https://github.com/bilalgursen/liquid-glass (`engine.ts`, `glass-layer.tsx`, the components
  and `controls/glass`). Copyright (c) 2026 Bilal Abdullah Gürşen. MIT licence.
- liquid-glass 0.0.2 by Glass HQ, https://github.com/Glass-HQ/liquid-glass (the pull and the press light).
  Copyright (c) 2026 Glass HQ. MIT licence.

## Distortion Waves

File: `src/components/ui/shared/glass/sweep.ts`, the wave of a sweep (module `glass`).

Adaptation: its timeline, constants and shader port Distortion Waves 0.1.0 as formulas, drawn into a texture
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
