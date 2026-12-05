"""The command: `bodyshell` (declared in pyproject.toml), or `python -m bodyshell`."""

from __future__ import annotations

import os
import sys

from .terminal import colour_depth


def main() -> int:
    # Textual picks its colour system when it is imported: tell it the depth of docs/tui-shell.md first.
    depth = colour_depth(os.environ)
    os.environ.setdefault("TEXTUAL_COLOR_SYSTEM", depth.textual)

    from .app import ShellApp

    ShellApp(depth=depth).run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
