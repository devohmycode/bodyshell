# Message

A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text and code, reasoning, plan, tool calls), indented by two columns.

## Installing

```bash
npx create-bodyshell add message                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/message.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/message.py`
- the components it uses: [code-block](code-block.md), [plan](plan.md), [reasoning](reasoning.md), [streaming](streaming.md), [tool-call](tool-call.md)
- 2 texts in `src/{snake}/locales/en.toml`
- 2 texts in `src/{snake}/locales/fr.toml`
- `from .message import Message` in `src/{snake}/agents/__init__.py`
- `"Message",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- message */` in `src/{snake}/agents/agents.tcss`
- `Message {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `margin-bottom: 1;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Message > .message-who {` in `src/{snake}/agents/agents.tcss`
- `height: 1;` in `src/{snake}/agents/agents.tcss`
- `text-style: bold;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Message.-user > .message-who {` in `src/{snake}/agents/agents.tcss`
- `color: $accent;` in `src/{snake}/agents/agents.tcss`
- `text-style: none;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Message > .message-blocks {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `padding-left: 2;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Message CodeBlock {` in `src/{snake}/agents/agents.tcss`
- `padding-left: 2;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `Note {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `color: $text-muted;` in `src/{snake}/agents/agents.tcss`
- `&.-error {` in `src/{snake}/agents/agents.tcss`
- `color: $danger;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
