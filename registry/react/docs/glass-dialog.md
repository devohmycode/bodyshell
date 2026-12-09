# Glass dialog

A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The pane rises a little past its size, then settles, while the stage dims behind it and the button fades out. Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed. The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the liquid-glass kit (glass-dialog.tsx, the Card's glass).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-dialog`, or `npx create-bodyshell add glass-dialog` in a project made by create-bodyshell
- **Import:** `import { GlassDialog } from "@/components/ui/bodyshell/glass-dialog"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-8 left-[14%] h-20 w-32 -rotate-6 rounded-2xl bg-chart-2" />
    <div className="absolute right-[12%] bottom-6 size-20 rounded-full bg-chart-3" />
  </Backdrop>
  <GlassDialog
    open={open}
    onOpenChange={setOpen}
    trigger={
      <>
        <Pencil aria-hidden="true" />
        <GlassSwap>{shown}</GlassSwap>
      </>
    }
    title={texts.title}
    description={texts.description}
  >
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get("name") ?? "").trim();
        if (!value) return;
        setName(value);
        setOpen(false);
      }}
    >
      <input
        key={String(open)}
        name="name"
        aria-label={texts.field}
        required
        defaultValue={shown}
        className="-mx-2 h-12 rounded-full border-0 bg-foreground/8 px-5 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
      <div className="-mx-2 mt-2.5 flex flex-wrap-reverse gap-2.5">
        <button
          type="button"
          data-glass-close=""
          onClick={() => setOpen(false)}
          className={`${choice} bg-foreground/10 text-foreground hover:bg-foreground/15`}
        >
          {texts.cancel}
        </button>
        <button
          type="submit"
          data-glass-close=""
          className={`${choice} bg-primary text-primary-foreground hover:brightness-95`}
        >
          {texts.save}
        </button>
      </div>
    </form>
  </GlassDialog>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L292), where it builds and runs; the names it uses without defining them come from that page.

## GlassDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | required |  |
| `onOpenChange` | `(open: boolean) => void` | required |  |
| `trigger` | `ReactNode` | required | What the glass button that opens it shows. |
| `triggerLabel` | `string` |  | The button's accessible name, when what it shows is not text. |
| `title` | `ReactNode` | required |  |
| `description` | `ReactNode` |  |  |

It also takes the props of `Omit<ComponentProps<"div">, "title" | "role">` (from `react`).
