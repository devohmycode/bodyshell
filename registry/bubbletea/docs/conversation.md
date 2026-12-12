# Conversation

The conversation (ConversationView): the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below.

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/conversation.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/conversation.go`
- `internal/agent/conversation_test.go`
- the components it uses: [message](message.md)
- 2 texts in `internal/i18n/locales/agents.en.json`
- 2 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
