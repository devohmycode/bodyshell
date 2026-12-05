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
