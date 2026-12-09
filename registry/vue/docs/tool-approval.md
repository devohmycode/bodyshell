# Tool approval

An agent asks before it acts: what it wants to do, how risky it is, the tool's arguments under a fold, and the answers once, always and no. Answered, the card folds to one line that stays in the conversation. "Always" shows only with `allowAlways`. After the Tool Approval of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/tool-approval`, or `npx create-bodyshell add tool-approval` in a project made by create-bodyshell
- **Import:** `import ToolApproval from '@/components/ui/bodyshell/ToolApproval.vue'`
- **Brings along:** `badge`, `button`

## Example

```vue
<ToolApproval
  tool="run_command"
  :title="t('gallery.agents.tools.approvalTitle')"
  :description="t('gallery.agents.tools.approvalDescription')"
  :parameters="COMMAND"
  risk="low"
  :status="approval"
  allow-always
  @approve="approval = 'approved'"
  @always="approval = 'approved'"
  @deny="approval = 'denied'"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L194), where it builds and runs; the names it uses without defining them come from that page.

## ToolApproval

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tool` | `string` | required | The tool's name, as the model calls it. |
| `title` | `string` | required | What the agent wants to do, in a sentence. |
| `description` | `string` |  |  |
| `parameters` | `string` |  | The call's arguments, as text; they fold under "Show details". |
| `risk` | `ApprovalRisk` | `'low'` |  |
| `status` | `ApprovalStatus` | `'pending'` |  |
| `allowAlways` | `boolean` |  | Offers to allow the tool for good. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `approve` |  |  |
| `always` |  |  |
| `deny` |  |  |

## Types

The same file exports them.

### ApprovalStatus

`'pending' | 'approved' | 'denied'`

### ApprovalRisk

`'low' | 'medium' | 'high'`

## Texts

It reads the vue-i18n keys `agents.approval.allowed`, `agents.approval.always`, `agents.approval.denied`, `agents.approval.deny`, `agents.approval.details`, `agents.approval.once`, `agents.approval.risk.…`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
