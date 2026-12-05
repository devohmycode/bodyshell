# Message branches

A reply that was asked again has several versions: two arrows step through them, around the place of the one in view ("2 / 3"). Nothing is drawn while there is a single version. After the Message branches of assistant-ui (MIT) and the Branch of AI Elements (Apache-2.0).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/message-branches`, or `npx create-bodyshell add message-branches` in a project made by create-bodyshell
- **Import:** `import { MessageBranches } from "@/components/ui/bodyshell/message-branches"`
- **Brings along:** `button`

## Example

```tsx
<MessageBranches
  index={version}
  count={VERSIONS.length}
  onIndexChange={setVersion}
  labels={branchLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L204), where it builds and runs; the names it uses without defining them come from that page.

## MessageBranches

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `index` | `number` | required | The version in view, counted from 0. |
| `count` | `number` | required |  |
| `onIndexChange` | `(index: number) => void` | required |  |
| `labels` | `MessageBranchesLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### MessageBranchesLabels

| Field | Type | Description |
| --- | --- | --- |
| `previous` | `string` |  |
| `next` | `string` |  |
| `position` | `(current: number, total: number) => string` | Where the reader is, in a sentence: "Version 2 sur 3". |

## Texts

Its `labels` property takes `previous`, `next`, `position`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
