# Approval

An approval (ApprovalView): a card where the agent asks before a tool runs, with the tool in its title, the risk, what the call would touch and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk).

## Installing

```bash
npx create-bodyshell add approval                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/approval.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/approval.go`
- `internal/agent/approval_test.go`
- the components it uses: [agent-model](agent-model.md)
- 7 texts in `internal/i18n/locales/agents.en.json`
- 7 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
