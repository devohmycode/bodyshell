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

    app = ShellApp(depth=depth)
    app.run()
    # 1 after an unhandled error: Textual gives the terminal back, prints the error, and the shell sees the failure.
    return app.return_code or 0


if __name__ == "__main__":
    sys.exit(main())
