# Toggle button

A button that stays pressed: it holds a label or an icon, and its look shows whether it is on or off, by a ring as well as a tint. After the ToggleButton of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/toggle-button`, or `npx create-bodyshell add toggle-button` in a project made by create-bodyshell
- **Import:** `import { ToggleButton } from "@/components/ui/bodyshell/toggle-button"`

## Example

```tsx
<Row>
  <ToggleButton size="icon" label={texts.bold} pressed={bold} onPressedChange={setBold}>
    <BoldIcon />
  </ToggleButton>
  <ToggleButton size="icon" label={texts.italic} pressed={italic} onPressedChange={setItalic}>
    <ItalicIcon />
  </ToggleButton>
  <ToggleButton pressed={pinned} onPressedChange={setPinned}>
    <PinIcon />
    {pinned ? texts.pinned : texts.pin}
  </ToggleButton>
</Row>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L166), where it builds and runs; the names it uses without defining them come from that page.

## ToggleButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pressed` | `boolean` | required |  |
| `onPressedChange` | `(pressed: boolean) => void` | required |  |
| `label` | `string` |  | Names the button when it holds an icon alone. |
| `size` | `keyof typeof SIZES` | `"md"` |  |
| `disabled` | `boolean` | `false` |  |
| `className` | `string` |  |  |
| `children` | `ReactNode` | required |  |
