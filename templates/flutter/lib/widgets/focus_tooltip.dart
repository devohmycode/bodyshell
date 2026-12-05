// A short text about a control: Material's `Tooltip`, which shows on hover, made to show on keyboard focus too,
// after the same short delay, and to hide with Escape.

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// A [Tooltip] for [child] that also shows while the keyboard is on it, after [delay], and hides with Escape.
///
/// For a button that is only an icon, the `tooltip` of `IconButton` gives it its accessible name; this widget is
/// for the other controls.
class FocusTooltip extends StatefulWidget {
  const FocusTooltip({
    super.key,
    required this.message,
    required this.child,
    this.delay = const Duration(milliseconds: 500),
  });

  final String message;
  final Widget child;
  final Duration delay;

  @override
  State<FocusTooltip> createState() => _FocusTooltipState();
}

class _FocusTooltipState extends State<FocusTooltip> {
  final GlobalKey<TooltipState> _tooltip = GlobalKey<TooltipState>();
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _onFocusChange(bool focused) {
    _timer?.cancel();
    // The keyboard brings the focus; a click does too, but the pointer already shows the tooltip.
    if (focused && FocusManager.instance.highlightMode == FocusHighlightMode.traditional) {
      _timer = Timer(widget.delay, () => _tooltip.currentState?.ensureTooltipVisible());
    } else if (!focused) {
      Tooltip.dismissAllToolTips();
    }
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyDownEvent && event.logicalKey == LogicalKeyboardKey.escape) {
      _timer?.cancel();
      if (Tooltip.dismissAllToolTips()) return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    return Focus(
      // Not a stop of its own: it hears the focus of the control inside.
      canRequestFocus: false,
      skipTraversal: true,
      onFocusChange: _onFocusChange,
      onKeyEvent: _onKey,
      child: Tooltip(key: _tooltip, message: widget.message, waitDuration: widget.delay, child: widget.child),
    );
  }
}
