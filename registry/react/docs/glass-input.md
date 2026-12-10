# Glass input

A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx, DROPLET_GAP and the droplet springs of engine.ts).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-input`, or `npx create-bodyshell add glass-input` in a project made by create-bodyshell
- **Import:** `import { GlassInput } from "@/components/ui/bodyshell/glass-input"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-6 left-[12%] size-16 rounded-full bg-chart-1" />
    <div className="absolute right-[10%] bottom-8 h-12 w-28 rounded-full bg-chart-4" />
  </Backdrop>
  <form
    noValidate
    className="flex w-[min(330px,100%-32px)] items-center gap-2"
    onSubmit={(event) => {
      event.preventDefault();
      const field = event.currentTarget.elements.namedItem("email");
      if (field instanceof HTMLInputElement && field.checkValidity()) setDone(true);
    }}
  >
    <GlassInput
      className="flex-1"
      name="email"
      type="email"
      required
      autoComplete="email"
      label={texts.label}
      placeholder={texts.placeholder}
      clearLabel={texts.clear}
      icon={<Mail aria-hidden="true" />}
      invalidMessage={(validity) => (validity.valueMissing ? texts.missing : texts.invalid)}
      onInput={() => setDone(false)}
    />
    <GlassButton type="submit" cover={0.6} className="h-10 min-w-0 px-4 text-sm">
      <GlassSwap>{done ? texts.subscribed : texts.subscribe}</GlassSwap>
    </GlassButton>
  </form>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L242), where it builds and runs; the names it uses without defining them come from that page.

## GlassInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | The field's name, shown above it. |
| `icon` | `ReactNode` |  | An icon at the start of the field. |
| `clearLabel` | `string` | required | The clear button's accessible name. |
| `invalidMessage` | `(validity: ValidityState) => string` |  | The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. |

It also takes the props of `Omit<ComponentProps<"input">, "children">` (from `react`).
