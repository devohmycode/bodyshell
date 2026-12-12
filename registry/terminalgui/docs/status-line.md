# Status line

The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing.

## Installing

```bash
npx create-bodyshell add status-line                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/status-line.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/StatusLine.cs`
- the components it uses: [agent-model](agent-model.md)
- 8 texts in `Locales/agents.en.json`
- 8 texts in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 40:

```csharp
_status = Append(new StatusLine(Theme, _session.Source.Model), indent: 2);
```
