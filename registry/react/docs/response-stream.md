# Response stream

An answer as it arrives: the text so far, in paragraphs, with the newest words fading in and a caret at the end while it streams. A screen reader hears it once, when it is complete. After the Streaming Response of beUI (MIT), in CSS.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/response-stream`, or `npx create-bodyshell add response-stream` in a project made by create-bodyshell
- **Import:** `import { ResponseStream } from "@/components/ui/bodyshell/response-stream"`

## Example

```tsx
<ResponseStream
  text={ANSWER.slice(0, turn.shown)}
  status={turn.stage === "streaming" ? "streaming" : "complete"}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L156), where it builds and runs; the names it uses without defining them come from that page.

## ResponseStream

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required | The answer so far; paragraphs are parted by an empty line. |
| `status` | `ResponseStatus` | `"complete"` |  |

It also takes the props of `Omit<React.ComponentProps<"div">, "children">`.

## Types

The same file exports them.

### ResponseStatus

`"streaming" | "complete" | "error"`
