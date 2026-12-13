# Glass input

A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back.

## Installing

```bash
npx create-bodyshell add glass-input                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-input.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-input.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/GlassSections.tsx`, line 431:

```tsx
<GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-6 left-[12%] size-16 rounded-full bg-chart-1" />
    <div class="absolute right-[10%] bottom-8 h-12 w-28 rounded-full bg-chart-4" />
  </Backdrop>
  <form
    novalidate
    class="flex w-[min(330px,100%-32px)] items-center gap-2"
    onSubmit={(event) => {
      event.preventDefault();
      const field = event.currentTarget.elements.namedItem("email");
      if (field instanceof HTMLInputElement && field.checkValidity()) setDone(true);
    }}
  >
    <GlassInput
      class="flex-1"
      name="email"
      type="email"
      required
      autocomplete="email"
      label={texts().input.label}
      placeholder={texts().input.placeholder}
      clearLabel={texts().input.clear}
      icon={<MailIcon aria-hidden="true" />}
      invalidMessage={(validity) =>
        validity.valueMissing ? texts().input.missing : texts().input.invalid
      }
      onInput={() => setDone(false)}
    />
    <GlassButton type="submit" cover={0.6} class="h-10 min-w-0 px-4 text-sm">
      <GlassSwap>{done() ? texts().input.subscribed : texts().input.subscribe}</GlassSwap>
    </GlassButton>
  </form>
</GlassStage>
```
