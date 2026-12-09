# Glass action button

A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. Its label changes letter by letter (idle, pending, done) and a screen reader hears each state. Values from the liquid-glass kit (see lib/glass).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-action-button`, or `npx create-bodyshell add glass-action-button` in a project made by create-bodyshell
- **Import:** `import { GlassActionButton } from "@/components/ui/bodyshell/glass-action-button"`
- **Brings along:** `glass-stage`, `glass-swap`

## Example

```tsx
<GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2" />
    <div className="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]" />
  </Backdrop>
  <GlassActionButton labels={texts.action} onAction={simulate} />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L936), where it builds and runs; the names it uses without defining them come from that page.

## GlassActionButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `{ readonly idle: string; readonly pending: string; readonly success: string }` | required | What the button says while idle, while the action runs and once it is done. |
| `onAction` | `() => Promise<unknown> \| void` | required | The action; the button stays pending until the promise it returns settles, and says it is done if it resolves. |

It also takes the props of `Omit<ComponentProps<"button">, "children" | "onClick">` (from `react`).

## Texts

Its `labels` property takes `idle`, `pending`, `success`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
