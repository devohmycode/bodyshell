# Agent demo

An AgentSource that plays a sample exchange from a script on the clock (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only.

## Installing

```bash
npx create-bodyshell add agent-demo                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/agent-demo.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/demo.py`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/bodyshell/pages/agent.py`, line 38:

```python
SOURCE: ClassVar[Callable[[Clock], AgentSource]] = DemoAgent
```
