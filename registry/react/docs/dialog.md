# Dialog

A window over the dimmed and blurred page: a title, a description, the content and a footer for the actions, with a close button in the corner. The close buttons take their words from `labels`.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/dialog`, or `npx create-bodyshell add dialog` in a project made by create-bodyshell
- **Import:** `import { Dialog, DialogTrigger, DialogPortal, DialogClose, DialogOverlay, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription } from "@/components/ui/bodyshell/dialog"`
- **Brings along:** `button`

## Example

```tsx
<Dialog>
  <DialogTrigger render={<Button variant="outline" />}>{texts.openDialog}</DialogTrigger>
  <DialogContent labels={dialogLabels}>
    <DialogHeader>
      <DialogTitle>{texts.renameTitle}</DialogTitle>
      <DialogDescription>{texts.renameText}</DialogDescription>
    </DialogHeader>
    <TextField label={texts.name} defaultValue={texts.nameValue} labels={fieldLabels} />
    <DialogFooter>
      <DialogClose render={<Button variant="outline" />}>{texts.cancel}</DialogClose>
      <DialogClose render={<Button />}>{texts.rename}</DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L341), where it builds and runs; the names it uses without defining them come from that page.

## Dialog

It takes the props of `DialogPrimitive.Root.Props` (from `@base-ui/react/dialog`).

## DialogTrigger

It takes the props of `DialogPrimitive.Trigger.Props` (from `@base-ui/react/dialog`).

## DialogPortal

It takes the props of `DialogPrimitive.Portal.Props` (from `@base-ui/react/dialog`).

## DialogClose

It takes the props of `DialogPrimitive.Close.Props` (from `@base-ui/react/dialog`).

## DialogOverlay

It takes the props of `DialogPrimitive.Backdrop.Props` (from `@base-ui/react/dialog`).

## DialogContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `showCloseButton` | `boolean` | `true` |  |
| `labels` | `{ readonly close: string }` | required | What the close button says to a screen reader. |

It also takes the props of `DialogPrimitive.Popup.Props` (from `@base-ui/react/dialog`).

## DialogHeader

It takes the props of `React.ComponentProps<"div">` (from `react`).

## DialogFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `showCloseButton` | `boolean` | `false` |  |
| `labels` | `undefined \| { readonly close: string }` |  | What the close button says. |

It also takes the props of `React.ComponentProps<"div">` (from `react`).

## DialogTitle

It takes the props of `DialogPrimitive.Title.Props` (from `@base-ui/react/dialog`).

## DialogDescription

It takes the props of `DialogPrimitive.Description.Props` (from `@base-ui/react/dialog`).

## Texts

Its `labels` property takes `close`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
