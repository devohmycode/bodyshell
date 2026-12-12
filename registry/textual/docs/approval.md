# Approval

An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny (y, a, n), in the warning colour (the danger colour for a high risk).

## Installing

```bash
npx create-bodyshell add approval                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/approval.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/approval.py`
- the components it uses: [agent-model](agent-model.md)
- 13 texts in `src/{snake}/locales/en.toml`
- 13 texts in `src/{snake}/locales/fr.toml`
- `from .approval import Approval` in `src/{snake}/agents/__init__.py`
- `"Approval",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- approval */` in `src/{snake}/agents/agents.tcss`
- `Approval {` in `src/{snake}/agents/agents.tcss`
- `width: 1fr;` in `src/{snake}/agents/agents.tcss`
- `height: 4;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
