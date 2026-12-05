# Tool approval

An agent asks before it acts: what it wants to do, with which tool and which values, and three answers: once, always, no. Answered, the card folds to one line that stays in the conversation. After the Tool Approval of beUI (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/tool-approval`, or `npx create-bodyshell add tool-approval` in a project made by create-bodyshell
- **Import:** `import { ToolApproval } from "@/components/ui/bodyshell/tool-approval"`
- **Brings along:** `badge`, `button`, `collapsible`

## Example

```tsx
<ToolApproval
  tool="run_command"
  title="Run the type check"
  description="The agent wants to run a command in the project folder."
  parameters={[
    { label: "Command", value: "npm run typecheck" },
    { label: "Folder", value: "~/projects/bodyshell" },
  ]}
  risk="low"
  status={approval}
  onApprove={() => setApproval("approved")}
  onAlwaysAllow={() => setApproval("approved")}
  onDeny={() => setApproval("denied")}
  labels={approvalLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L500), where it builds and runs; the names it uses without defining them come from that page.

## ToolApproval

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tool` | `string` | required | The tool's name, as the model calls it. |
| `title` | `string` | required | What the agent wants to do, in plain words. |
| `description` | `React.ReactNode` |  |  |
| `parameters` | `ReadonlyArray<ApprovalParameter>` | `[]` | The values the tool would be called with, under "details". |
| `risk` | `ApprovalRisk` |  |  |
| `status` | `ApprovalStatus` | `"pending"` |  |
| `onApprove` | `() => void` | required |  |
| `onAlwaysAllow` | `() => void` |  | Without it, there is no "always allow". |
| `onDeny` | `() => void` | required |  |
| `labels` | `ToolApprovalLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ApprovalParameter

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `value` | `React.ReactNode` |  |

### ApprovalRisk

`"low" | "medium" | "high"`

### ApprovalStatus

`"pending" | "approved" | "denied"`

### ToolApprovalLabels

| Field | Type | Description |
| --- | --- | --- |
| `approve` | `string` |  |
| `always` | `string` |  |
| `deny` | `string` |  |
| `details` | `string` |  |
| `approved` | `string` |  |
| `denied` | `string` |  |
| `risk` | `Readonly<Record<ApprovalRisk, string>>` |  |

## Texts

Its `labels` property takes `approve`, `always`, `deny`, `details`, `approved`, `denied`, `risk`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
