# Composer

Composer: the field where a message is written, after its prompt mark ">", with a placeholder while it is empty; it grows from one line to five: Enter sends, Ctrl+J or Alt+Enter adds a line, ↑ in an empty composer brings back the last message sent, and a paste goes in whole.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/composer.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/components/composer.tsx`

## Example

From `src/pages/agent.tsx`, line 142:

```tsx
<Composer
  lineBreak={commands?.lineBreak}
  value={session.draft}
  onChange={session.setDraft}
  onSubmit={session.send}
  recall={session.history.at(-1)}
  placeholder={t('agent.placeholder')}
  notice={c.status === 'approval' ? t('agent.waiting', { ellipsis: sym.ellipsis }) : undefined}
  busy={busy}
  focused={isFocused(0)}
  width={textWidth}
/>
```
