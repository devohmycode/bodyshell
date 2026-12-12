# Reasoning

The reasoning (ReasoningView): `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text.

## Installing

```bash
npx create-bodyshell add reasoning                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/reasoning.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/reasoning.go`
- `internal/agent/reasoning_test.go`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `internal/i18n/locales/agents.en.json`
- 2 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 46:

```go
p.view = agent.NewConversationView(&p.conv, p.look, p.approval)
```
