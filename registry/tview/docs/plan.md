# Plan

The plan (PlanView): the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

## Installing

```bash
npx create-bodyshell add plan                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/plan.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/plan.go`
- `internal/agent/plan_test.go`
- the components it uses: [agent-model](agent-model.md)
- 1 text in `internal/i18n/locales/agents.en.json`
- 1 text in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 46:

```go
p.view = agent.NewConversationView(&p.conv, p.look, p.approval)
```
