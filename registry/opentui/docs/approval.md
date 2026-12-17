# Approval

Approval: a card where the agent asks before a tool runs: the tool, what it would touch, the risk (low, medium, high) and three choices, Allow once, Always allow and Deny.

## Installing

```bash
npx create-bodyshell add approval                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/approval.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/approval.tsx`
- the components it uses: [agent-model](agent-model.md)
- 7 texts in `src/i18n/en.ts`
- 7 texts in `src/i18n/fr.ts`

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
