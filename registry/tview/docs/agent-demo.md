# Agent demo

A Source that plays a sample exchange from a script on a clock (Player): reasoning, a plan, three tool calls, one of which asks first, so that a conversation is alive before a real agent is plugged in; its sample is in English only.

## Installing

```bash
npx create-bodyshell add agent-demo                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/agent-demo.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/demo.go`
- `internal/agent/demo_test.go`
- the components it uses: [agent-model](agent-model.md)

## Example

From `internal/ui/agent.go`, line 60:

```go
if source == nil {
	source = agent.NewPlayer(clock)
}
```
