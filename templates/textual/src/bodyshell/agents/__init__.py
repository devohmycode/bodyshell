"""The Agent page's parts (module `agents`): eleven components, the events and `apply`, the demo and its clock.

| Component | Class | File |
| --- | --- | --- |
| Conversation | `Conversation` | `conversation.py` |
| Message | `Message` | `message.py` |
| Streaming text | `StreamingText` | `streaming_text.py` |
| Reasoning | `Reasoning` | `reasoning.py` |
| Tool call | `ToolCall` | `tool_call.py` |
| Approval | `Approval` | `approval.py` |
| Plan | `Plan` | `plan.py` |
| Diff | `Diff` | `diff.py` |
| Code block | `CodeBlock` | `code_block.py` |
| Composer | `Composer` | `composer.py` |
| Status line | `StatusLine` | `status_line.py` |

No component calls a model: each draws the state it is given. `events.py` holds the conversation as data and the
events that change it; `session.py` joins an agent (`AgentSource`) to them; `demo.py` is the agent the template
ships, a script played on a clock (`clock.py`). Their look is `agents.tcss`.
"""

from pathlib import Path

from .approval import Approval
from .code_block import CodeBlock
from .composer import Composer
from .conversation import Conversation
from .diff import Diff
from .message import Message
from .plan import Plan
from .reasoning import Reasoning
from .status_line import StatusLine
from .streaming_text import StreamingText
from .tool_call import ToolCall

STYLESHEET = Path(__file__).with_name("agents.tcss")
"""The components' styles, which the app loads after the base components'."""

__all__ = [
    "STYLESHEET",
    "Approval",
    "CodeBlock",
    "Composer",
    "Conversation",
    "Diff",
    "Message",
    "Plan",
    "Reasoning",
    "StatusLine",
    "StreamingText",
    "ToolCall",
]
