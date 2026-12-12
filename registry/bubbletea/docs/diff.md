# Diff

A change to a file (DiffView): its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours.

## Installing

```bash
npx create-bodyshell add diff                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/diff.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/diff.go`
- `internal/agent/diff_test.go`
- the components it uses: [agent-model](agent-model.md)

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
