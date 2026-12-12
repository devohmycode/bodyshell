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
- its rules in `src/{snake}/agents/agents.tcss`:
  ```css
  /* ---------------------------------------------------------------- composer */
  Composer {
      height: auto;
  }

  Composer > .composer-mark {
      width: 2;
      height: 1;
      color: $accent;
      text-style: bold;
  }

  ComposerInput {
      width: 1fr;
      height: auto;
      max-height: 5;
      border: none;
      padding: 0;
      background: $background;
      &:focus {
          border: none;
          background-tint: $background 0%;
      }
  }

  ComposerInput .text-area--placeholder {
      color: $text-muted;
  }
  ```

## Example

From `src/bodyshell/pages/agent.py`, line 90:

```python
self.query_one(Composer).set_state(chat.busy, chat.asking() is not None)
```
