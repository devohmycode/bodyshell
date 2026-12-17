# Conversation

Conversation: the turns in OpenTUI's scroll box, which follows the latest line while the reader is at the bottom and marks "↓ new" when something arrives below; with the focus, ↑↓ choose a block that folds and Enter or Space folds or unfolds it.

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/conversation.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/conversation.tsx`
- the components it uses: [agent-model](agent-model.md), [message](message.md)
- 1 text in `src/i18n/en.ts`
- 1 text in `src/i18n/fr.ts`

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
