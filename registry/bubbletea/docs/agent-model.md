# Agent model

What the agent components share: the conversation as plain data and Apply, the pure function that applies an event to it, the Source a real agent implements, the clocks (a manual one for tests), and the Look the components draw with: the theme, the texts and the time, with the state marks.

## Installing

```bash
npx create-bodyshell add agent-model                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/agent-model.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/agent.go`
- `internal/agent/clock.go`
- `internal/agent/events.go`
- `internal/agent/events_test.go`
- `internal/agent/helpers_test.go`
- `internal/agent/look.go`
- `internal/agent/source.go`

## Example

From `internal/ui/agent.go`, line 315:

```go
p.conv = agent.Apply(p.conv, e, p.clock.Now())
```
