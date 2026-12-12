# Plan

The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

## Installing

```bash
npx create-bodyshell add plan                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/plan.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/plan.py`
- the components it uses: [agent-model](agent-model.md)
- 1 text in `src/{snake}/locales/en.toml`
- 1 text in `src/{snake}/locales/fr.toml`
- `from .plan import Plan` in `src/{snake}/agents/__init__.py`
- `"Plan",` in `src/{snake}/agents/__init__.py`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
