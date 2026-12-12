# Message

A message (MessageView): one turn, the speaker's name on a line of its own, then its blocks in the order they came (text, reasoning, plan, tool calls, a note), two columns in.

## Installing

```bash
npx create-bodyshell add message                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/message.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/message.go`
- `internal/agent/message_test.go`
- the components it uses: [plan](plan.md), [reasoning](reasoning.md), [streaming](streaming.md), [tool-call](tool-call.md)
- 4 texts in `internal/i18n/locales/agents.en.json`
- 4 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
