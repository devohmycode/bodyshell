# Glass dialog

A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage.

## Installing

```bash
npx create-bodyshell add glass-dialog                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-dialog.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-dialog.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 483:

```tsx
<GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-8 left-[14%] h-20 w-32 -rotate-6 rounded-2xl bg-chart-2" />
    <div class="absolute right-[12%] bottom-6 size-20 rounded-full bg-chart-3" />
  </Backdrop>
  <GlassDialog
    open={open()}
    onOpenChange={(next) => {
      if (next) setDraft(shown());
      setOpen(next);
    }}
    trigger={
      <>
        <PencilIcon aria-hidden="true" />
        <GlassSwap>{shown()}</GlassSwap>
      </>
    }
    title={texts().dialog.title}
    description={texts().dialog.description}
  >
    <form
      class="contents"
      onSubmit={(event) => {
        event.preventDefault();
        const value = draft().trim();
        if (!value) return;
        setName(value);
        setOpen(false);
      }}
    >
      <input
        name="name"
        aria-label={texts().dialog.field}
        required
        value={draft()}
        onInput={(event) => setDraft(event.currentTarget.value)}
        class="-mx-2 h-12 rounded-full border-0 bg-foreground/8 px-5 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
      <div class="-mx-2 mt-2.5 flex flex-wrap-reverse gap-2.5">
        <button
          type="button"
          data-glass-close=""
          onClick={() => setOpen(false)}
          class={`${choice} bg-foreground/10 text-foreground hover:bg-foreground/15`}
        >
          {texts().dialog.cancel}
        </button>
        <button
          type="submit"
          data-glass-close=""
          class={`${choice} bg-primary text-primary-foreground hover:brightness-95`}
        >
          {texts().dialog.save}
        </button>
      </div>
    </form>
  </GlassDialog>
</GlassStage>
```
