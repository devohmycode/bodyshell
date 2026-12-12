# Composer

The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added, and ↑ in an empty composer brings back the last message sent.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/composer.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/Composer.cs`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 37:

```csharp
_composer = Append(new Composer(Theme, I18n.T("agent.placeholder")) { Draft = _session.Draft });
```
