# Plan

The plan (PlanView): the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

## Installing

```bash
npx create-bodyshell add plan                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/plan.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/plan.go`
- `internal/agent/plan_test.go`
- the components it uses: [agent-model](agent-model.md)
- 1 text in `internal/i18n/locales/agents.en.json`
- 1 text in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
