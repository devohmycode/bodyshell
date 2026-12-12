# Composer

The composer, tview's TextArea in the app's look (Composer): the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one line that grows to five, then scrolls; Enter sends, Ctrl+J adds a line, and it takes no text while the agent answers.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/composer.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/composer.go`
- `internal/agent/composer_test.go`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `internal/i18n/locales/agents.en.json`
- 2 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 49:

```go
p.composer = agent.NewComposer(p.look, func() agent.State { return p.conv.State }, p.send)
```
