# Streaming text

Streaming text (StreamingView): an answer that arrives in pieces, wrapped at the width, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block.

## Installing

```bash
npx create-bodyshell add streaming                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/streaming.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/streaming.go`
- `internal/agent/streaming_test.go`
- the components it uses: [code-block](code-block.md)

## Example

From `internal/ui/agent.go`, line 46:

```go
p.view = agent.NewConversationView(&p.conv, p.look, p.approval)
```
