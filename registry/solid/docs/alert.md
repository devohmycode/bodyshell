# Alert

A notice set apart in the page that informs or reports a success, a warning or an error, each in its colour: an icon, a title, a description and room for an action in its corner.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/alert.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/alert.tsx`
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 297:

```tsx
<Alert>
  <InfoIcon aria-hidden="true" />
  <AlertTitle>{t().gallery.signs.keptTitle}</AlertTitle>
  <AlertDescription>{t().gallery.signs.keptText}</AlertDescription>
</Alert>
<Alert variant="success">
  <CircleCheckIcon aria-hidden="true" />
  <AlertTitle>{t().gallery.signs.savedTitle}</AlertTitle>
  <AlertDescription>{t().gallery.signs.savedText}</AlertDescription>
</Alert>
<Alert variant="warning">
  <TriangleAlertIcon aria-hidden="true" />
  <AlertTitle>{t().gallery.signs.quotaTitle}</AlertTitle>
  <AlertDescription>{t().gallery.signs.quotaText}</AlertDescription>
</Alert>
<Alert variant="destructive">
  <CircleAlertIcon aria-hidden="true" />
  <AlertTitle>{t().gallery.signs.failedTitle}</AlertTitle>
  <AlertDescription>{t().gallery.signs.failedText}</AlertDescription>
</Alert>
```
