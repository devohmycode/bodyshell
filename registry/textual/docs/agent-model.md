# Agent model

What the agent components share: the conversation as plain data and apply, the pure function that applies an event to it, the AgentSource a real agent implements and the session that joins it to the conversation on a clock, and the marks, lines and numbers the components draw with.

## Installing

```bash
npx create-bodyshell add agent-model                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/agent-model.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/__init__.py`
- `src/{snake}/agents/agents.tcss`
- `src/{snake}/agents/clock.py`
- `src/{snake}/agents/events.py`
- `src/{snake}/agents/marks.py`
- `src/{snake}/agents/session.py`
- 1 text in `src/{snake}/locales/en.toml`
- 1 text in `src/{snake}/locales/fr.toml`

## Example

From `src/bodyshell/pages/agent.py`, line 54:

```python
clock = type(self).CLOCK(self.app)
session = AgentSession(type(self).SOURCE(clock), clock)
```
