# Message

Message: one turn, who speaks on its own line (You, Assistant), then its blocks in the order they came, indented by two columns: text and code, reasoning, the plan, tool calls and their approvals.

## Installing

```bash
npx create-bodyshell add message                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/message.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/message.tsx`
- the components it uses: [agent-model](agent-model.md), [approval](approval.md), [code-block](code-block.md), [plan](plan.md), [reasoning](reasoning.md), [streaming](streaming.md), [tool-call](tool-call.md)
- 4 texts in `src/i18n/en.ts`
- 4 texts in `src/i18n/fr.ts`

## Example

From `src/pages/agent.tsx`, line 124:

```tsx
<Conversation
  actions={commands?.conversation}
  conversation={c}
  width={textWidth}
  height={Math.max(1, textHeight - rows - 2)}
  now={session.now}
  open={session.open}
  onToggle={session.toggle}
  focused={isFocused(1)}
  scrolling={isFocused(0) || isFocused(1)}
  approvalFocused={isFocused(2)}
  onAnswer={session.answer}
/>
```
