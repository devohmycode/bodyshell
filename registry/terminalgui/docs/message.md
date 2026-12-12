# Message

A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text, code, reasoning, plan, tool calls, an approval, a note), indented by two columns.

## Installing

```bash
npx create-bodyshell add message                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/message.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/Message.cs`
- the components it uses: [approval](approval.md), [code-block](code-block.md), [plan](plan.md), [reasoning](reasoning.md), [streaming](streaming.md), [tool-call](tool-call.md)
- 4 texts in `Locales/agents.en.json`
- 4 texts in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
