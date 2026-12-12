# Tool call

A tool call (ToolCallView): one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval.

## Installing

```bash
npx create-bodyshell add tool-call                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/tool-call.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/toolcall.go`
- `internal/agent/toolcall_test.go`
- the components it uses: [approval](approval.md), [code-block](code-block.md), [diff](diff.md)
- 4 texts in `internal/i18n/locales/agents.en.json`
- 4 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 369:

```go
lines, _ := p.view.Lines(l, p.conv, width, p.selection())
p.width, p.convHeight, p.total = width, convHeight, len(lines)

out := p.view.Window(l, lines, width, convHeight)
```
