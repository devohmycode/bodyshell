# Reasoning

The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text.

## Installing

```bash
npx create-bodyshell add reasoning                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/reasoning.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/reasoning.py`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `src/{snake}/locales/en.toml`
- 2 texts in `src/{snake}/locales/fr.toml`
- `from .reasoning import Reasoning` in `src/{snake}/agents/__init__.py`
- `"Reasoning",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- reasoning */` in `src/{snake}/agents/agents.tcss`
- `Reasoning {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Reasoning > .reasoning-text {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `padding-left: 2;` in `src/{snake}/agents/agents.tcss`
- `color: $text-muted;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
