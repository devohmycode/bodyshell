"""The command: `bodyshell` (declared in pyproject.toml), or `python -m bodyshell`."""

from __future__ import annotations

import sys


def main() -> int:
    from .app import run

    return run(sys.argv)


if __name__ == "__main__":
    sys.exit(main())
