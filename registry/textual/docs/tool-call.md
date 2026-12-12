# Tool call

A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval.

## Installing

```bash
npx create-bodyshell add tool-call                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/tool-call.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/tool_call.py`
- the components it uses: [approval](approval.md), [code-block](code-block.md), [diff](diff.md)
- 4 texts in `src/{snake}/locales/en.toml`
- 4 texts in `src/{snake}/locales/fr.toml`
- `from .tool_call import ToolCall` in `src/{snake}/agents/__init__.py`
- `"ToolCall",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- tool call */` in `src/{snake}/agents/agents.tcss`
- `ToolCall {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `ToolCall > .tool-details {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `padding-left: 4;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
