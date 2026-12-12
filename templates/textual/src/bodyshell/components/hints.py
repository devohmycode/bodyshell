"""What the components tell the status bar: the keys each one answers, as its `HINTS`."""

from __future__ import annotations

Hints = tuple[tuple[str, str], ...]
"""Keys a control answers, for the status bar: (key, key of its text in the catalogue), `updown`, `leftright` or
`enter` for the key."""
