# Reasoning

Reasoning: "Thinking… 3 s" and the thought as it grows while the model thinks, then folded as "▸ Thought for 4 s"; unfolded ("▾"), its text. The conversation unfolds it with Enter or Space.

## Installing

```bash
npx create-bodyshell add reasoning                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/reasoning.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/reasoning.tsx`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `src/i18n/en.ts`
- 2 texts in `src/i18n/fr.ts`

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
