# Code block

A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways.

## Installing

```bash
npx create-bodyshell add code-block                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/code-block.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/CodeBlock.cs`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
