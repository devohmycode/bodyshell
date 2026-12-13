# Dialog

A window over the dimmed and blurred page: a title, a description, the content and a footer for the actions, with a close button in the corner.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/dialog.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/dialog.tsx`
- the components it uses: [button](button.md)
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 348:

```tsx
<Dialog>
  <DialogTrigger class={buttonVariants({ variant: "outline" })}>
    {t().gallery.overlays.openDialog}
  </DialogTrigger>
  <DialogContent labels={t().ui.dialog}>
    <DialogHeader>
      <DialogTitle>{t().gallery.overlays.renameTitle}</DialogTitle>
      <DialogDescription>{t().gallery.overlays.renameText}</DialogDescription>
    </DialogHeader>
    <TextField
      label={t().gallery.overlays.name}
      defaultValue={t().gallery.overlays.defaultName}
      labels={t().ui.field}
    />
    <DialogFooter>
      <DialogClose class={buttonVariants({ variant: "outline" })}>
        {t().gallery.overlays.cancel}
      </DialogClose>
      <DialogClose class={buttonVariants()}>{t().gallery.overlays.rename}</DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>
```
