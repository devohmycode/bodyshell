# Tool call

Tool call: one line with the mark of its state, the tool's name, a summary of its arguments and, on the right, the answer its approval got and its duration.

## Installing

```bash
npx create-bodyshell add tool-call                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/tool-call.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/tool-call.tsx`
- the components it uses: [agent-model](agent-model.md), [code-block](code-block.md), [diff](diff.md)
- 3 texts in `src/i18n/en.ts`
- 3 texts in `src/i18n/fr.ts`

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
