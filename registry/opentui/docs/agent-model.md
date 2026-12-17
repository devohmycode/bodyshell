# Agent model

What the agent components share: the conversation as plain data and applyEvent, the pure function that applies an event to it, the AgentSource a real agent implements and the session that joins it to the conversation on the renderer's clock, and the marks, lines and numbers the components draw with.

## Installing

```bash
npx create-bodyshell add agent-model                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/agent-model.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/events.ts`
- `src/agent/lines.ts`
- `src/agent/marks.ts`
- `src/agent/reveal.tsx`
- `src/agent/session.tsx`
- `src/agent/source.ts`
- 3 texts in `src/i18n/en.ts`
- 3 texts in `src/i18n/fr.ts`

## Example

From `src/pages/agent.tsx`, line 40:

```tsx
const commands = useContext(AgentCommands);
const session = useAgentSession();
const c = session.conversation;
const busy = isBusy(c);
```
