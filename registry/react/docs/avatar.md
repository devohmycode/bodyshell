# Avatar

A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none. A dot in its corner says a status, and a group overlaps its avatars and ends with a count. After the Avatar of affectUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/avatar`, or `npx create-bodyshell add avatar` in a project made by create-bodyshell
- **Import:** `import { Avatar, AvatarImage, AvatarFallback, AvatarStatus, AvatarGroup, AvatarGroupCount } from "@/components/ui/bodyshell/avatar"`

## Example

```tsx
<Avatar size="xs">
  <AvatarFallback>{initialsOf("Lina Morel")}</AvatarFallback>
</Avatar>
<Avatar size="sm">
  <AvatarFallback>{initialsOf("Hugo Bernard")}</AvatarFallback>
</Avatar>
<Avatar>
  <AvatarImage src={PORTRAIT} alt="Aya Diallo" />
  <AvatarFallback>{initialsOf("Aya Diallo")}</AvatarFallback>
  <AvatarStatus status="online" label={texts.online} />
</Avatar>
<Avatar size="lg">
  <AvatarFallback>{initialsOf("Noah Fabre")}</AvatarFallback>
  <AvatarStatus status="away" label={texts.away} />
</Avatar>
<Avatar size="lg" shape="square">
  <AvatarFallback className="bg-primary/15 text-foreground">
    <SparklesIcon aria-hidden />
  </AvatarFallback>
  <AvatarStatus status="busy" label={texts.busy} />
</Avatar>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L58), where it builds and runs; the names it uses without defining them come from that page.

## Avatar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"xs" \| "sm" \| "default" \| "lg"` | `"default"` |  |
| `shape` | `"circle" \| "square"` | `"circle"` |  |

It also takes the props of `AvatarPrimitive.Root.Props` (from `@base-ui/react/avatar`).

## AvatarImage

It takes the props of `AvatarPrimitive.Image.Props` (from `@base-ui/react/avatar`).

## AvatarFallback

It takes the props of `AvatarPrimitive.Fallback.Props` (from `@base-ui/react/avatar`).

## AvatarStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `"online" \| "busy" \| "away" \| "offline"` | `"online"` |  |
| `label` | `string` | required |  |
| `className` | `string` |  |  |

## AvatarGroup

It takes the props of `React.ComponentProps<"div">`.

## AvatarGroupCount

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"xs" \| "sm" \| "default" \| "lg"` | `"default"` |  |
| `shape` | `"circle" \| "square"` | `"circle"` |  |

It also takes the props of `React.ComponentProps<"span">`.
