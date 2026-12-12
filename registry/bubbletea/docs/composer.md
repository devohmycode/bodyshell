# Composer

The composer, on Bubbles' textarea (Composer): the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one line that grows to five, then scrolls; Ctrl+J adds a line, and the page sends the message on Enter.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/composer.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/composer.go`
- `internal/agent/composer_test.go`
- the components it uses: [agent-model](agent-model.md)
- the Go module `charm.land/bubbles/v2` v2.2.2

## Example

From `internal/ui/agent.go`, line 362:

```go
field := p.composer.View(l, width, placeholder)
```
