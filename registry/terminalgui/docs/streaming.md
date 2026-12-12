# Streaming text

Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes.

## Installing

```bash
npx create-bodyshell add streaming                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/streaming.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/StreamingText.cs`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
