# Conversation

The conversation: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below; Enter folds and unfolds the selected block.

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/conversation.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/conversation.py`
- the components it uses: [message](message.md)
- 10 texts in `src/{snake}/locales/en.toml`
- 10 texts in `src/{snake}/locales/fr.toml`
- `from .conversation import Conversation` in `src/{snake}/agents/__init__.py`
- `"Conversation",` in `src/{snake}/agents/__init__.py`
- its rules in `src/{snake}/agents/agents.tcss`:
  ```css
  /* ---------------------------------------------------------------- conversation */
  Conversation {
      height: 1fr;
      background: $background;
      scrollbar-size-vertical: 1;
      &:focus {
          background-tint: $background 0%;
      }
  }

  Conversation > .new-mark {
      dock: bottom;
      display: none;
      width: 100%;
      height: 1;
      text-align: right;
      background: $background;
  }
  ```

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
