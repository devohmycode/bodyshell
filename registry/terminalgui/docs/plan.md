# Plan

The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

## Installing

```bash
npx create-bodyshell add plan                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/plan.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/Plan.cs`
- the components it uses: [agent-model](agent-model.md)
- 1 text in `Locales/agents.en.json`
- 1 text in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
