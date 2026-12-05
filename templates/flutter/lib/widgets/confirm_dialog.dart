// A dialog that asks to confirm an action: a title, a message, Cancel and the action. `showConfirmDialog` opens
// it and answers true or false; the keyboard works it as the mouse does.

import 'package:flutter/material.dart';

/// Asks to confirm an action in a dialog. Answers true when it is confirmed, false when it is cancelled or the
/// dialog is dismissed (Escape, a click beside it).
///
/// The Cancel button has the focus when the dialog opens, so that Enter never confirms by accident; Tab moves to
/// the other button. Without [cancelLabel], Cancel takes Material's own text, in the language of the app.
Future<bool> showConfirmDialog(
  BuildContext context, {
  required String title,
  required String message,
  required String confirmLabel,
  String? cancelLabel,
  bool destructive = false,
}) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => ConfirmDialog(
      title: title,
      message: message,
      confirmLabel: confirmLabel,
      cancelLabel: cancelLabel,
      destructive: destructive,
    ),
  );
  return confirmed ?? false;
}

/// The dialog [showConfirmDialog] opens: a title, a message, Cancel and the action. A [destructive] action
/// (deleting) takes the colour of danger.
class ConfirmDialog extends StatelessWidget {
  const ConfirmDialog({
    super.key,
    required this.title,
    required this.message,
    required this.confirmLabel,
    this.cancelLabel,
    this.destructive = false,
  });

  final String title;
  final String message;
  final String confirmLabel;
  final String? cancelLabel;
  final bool destructive;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return AlertDialog(
      title: Text(title),
      content: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 420), child: Text(message)),
      actions: [
        TextButton(
          autofocus: true,
          onPressed: () => Navigator.of(context).pop(false),
          child: Text(cancelLabel ?? MaterialLocalizations.of(context).cancelButtonLabel),
        ),
        FilledButton(
          style: destructive
              ? FilledButton.styleFrom(backgroundColor: scheme.error, foregroundColor: scheme.onError)
              : null,
          onPressed: () => Navigator.of(context).pop(true),
          child: Text(confirmLabel),
        ),
      ],
    );
  }
}
