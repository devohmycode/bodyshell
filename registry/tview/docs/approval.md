# Approval

An approval: the card where the agent asks before a tool runs (ApprovalView), with the tool in its title, the risk, what the call would touch and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk), and the primitive that takes its keys (Approval).

## Installing

```bash
npx create-bodyshell add approval                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/approval.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/approval.go`
- `internal/agent/approval_test.go`
- the components it uses: [agent-model](agent-model.md)
- 7 texts in `internal/i18n/locales/agents.en.json`
- 7 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 43:

```go
p.approval = agent.NewApproval(p.answer)
```
