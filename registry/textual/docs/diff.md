# Diff

A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours.

## Installing

```bash
npx create-bodyshell add diff                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/diff.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/diff.py`
- the components it uses: [agent-model](agent-model.md)
- `from .diff import Diff` in `src/{snake}/agents/__init__.py`
- `"Diff",` in `src/{snake}/agents/__init__.py`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
