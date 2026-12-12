# Status line

Status line: the model's name, the context used over its limit with a percentage, and what the agent is doing. The meter turns to the warning colour from 80 % and to danger from 95 %.

## Installing

```bash
npx create-bodyshell add status-line                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/status-line.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/status-line.tsx`
- the components it uses: [agent-model](agent-model.md)
- 8 texts in `src/i18n/en.ts`
- 8 texts in `src/i18n/fr.ts`

## Example

From `src/pages/agent.tsx`, line 139:

```tsx
<StatusLine model={session.model} usage={c.usage} status={c.status} />
```
