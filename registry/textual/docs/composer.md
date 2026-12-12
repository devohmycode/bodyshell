# Composer

The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added (Ctrl+J), and ↑ in an empty composer brings back the last message sent.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/composer.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/composer.py`
- the components it uses: [agent-model](agent-model.md)
- 13 texts in `src/{snake}/locales/en.toml`
- 13 texts in `src/{snake}/locales/fr.toml`
- `from .composer import Composer` in `src/{snake}/agents/__init__.py`
- `"Composer",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- composer */` in `src/{snake}/agents/agents.tcss`
- `Composer {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Composer > .composer-mark {` in `src/{snake}/agents/agents.tcss`
- `width: 2;` in `src/{snake}/agents/agents.tcss`
- `height: 1;` in `src/{snake}/agents/agents.tcss`
- `color: $accent;` in `src/{snake}/agents/agents.tcss`
- `text-style: bold;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `ComposerInput {` in `src/{snake}/agents/agents.tcss`
- `width: 1fr;` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `max-height: 5;` in `src/{snake}/agents/agents.tcss`
- `border: none;` in `src/{snake}/agents/agents.tcss`
- `padding: 0;` in `src/{snake}/agents/agents.tcss`
- `background: $background;` in `src/{snake}/agents/agents.tcss`
- `&:focus {` in `src/{snake}/agents/agents.tcss`
- `border: none;` in `src/{snake}/agents/agents.tcss`
- `background-tint: $background 0%;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `ComposerInput .text-area--placeholder {` in `src/{snake}/agents/agents.tcss`
- `color: $text-muted;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 90:

```python
self.query_one(Composer).set_state(chat.busy, chat.asking() is not None)
```
