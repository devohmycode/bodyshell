# Agent model

What the agent components share: the conversation as records and Events.Apply, the pure function that applies an event to it, the IAgentSource a real agent implements with the session around it, the clocks, the state marks and the styled lines the components draw.

## Installing

```bash
npx create-bodyshell add agent-model                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/agent-model.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/AgentSession.cs`
- `Agents/Chat.cs`
- `Agents/Clock.cs`
- `Agents/Events.cs`
- `Agents/Lines.cs`
- `Agents/Marks.cs`
- 3 texts in `Locales/agents.en.json`
- 3 texts in `Locales/agents.fr.json`

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 221:

```csharp
Chat chat = _session.Chat;
_conversation.Show(chat, _session.Clock.Now);
_composer.Busy = chat.Busy;
_composer.Notice = chat.Status == AgentStatus.Approval ? I18n.T("agent.waiting", ("ellipsis", Theme.Symbols.Ellipsis)) : null;
_composer.Recall = _session.History.Count > 0 ? _session.History[^1] : null;
_status.Show(_session.Source.Model, chat.Used, chat.Limit, chat.Status);
```
