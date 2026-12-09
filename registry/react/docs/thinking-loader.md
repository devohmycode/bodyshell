# Thinking loader

"The model is working", in one line: a spinner and a label under a sweeping light, which walks through phases (Thinking, Searching, …) and settles on a check and the time it took. After the Thinking Loader of affectUI and the loading states of beUI (MIT), in CSS.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/thinking-loader`, or `npx create-bodyshell add thinking-loader` in a project made by create-bodyshell
- **Import:** `import { ShimmerText, ThinkingLoader } from "@/components/ui/bodyshell/thinking-loader"`

## Example

```tsx
<ThinkingLoader phases={texts.phases} loop done={done} labels={thinkingLabels} />
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L377), where it builds and runs; the names it uses without defining them come from that page.

## ShimmerText

It takes the props of `React.ComponentProps<"span">`.

## ThinkingLoader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `phases` | `ReadonlyArray<string>` | required | What it says while it works, one after another. |
| `interval` | `number` | `2200` | Time on each phase, in milliseconds. |
| `phase` | `number` |  | A given phase instead of the timer's, from the stream's events. |
| `loop` | `boolean` | `false` | Starts over after the last phase instead of staying on it. |
| `done` | `boolean` | `false` | Finished: a check, and the label `labels.done` gives. |
| `duration` | `number` |  | Seconds it took, where they are known (a past turn); counted otherwise. |
| `variant` | `"pill" \| "plain"` | `"pill"` | A bordered capsule, or the sign and the label alone, as in a message. |
| `labels` | `{ readonly done: (seconds: number) => string }` | required |  |
| `className` | `string` |  |  |

## Texts

Its `labels` property takes `done`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
