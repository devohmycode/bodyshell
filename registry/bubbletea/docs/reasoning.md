# Reasoning

The reasoning (ReasoningView): `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text.

## Installing

```bash
npx create-bodyshell add reasoning                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/reasoning.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/reasoning.go`
- `internal/agent/reasoning_test.go`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `internal/i18n/locales/agents.en.json`
- 2 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
