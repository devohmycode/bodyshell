# Approval

An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk).

## Installing

```bash
npx create-bodyshell add approval                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/approval.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/Approval.cs`
- the components it uses: [agent-model](agent-model.md)
- 7 texts in `Locales/agents.en.json`
- 7 texts in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
