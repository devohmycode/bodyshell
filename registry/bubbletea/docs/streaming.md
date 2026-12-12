# Streaming text

Streaming text (StreamingView): an answer that arrives in pieces, wrapped at the width, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block.

## Installing

```bash
npx create-bodyshell add streaming                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/streaming.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/streaming.go`
- `internal/agent/streaming_test.go`
- the components it uses: [code-block](code-block.md)

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
