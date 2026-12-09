# Toast

The short notices that appear over the page to say something happened: information, success, a warning or an error, each with an icon, an optional action and a close button. They stack, slide in and vanish after a few seconds, unless the pointer rests on them. `notify` shows one from anywhere in the app; `ToastHost`, placed once, draws them. After the ToastHost of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/toast`, or `npx create-bodyshell add toast` in a project made by create-bodyshell
- **Import:** `import { ToastHost } from "@/components/ui/bodyshell/toast"`

## Example

```tsx
{/* ToastHost is placed once, in Layout.tsx; notify() shows a notice from anywhere. */}
<Row>
  <Button variant="outline" onClick={() => notify(texts.toasts.saved, "success")}>
    {texts.toasts.success}
  </Button>
  <Button variant="outline" onClick={() => notify(texts.toasts.ready)}>
    {texts.toasts.info}
  </Button>
  <Button variant="outline" onClick={() => notify(texts.toasts.full, "warning")}>
    {texts.toasts.warning}
  </Button>
  <Button variant="outline" onClick={() => notify(texts.toasts.failed, "danger")}>
    {texts.toasts.error}
  </Button>
  <Button
    variant="outline"
    onClick={() =>
      notify(texts.toasts.draftDeleted, "info", 6000, {
        label: texts.toasts.undo,
        onClick: () => notify(texts.toasts.draftBack, "success"),
      })
    }
  >
    {texts.toasts.withAction}
  </Button>
</Row>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L388), where it builds and runs; the names it uses without defining them come from that page.

## ToastHost

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `ToastLabels` | required |  |

## Types

The same file exports them.

### ToastTone

`"info" | "success" | "warning" | "danger"`

### ToastAction

A button in a notice, such as "Undo".

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `onClick` | `() => void` |  |

### ToastLabels

| Field | Type | Description |
| --- | --- | --- |
| `close` | `string` | Names the button that closes a notice. |

## Texts

Its `labels` property takes `close`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
