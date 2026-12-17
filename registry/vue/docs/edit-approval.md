# Edit approval

Review one proposed edit, decide once, then show only the matching tool result.

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/edit-approval`, or `npx create-bodyshell add edit-approval` in a project made by create-bodyshell
- **Import:** `import EditApproval from '@/components/ui/bodyshell/EditApproval.vue'`
- **Brings along:** `button`, `file-diff`, `badge`, `tool-approval`, `tool-call`

## Example

```vue
<EditApproval
  :title="t('gallery.agents.edit.question')"
  :request="request"
  :expired="sample.expired"
  risk="medium"
  :result="result"
  @decision="answer"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L319), where it builds and runs; the names it uses without defining them come from that page.

## EditApproval

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `request` | `EditRequest` | required | Supply a new call ID for every retry. Keep each request immutable. |
| `title` | `string` | required |  |
| `risk` | `ApprovalRisk` | required |  |
| `expired` | `boolean` |  |  |
| `result` | `EditResult` |  | Report what actually changed, including an empty list if no file changed. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `decision` | `request: EditRequest, choice: EditChoice` |  |

## Types

The same file exports them.

### EditFile

| Field | Type | Description |
| --- | --- | --- |
| `file` | `string` |  |
| `lines` | `DiffLine[]` |  |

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

### EditChoice

`'approved' | 'denied' | 'cancelled'`

### EditResult

| Field | Type | Description |
| --- | --- | --- |
| `request` | `EditRequest` |  |
| `applied` | `EditFile[]` |  |
| `error?` | `string` |  |

## Texts

It reads the vue-i18n keys `agents.approval.allowed`, `agents.approval.denied`, `agents.editApproval.applied`, `agents.editApproval.cancel`, `agents.editApproval.cancelled`, `agents.editApproval.expired`, `agents.editApproval.noChanges`, `agents.editApproval.proposed`, `agents.editApproval.scope`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
