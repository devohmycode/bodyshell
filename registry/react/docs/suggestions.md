# Suggestions

What to ask next, as a row of chips under an answer or over an empty conversation.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/suggestions`, or `npx create-bodyshell add suggestions` in a project made by create-bodyshell
- **Import:** `import { Suggestions, Suggestion } from "@/components/ui/bodyshell/suggestions"`

## Example

```tsx
{!busy && (
  <Suggestions label={texts.conversation.suggested} className="duration-300 animate-in fade-in">
    {texts.conversation.followUps.map((text) => (
      <Suggestion key={text} onClick={() => ask(text)}>
        {text}
      </Suggestion>
    ))}
  </Suggestions>
)}
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L239), where it builds and runs; the names it uses without defining them come from that page.

## Suggestions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Names the row for a screen reader. |

It also takes the props of `React.ComponentProps<"div">`.

## Suggestion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `React.ComponentProps<"button">["type"]` | `"button"` |  |

It also takes the props of `React.ComponentProps<"button">`.
