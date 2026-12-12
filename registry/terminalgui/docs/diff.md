# Diff

A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours.

## Installing

```bash
npx create-bodyshell add diff                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/diff.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/Diff.cs`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
