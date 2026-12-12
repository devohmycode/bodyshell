# Status line

The status line under the composer (StatusLine): the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing.

## Installing

```bash
npx create-bodyshell add status-line                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/status-line.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/agent/statusline.go`
- `internal/agent/statusline_test.go`
- the components it uses: [agent-model](agent-model.md)
- 7 texts in `internal/i18n/locales/agents.en.json`
- 7 texts in `internal/i18n/locales/agents.fr.json`

## Example

From `internal/ui/agent.go`, line 365:

```go
status := "  " + agent.StatusLine(l, p.source.Model(), p.conv, width-2)
```
