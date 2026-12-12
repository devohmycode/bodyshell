# Code block

A code block (CodeView): the name of its language above it, then its lines with their numbers; a line too long for the width is cut with an ellipsis, and nothing scrolls sideways.

## Installing

```bash
npx create-bodyshell add code-block                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/code-block.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/codeblock.go`
- `internal/agent/codeblock_test.go`
- the components it uses: [agent-model](agent-model.md)

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
