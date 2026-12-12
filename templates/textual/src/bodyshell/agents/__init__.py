"""The agent components (module `agents`), one module each, and what they share.

No component calls a model: each draws the state it is given. `events.py` holds the conversation as data and the
events that change it (`apply`); `session.py` joins an agent (`AgentSource`) to them on a clock (`clock.py`);
`marks.py` holds what the components draw with; `demo.py` is the agent the template ships, a script played on the
clock. Their look is `agents.tcss`. The README lists the components, with the class of each.
"""

from pathlib import Path

# The components, one module each.
# @bodyshell:if component:approval
from .approval import Approval
# @bodyshell:end
# @bodyshell:if component:code-block
from .code_block import CodeBlock
# @bodyshell:end
# @bodyshell:if component:composer
from .composer import Composer
# @bodyshell:end
# @bodyshell:if component:conversation
from .conversation import Conversation
# @bodyshell:end
# @bodyshell:if component:diff
from .diff import Diff
# @bodyshell:end
# @bodyshell:if component:message
from .message import Message
# @bodyshell:end
# @bodyshell:if component:plan
from .plan import Plan
# @bodyshell:end
# @bodyshell:if component:reasoning
from .reasoning import Reasoning
# @bodyshell:end
# @bodyshell:if component:status-line
from .status_line import StatusLine
# @bodyshell:end
# @bodyshell:if component:streaming
from .streaming_text import StreamingText
# @bodyshell:end
# @bodyshell:if component:tool-call
from .tool_call import ToolCall
# @bodyshell:end

STYLESHEET = Path(__file__).with_name("agents.tcss")
"""The components' styles, which the app loads after the base components'."""

__all__ = [
    "STYLESHEET",
    # @bodyshell:if component:approval
    "Approval",
    # @bodyshell:end
    # @bodyshell:if component:code-block
    "CodeBlock",
    # @bodyshell:end
    # @bodyshell:if component:composer
    "Composer",
    # @bodyshell:end
    # @bodyshell:if component:conversation
    "Conversation",
    # @bodyshell:end
    # @bodyshell:if component:diff
    "Diff",
    # @bodyshell:end
    # @bodyshell:if component:message
    "Message",
    # @bodyshell:end
    # @bodyshell:if component:plan
    "Plan",
    # @bodyshell:end
    # @bodyshell:if component:reasoning
    "Reasoning",
    # @bodyshell:end
    # @bodyshell:if component:status-line
    "StatusLine",
    # @bodyshell:end
    # @bodyshell:if component:streaming
    "StreamingText",
    # @bodyshell:end
    # @bodyshell:if component:tool-call
    "ToolCall",
    # @bodyshell:end
]
