"""A line of text to type."""

from __future__ import annotations

from typing import ClassVar

from textual.widgets import Input

from .hints import Hints


class TextField(Input):
    """A line of text to type. Every printable key goes into the field, so `q` and the digits do not act there."""

    HINTS: ClassVar[Hints] = (("enter", "hint.submit"),)
