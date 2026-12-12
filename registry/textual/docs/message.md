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
- its rules in `src/{snake}/agents/agents.tcss`:
  ```css
  /* ---------------------------------------------------------------- message */
  Message {
      height: auto;
      margin-bottom: 1;
  }

  Message > .message-who {
      height: 1;
      text-style: bold;
  }

  Message.-user > .message-who {
      color: $accent;
      text-style: none;
  }

  Message > .message-blocks {
      height: auto;
      padding-left: 2;
  }

  Message CodeBlock {
      padding-left: 2;
  }

  Note {
      height: auto;
      color: $text-muted;
      &.-error {
          color: $danger;
      }
  }
  ```

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
