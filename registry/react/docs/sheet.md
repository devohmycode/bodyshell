# Sheet

A panel that slides over the page from the right, the left, the top or the bottom: a title, a close button, a line of description, the content and a footer. It shuts on Escape or a click outside. After the AppSheet of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/sheet`, or `npx create-bodyshell add sheet` in a project made by create-bodyshell
- **Import:** `import { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/bodyshell/sheet"`

## Example

```tsx
<Row>
  <Sheet>
    <SheetTrigger render={<Button variant="outline" />}>{texts.openSheet}</SheetTrigger>
    <SheetContent labels={t.ui.sheet}>
      <SheetHeader>
        <SheetTitle>{texts.filters}</SheetTitle>
        <SheetDescription>{texts.filtersText}</SheetDescription>
      </SheetHeader>
      <p className="text-muted-foreground">{texts.sheetContent}</p>
      <SheetFooter>
        <SheetClose render={<Button />}>{texts.apply}</SheetClose>
      </SheetFooter>
    </SheetContent>
  </Sheet>
  <Sheet>
    <SheetTrigger render={<Button variant="outline" />}>{texts.fromBottom}</SheetTrigger>
    <SheetContent side="bottom" size="40vh" labels={t.ui.sheet}>
      <SheetHeader>
        <SheetTitle>{texts.details}</SheetTitle>
      </SheetHeader>
    </SheetContent>
  </Sheet>
</Row>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L300), where it builds and runs; the names it uses without defining them come from that page.

## Sheet

It takes the props of `SheetPrimitive.Root.Props` (from `@base-ui/react/dialog`).

## SheetTrigger

It takes the props of `SheetPrimitive.Trigger.Props` (from `@base-ui/react/dialog`).

## SheetClose

It takes the props of `SheetPrimitive.Close.Props` (from `@base-ui/react/dialog`).

## SheetContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `keyof typeof SIDES` | `"right"` | The edge of the window the panel slides from. |
| `size` | `string` | `"380px"` | Any CSS length: the width of a side panel, the height of a top or bottom one. |
| `labels` | `{ readonly close: string }` | required | What the close button says to a screen reader. |

It also takes the props of `SheetPrimitive.Popup.Props` (from `@base-ui/react/dialog`).

## SheetHeader

It takes the props of `ComponentProps<"div">` (from `react`).

## SheetTitle

It takes the props of `SheetPrimitive.Title.Props` (from `@base-ui/react/dialog`).

## SheetDescription

It takes the props of `SheetPrimitive.Description.Props` (from `@base-ui/react/dialog`).

## SheetFooter

It takes the props of `ComponentProps<"div">` (from `react`).

## Texts

Its `labels` property takes `close`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
