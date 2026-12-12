# Tool call

A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code).

## Installing

```bash
npx create-bodyshell add tool-call                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/tool-call.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Components/ToolCall.cs`
- the components it uses: [agent-model](agent-model.md), [code-block](code-block.md), [diff](diff.md)
- 3 texts in `Locales/agents.en.json`
- 3 texts in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 33:

```csharp
_conversation = Append(new Conversation(Theme));
```
