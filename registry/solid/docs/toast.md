# Toast

Notifications that go away by themselves after a few seconds: information, success, a warning or an error, with an icon, a title, a text and an action if need be.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/toast.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/toast.tsx`
- the components it uses: [button](button.md)
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 456:

```tsx
<Row>
  <For each={TONES}>
    {(tone) => (
      <Button
        variant="outline"
        onClick={() =>
          notify({
            tone,
            title: t().gallery.overlays.toasts[tone].title,
            description: t().gallery.overlays.toasts[tone].text,
          })
        }
      >
        {t().gallery.overlays.toasts[tone].button}
      </Button>
    )}
  </For>
  <Button
    variant="outline"
    onClick={() => {
      setRestored(false);
      notify({
        tone: "success",
        title: t().gallery.overlays.archived,
        action: { label: t().gallery.overlays.undo, run: () => setRestored(true) },
        duration: 8000,
      });
    }}
  >
    {t().gallery.overlays.withAction}
  </Button>
</Row>
<Show when={restored()}>
  <p role="status" class="text-xs text-muted-foreground">
    {t().gallery.overlays.restored}
  </p>
</Show>
```
