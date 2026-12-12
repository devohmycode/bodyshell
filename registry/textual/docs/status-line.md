# Status line

The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing.

## Installing

```bash
npx create-bodyshell add status-line                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/status-line.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/status_line.py`
- the components it uses: [agent-model](agent-model.md)
- 8 texts in `src/{snake}/locales/en.toml`
- 8 texts in `src/{snake}/locales/fr.toml`
- `from .status_line import StatusLine` in `src/{snake}/agents/__init__.py`
- `"StatusLine",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- status line */` in `src/{snake}/agents/agents.tcss`
- `StatusLine {` in `src/{snake}/agents/agents.tcss`
- `height: 1;` in `src/{snake}/agents/agents.tcss`
- `padding-left: 2;` in `src/{snake}/agents/agents.tcss`
- `color: $text-muted;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 93:

```python
self.query_one(StatusLine).show(session.source.model, chat.used, chat.limit, chat.status)
```
