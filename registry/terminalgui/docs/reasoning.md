# Reasoning

The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text.

## Installing

```bash
npx create-bodyshell add reasoning                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/reasoning.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/Reasoning.cs`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `Locales/agents.en.json`
- 2 texts in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
