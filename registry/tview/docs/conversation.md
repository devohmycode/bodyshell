# Conversation

The conversation (ConversationView), a tview primitive: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below; Enter, Space or a click folds a block, and a click on a choice answers an approval.

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/conversation.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/conversation.go`
- `internal/agent/conversation_test.go`
- the components it uses: [approval](approval.md), [message](message.md)
- 2 texts in `internal/i18n/locales/agents.en.json`
- 2 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 46:

```go
p.view = agent.NewConversationView(&p.conv, p.look, p.approval)
```
