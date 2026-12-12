# Agent demo

An IAgentSource that plays a sample exchange from a script (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only.

## Installing

```bash
npx create-bodyshell add agent-demo                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/agent-demo.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Agents/Demo.cs`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/Bodyshell/Pages/AgentPage.cs`, line 60:

```csharp
/// <summary>The session of the app: the conversation, and the agent that answers (the demo, on the app's timers).</summary>
public static AgentSession SessionOf(AppShell shell) => Sessions.GetValue(shell, owner =>
{
    AppClock clock = new(() => owner.App);
    return new AgentSession(new DemoAgent(clock), clock);
});
```
