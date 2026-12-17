# Streaming text

Streaming text: text that arrives in pieces, with a ▍ mark at its end while it comes. It wraps at the width of its box.

## Installing

```bash
npx create-bodyshell add streaming                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/streaming.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/streaming-text.tsx`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/pages/agent.tsx`, line 122:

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
