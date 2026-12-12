# Streaming text

Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes.

## Installing

```bash
npx create-bodyshell add streaming                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/streaming.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/agents/streaming_text.py`
- the components it uses: [agent-model](agent-model.md)
- `from .streaming_text import StreamingText` in `src/{snake}/agents/__init__.py`
- `"StreamingText",` in `src/{snake}/agents/__init__.py`
- `/* ---------------------------------------------------------------- streaming text */` in `src/{snake}/agents/agents.tcss`
- `StreamingText {` in `src/{snake}/agents/agents.tcss`
- `height: auto;` in `src/{snake}/agents/agents.tcss`
- `}` in `src/{snake}/agents/agents.tcss`

## Example

From `src/bodyshell/pages/agent.py`, line 86:

```python
conversation = self.query_one(Conversation)
conversation.show(chat, session.clock.now())
```
