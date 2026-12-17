# Edit approval

Review one proposed edit, decide once, then show only the matching tool result.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/edit-approval`, or `npx create-bodyshell add edit-approval` in a project made by create-bodyshell
- **Import:** `import { EditApproval } from "@/components/ui/bodyshell/edit-approval"`
- **Brings along:** `button`, `collapsible`, `thinking-loader`, `file-diff`, `badge`, `tool-approval`, `tool-call`

## Example

```tsx
<EditApproval
  title={labels.question}
  request={request}
  expired={sample.expired}
  risk="medium"
  result={result}
  onDecision={answer}
  labels={{ ...t.ui.editApproval, approval: t.ui.approval, diff: t.ui.diff, call: t.ui.toolCall }}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L893), where it builds and runs; the names it uses without defining them come from that page.

## EditApproval

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `request` | `EditRequest` | required | Supply a new call ID for every retry. Keep each request immutable. |
| `title` | `string` | required |  |
| `risk` | `ApprovalRisk` | required |  |
| `expired` | `boolean` |  |  |
| `result` | `EditResult \| undefined` |  | Report what actually changed, including an empty list if no file changed. |
| `onDecision` | `(request: EditRequest, choice: EditChoice) => void` | required |  |
| `labels` | `{ readonly scope: string; readonly proposed: string; readonly applied: string; readonly n…` | required |  |

## Types

The same file exports them.

### EditRequest

| Field | Type | Description |
| --- | --- | --- |
| `conversationId` | `string` |  |
| `branchId` | `string` |  |
| `runId` | `string` |  |
| `callId` | `string` |  |
| `tool` | `string` |  |
| `scope` | `string` |  |
| `proposed` | `EditFile[]` |  |

### EditResult

| Field | Type | Description |
| --- | --- | --- |
| `request` | `EditRequest` |  |
| `applied` | `EditFile[]` |  |
| `error?` | `string` |  |

### EditChoice

`"approved" | "denied" | "cancelled"`

### EditFile

| Field | Type | Description |
| --- | --- | --- |
| `file` | `string` |  |
| `lines` | `DiffLine[]` |  |

## Texts

Its `labels` property takes `scope`, `proposed`, `applied`, `noChanges`, `cancel`, `cancelled`, `expired`, `approval`, `diff`, `call`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
