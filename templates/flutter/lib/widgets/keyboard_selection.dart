// The keyboard of a list, a row of tabs or the rows of a table: one tab stop for all of it, the arrows, Home and
// End move the selection and never take the focus out, Page Up and Page Down move it by a page in a list or a
// table, typing the first letters of an item goes to it, and Enter opens it. Under it are Material's own controls (`ListTile`, `TabBar`, `DataTable`): the mouse picks
// their items as usual, the keyboard goes through this widget.

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Gives a set of items one tab stop and moves their selection with the keyboard.
///
/// The items under it leave the tab order: Tab reaches this widget once, then the keys act on the selection:
/// - the arrows of [axis] move it by one (Up and Down for a column, Left and Right for a row); the other two
///   arrows do nothing, but keep the focus here, where Flutter would move it to the nearest control that way;
/// - Home and End go to the first and the last item; Page Up and Page Down move by [pageSize], or scroll the page
///   when it is null;
/// - typing the first letters of an item, as [labelOf] gives it, goes to it;
/// - Enter calls [onOpen] with the selected item.
///
/// [builder] draws the items; its `focused` is true while the keyboard is on them, to draw a focus ring.
class KeyboardSelection extends StatefulWidget {
  const KeyboardSelection({
    super.key,
    required this.count,
    required this.selected,
    required this.onSelected,
    required this.builder,
    this.onOpen,
    this.labelOf,
    this.axis = Axis.vertical,
    this.pageSize = 5,
    this.focusNode,
  });

  /// How many items there are.
  final int count;

  /// The selected item, or null when none is.
  final int? selected;

  /// Called with the item the keyboard selects.
  final ValueChanged<int> onSelected;

  /// Called with the selected item when Enter is pressed.
  final ValueChanged<int>? onOpen;

  /// The text of an item, for typing its first letters. Without it, letters do nothing.
  final String Function(int index)? labelOf;

  /// A column of items (Up and Down) or a row (Left and Right).
  final Axis axis;

  /// How far Page Up and Page Down move; when null, they are left to the page, which scrolls (a row of tabs).
  final int? pageSize;

  final FocusNode? focusNode;

  final Widget Function(BuildContext context, bool focused) builder;

  @override
  State<KeyboardSelection> createState() => _KeyboardSelectionState();
}

class _KeyboardSelectionState extends State<KeyboardSelection> {
  /// The arrows [_onKey] leaves alone become Flutter's directional focus on the desktop, which would move the focus
  /// out of the items: as in Flutter's own RadioGroup, the arrows stay inside. On the web, where they scroll the
  /// page instead, they still do.
  final Map<Type, Action<Intent>> _keepFocus = {DirectionalFocusIntent: DoNothingAction()};

  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'KeyboardSelection'));
  bool _focused = false;
  String _typed = '';
  Timer? _typing;

  @override
  void initState() {
    super.initState();
    FocusManager.instance.addHighlightModeListener(_onHighlightMode);
  }

  @override
  void dispose() {
    FocusManager.instance.removeHighlightModeListener(_onHighlightMode);
    _typing?.cancel();
    _ownNode?.dispose();
    super.dispose();
  }

  void _onHighlightMode(FocusHighlightMode mode) => setState(() {});

  void _select(int index) {
    if (widget.count == 0) return;
    widget.onSelected(index.clamp(0, widget.count - 1));
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final current = widget.selected;
    final vertical = widget.axis == Axis.vertical;
    final rightToLeft = Directionality.of(context) == TextDirection.rtl;
    final back = vertical
        ? LogicalKeyboardKey.arrowUp
        : (rightToLeft ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft);
    final forward = vertical
        ? LogicalKeyboardKey.arrowDown
        : (rightToLeft ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight);

    final page = widget.pageSize;
    final int? target = switch (key) {
      _ when key == forward => current == null ? 0 : current + 1,
      _ when key == back => current == null ? 0 : current - 1,
      LogicalKeyboardKey.home => 0,
      LogicalKeyboardKey.end => widget.count - 1,
      LogicalKeyboardKey.pageDown when page != null => (current ?? 0) + page,
      LogicalKeyboardKey.pageUp when page != null => (current ?? 0) - page,
      _ => null,
    };
    if (target != null) {
      _select(target);
      return KeyEventResult.handled;
    }
    if ((key == LogicalKeyboardKey.enter || key == LogicalKeyboardKey.numpadEnter) && current != null) {
      if (widget.onOpen == null) return KeyEventResult.ignored;
      widget.onOpen!(current);
      return KeyEventResult.handled;
    }
    final character = event.character;
    final keyboard = HardwareKeyboard.instance;
    if (widget.labelOf != null &&
        character != null &&
        character.trim().isNotEmpty &&
        !keyboard.isControlPressed &&
        !keyboard.isMetaPressed &&
        !keyboard.isAltPressed) {
      _typeAhead(character.toLowerCase());
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  /// Goes to the next item that starts with the letters typed lately. The same letter typed again goes through
  /// the items that start with it, one after the other.
  void _typeAhead(String character) {
    _typing?.cancel();
    _typing = Timer(const Duration(milliseconds: 800), () => _typed = '');
    _typed += character;
    final sameLetter = _typed.split('').every((letter) => letter == _typed[0]);
    final search = sameLetter ? _typed[0] : _typed;
    final current = widget.selected ?? -1;
    // One letter looks after the selected item; several letters may still match it.
    final from = search.length == 1 ? current + 1 : (current < 0 ? 0 : current);
    for (var step = 0; step < widget.count; step++) {
      final index = (from + step) % widget.count;
      if (widget.labelOf!(index).toLowerCase().startsWith(search)) {
        _select(index);
        return;
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    // The ring shows for the keyboard only, as Material's own focus highlights do.
    final ring = _focused && FocusManager.instance.highlightMode == FocusHighlightMode.traditional;
    return Actions(
      actions: _keepFocus,
      child: Focus(
        focusNode: _node,
        onFocusChange: (focused) => setState(() => _focused = focused),
        onKeyEvent: _onKey,
        // A click on an item brings the keyboard here, so that the arrows go on from it.
        child: Listener(
          onPointerDown: (_) => _node.requestFocus(),
          child: ExcludeFocus(child: widget.builder(context, ring)),
        ),
      ),
    );
  }
}
