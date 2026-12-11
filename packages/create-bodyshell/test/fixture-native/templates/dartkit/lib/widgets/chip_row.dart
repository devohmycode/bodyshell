// A row of chips that can be removed.

import 'package:flutter/material.dart';

import '../theme/app_theme.dart';

/// The chips, in the theme of [buildTheme].
class ChipRow extends StatelessWidget {
  const ChipRow({super.key, required this.labels});

  final List<String> labels;

  @override
  Widget build(BuildContext context) => Wrap(children: [for (final label in labels) Chip(label: Text(label))]);
}
