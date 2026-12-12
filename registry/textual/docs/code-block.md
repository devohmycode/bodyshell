# Code block

A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways.

## Installing

```bash
npx create-bodyshell add code-block                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/code-block.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/code_block.py`
- the components it uses: [agent-model](agent-model.md)
- `from .code_block import CodeBlock` in `src/{snake}/agents/__init__.py`
- `"CodeBlock",` in `src/{snake}/agents/__init__.py`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
