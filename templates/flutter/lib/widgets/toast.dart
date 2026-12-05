// A notification that goes away by itself: Material's `SnackBar`, with an icon in the colour of its kind (info,
// success, warning, error) and an optional action. It stays while the pointer is on it, never takes the keyboard
// focus, and is announced to assistive technology (the snack bar is a live region).

import 'dart:async';

import 'package:flutter/material.dart';

import '../theme/app_theme.dart';

/// The kinds of toast.
enum ToastKind { info, success, warning, error }

/// The colour and the icon of each kind of toast, in [theme]. A snack bar stands on `inverseSurface`, so the
/// colours are those of the other brightness.
(Color, IconData) toastLook(ThemeData theme, ToastKind kind) {
  final scheme = theme.colorScheme;
  final inverse = theme.brightness == Brightness.light ? StatusColors.dark : StatusColors.light;
  return switch (kind) {
    ToastKind.info => (scheme.inversePrimary, Icons.info_outline),
    ToastKind.success => (inverse.success, Icons.check_circle_outline),
    ToastKind.warning => (inverse.warning, Icons.warning_amber_outlined),
    ToastKind.error => (scheme.errorContainer, Icons.error_outline),
  };
}

/// Shows a toast at the bottom of the window, after the one shown now if there is one.
///
/// It goes after [duration], or later while the pointer stays on it. [actionLabel] and [onAction] add a button
/// that acts and closes it; with assistive technology on, a toast with an action stays until it is closed.
ScaffoldFeatureController<SnackBar, SnackBarClosedReason> showToast(
  BuildContext context, {
  required String message,
  ToastKind kind = ToastKind.info,
  String? actionLabel,
  VoidCallback? onAction,
  Duration duration = const Duration(seconds: 4),
}) {
  return ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      behavior: SnackBarBehavior.floating,
      // 400 pixels wide, or the width of a narrow window less its margins.
      width: MediaQuery.sizeOf(context).width >= 432 ? 400 : null,
      // The toast closes itself (_ToastContent), so that the pointer can hold it.
      persist: true,
      content: _ToastContent(
        message: message,
        kind: kind,
        actionLabel: actionLabel,
        onAction: onAction,
        duration: duration,
      ),
    ),
  );
}

class _ToastContent extends StatefulWidget {
  const _ToastContent({
    required this.message,
    required this.kind,
    required this.actionLabel,
    required this.onAction,
    required this.duration,
  });

  final String message;
  final ToastKind kind;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Duration duration;

  @override
  State<_ToastContent> createState() => _ToastContentState();
}

class _ToastContentState extends State<_ToastContent> {
  Timer? _timer;

  // The content is built when the toast shows: its time starts then.
  @override
  void initState() {
    super.initState();
    _wait();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _wait() {
    _timer?.cancel();
    _timer = Timer(widget.duration, () {
      if (!mounted) return;
      final hasAction = widget.actionLabel != null && widget.onAction != null;
      if (hasAction && MediaQuery.accessibleNavigationOf(context)) return;
      ScaffoldMessenger.of(context).hideCurrentSnackBar(reason: SnackBarClosedReason.timeout);
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final (color, icon) = toastLook(theme, widget.kind);
    return MouseRegion(
      onEnter: (_) => _timer?.cancel(),
      onExit: (_) => _wait(),
      child: Row(
        children: [
          Icon(icon, color: color),
          const SizedBox(width: 12),
          Expanded(child: Text(widget.message)),
          if (widget.actionLabel != null && widget.onAction != null)
            TextButton(
              style: TextButton.styleFrom(foregroundColor: theme.colorScheme.inversePrimary),
              onPressed: () {
                widget.onAction!();
                ScaffoldMessenger.of(context).hideCurrentSnackBar(reason: SnackBarClosedReason.action);
              },
              child: Text(widget.actionLabel!),
            ),
        ],
      ),
    );
  }
}
