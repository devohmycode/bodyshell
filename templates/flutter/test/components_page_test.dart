// The Components page: each base component it shows is live, and answers the keyboard as it answers the mouse
// (docs/gui-components.md in the bodyshell repository says what each one must do).

import 'package:bodyshell/l10n/app_localizations.dart';
import 'package:bodyshell/pages/components_page.dart';
import 'package:bodyshell/settings/settings_store.dart';
import 'package:bodyshell/widgets/inline_alert.dart';
import 'package:bodyshell/widgets/keyboard_selection.dart';
import 'package:bodyshell/widgets/scrolling_table.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

/// Opens the Components page in a window tall enough to show all of it, and gives its texts.
Future<AppLocalizations> openGallery(WidgetTester tester, {String language = 'en'}) async {
  await openApp(tester, store: MemorySettingsStore({'language': language}), size: const Size(1280, 6000));
  await openPage(tester, 'components');
  return textsOf(tester);
}

/// Presses [key] while [modifier] is held.
Future<void> chord(WidgetTester tester, LogicalKeyboardKey modifier, LogicalKeyboardKey key) async {
  await tester.sendKeyDownEvent(modifier);
  await tester.sendKeyEvent(key);
  await tester.sendKeyUpEvent(modifier);
  await tester.pumpAndSettle();
}

/// Presses [key] and lets the page settle.
Future<void> press(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pumpAndSettle();
}

bool get onMac => defaultTargetPlatform == TargetPlatform.macOS;

void main() {
  group('buttons', () {
    testWidgets('act on a click, on Enter and on Space', (tester) async {
      final l10n = await openGallery(tester);
      expect(find.text(l10n.galleryNoAction), findsOneWidget);

      final labels = [
        l10n.galleryFilled,
        l10n.galleryTonal,
        l10n.galleryText,
        l10n.galleryDanger,
        l10n.galleryOutlined,
        l10n.galleryElevated,
        l10n.galleryAdd,
      ];
      for (final label in labels) {
        await tester.tap(find.text(label));
        await tester.pumpAndSettle();
        expect(find.text(l10n.galleryLastAction(label)), findsOneWidget);
      }
      for (final label in labels) {
        await pressOn(tester, find.text(label), LogicalKeyboardKey.enter);
        expect(find.text(l10n.galleryLastAction(label)), findsOneWidget);
      }
      await pressOn(tester, find.text(l10n.galleryFilled), LogicalKeyboardKey.space);
      expect(find.text(l10n.galleryLastAction(l10n.galleryFilled)), findsOneWidget);
    }, variant: desktop);

    testWidgets('the danger button takes the colour of danger, and one has an icon with its text', (tester) async {
      final l10n = await openGallery(tester);
      final scheme = themeOf(tester).colorScheme;
      final danger = tester.widget<FilledButton>(find.widgetWithText(FilledButton, l10n.galleryDanger));
      expect(danger.style!.backgroundColor!.resolve({}), scheme.error);
      final add = find.ancestor(of: find.text(l10n.galleryAdd), matching: find.byWidgetPredicate((w) => w is FilledButton));
      expect(find.descendant(of: add, matching: find.byIcon(Icons.add)), findsOneWidget);
    });

    testWidgets('a disabled one takes neither the click nor the focus', (tester) async {
      final l10n = await openGallery(tester);

      await tester.tap(find.text(l10n.galleryDisabled), warnIfMissed: false);
      await tester.pumpAndSettle();

      expect(find.text(l10n.galleryNoAction), findsOneWidget);
      expect(focusOf(tester, find.text(l10n.galleryDisabled)).canRequestFocus, isFalse);
    });

    testWidgets('the icon button toggles, and says what it is in a tooltip', (tester) async {
      final l10n = await openGallery(tester);
      final favourite = find.byTooltip(l10n.galleryFavourite);
      expect(find.byIcon(Icons.favorite_border), findsOneWidget);

      await tester.tap(favourite);
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.favorite), findsOneWidget);

      await pressOn(tester, favourite, LogicalKeyboardKey.space);
      expect(find.byIcon(Icons.favorite_border), findsOneWidget);
    }, variant: desktop);

    testWidgets('the menu opens and its items act, with the mouse and with the keyboard', (tester) async {
      final l10n = await openGallery(tester);
      final more = find.byTooltip(l10n.galleryMore);

      await tester.tap(more);
      await tester.pumpAndSettle();
      await tester.tap(find.text(l10n.galleryMenuRename));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryLastAction(l10n.galleryMenuRename)), findsOneWidget);
      expect(find.text(l10n.galleryMenuDuplicate), findsNothing);

      // Enter opens the menu, the arrows go down its items, Enter chooses.
      await pressOn(tester, more);
      expect(find.text(l10n.galleryMenuDuplicate), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryLastAction(l10n.galleryMenuDuplicate)), findsOneWidget);

      // Escape closes it without choosing, and gives the focus back to its button.
      await pressOn(tester, more);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryMenuRename), findsNothing);
      expect(find.text(l10n.galleryLastAction(l10n.galleryMenuDuplicate)), findsOneWidget);
      expect(focusOf(tester, more).hasFocus, isTrue);
    }, variant: desktop);

    testWidgets('the menu holds a separator, a checked item, a disabled item and shortcuts that work', (
      tester,
    ) async {
      final l10n = await openGallery(tester);
      final more = find.byTooltip(l10n.galleryMore);
      bool pinned() => tester.widget<CheckedPopupMenuItem<Object?>>(find.byWidgetPredicate((w) => w is CheckedPopupMenuItem)).checked;

      await tester.tap(more);
      await tester.pumpAndSettle();
      expect(find.byType(PopupMenuDivider), findsOneWidget);
      expect(find.text(onMac ? '⌘R' : 'Ctrl+R'), findsOneWidget);
      expect(find.text(onMac ? '⌘D' : 'Ctrl+D'), findsOneWidget);
      expect(pinned(), isFalse);

      // The disabled item does not act, and the menu stays open.
      await tester.tap(find.text(l10n.galleryMenuMove), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryMenuPin), findsOneWidget);
      expect(find.text(l10n.galleryLastAction(l10n.galleryMenuMove)), findsNothing);

      // The item, not its label: a menu item's label is not a hit target (tap() would warn).
      await tester.tap(find.byWidgetPredicate((w) => w is CheckedPopupMenuItem));
      await tester.pumpAndSettle();
      await tester.tap(more);
      await tester.pumpAndSettle();
      expect(pinned(), isTrue);
      await press(tester, LogicalKeyboardKey.escape);

      // The shortcuts the menu shows act from anywhere in the page.
      focusOf(tester, find.text(l10n.galleryFilled)).requestFocus();
      await tester.pump();
      final modifier = onMac ? LogicalKeyboardKey.metaLeft : LogicalKeyboardKey.controlLeft;
      await chord(tester, modifier, LogicalKeyboardKey.keyD);
      expect(find.text(l10n.galleryLastAction(l10n.galleryMenuDuplicate)), findsOneWidget);
      await chord(tester, modifier, LogicalKeyboardKey.keyR);
      expect(find.text(l10n.galleryLastAction(l10n.galleryMenuRename)), findsOneWidget);
    }, variant: desktop);

    testWidgets('the tooltip shows on keyboard focus after a delay, and Escape hides it', (tester) async {
      final l10n = await openGallery(tester);

      focusOf(tester, find.byTooltip(l10n.galleryMore)).requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      expect(focusOf(tester, find.text(l10n.galleryTooltipButton)).hasFocus, isTrue);
      expect(find.text(l10n.galleryTooltipText), findsNothing);

      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryTooltipText), findsOneWidget);

      await press(tester, LogicalKeyboardKey.escape);
      expect(find.text(l10n.galleryTooltipText), findsNothing);
      expect(focusOf(tester, find.text(l10n.galleryTooltipButton)).hasFocus, isTrue);
    }, variant: desktop);
  });

  group('choices', () {
    testWidgets('the check box and the switch toggle', (tester) async {
      final l10n = await openGallery(tester);
      bool? checked() => tester.widget<CheckboxListTile>(find.widgetWithText(CheckboxListTile, l10n.galleryCheck)).value;
      bool on() => tester.widget<SwitchListTile>(find.byType(SwitchListTile)).value;
      expect(checked(), isTrue);
      expect(on(), isFalse);

      await tester.tap(find.text(l10n.galleryCheck));
      await tester.pumpAndSettle();
      expect(checked(), isFalse);
      await pressOn(tester, find.text(l10n.galleryCheck), LogicalKeyboardKey.space);
      expect(checked(), isTrue);

      await tester.tap(find.text(l10n.gallerySwitch));
      await tester.pumpAndSettle();
      expect(on(), isTrue);
      await pressOn(tester, find.text(l10n.gallerySwitch), LogicalKeyboardKey.space);
      expect(on(), isFalse);
    }, variant: desktop);

    testWidgets('the box over others is mixed while only some of them are on', (tester) async {
      final l10n = await openGallery(tester);
      bool? box(String label) => tester.widget<CheckboxListTile>(find.widgetWithText(CheckboxListTile, label)).value;
      expect(box(l10n.galleryCheckAll), isNull);

      await tester.tap(find.text(l10n.galleryCheckAll));
      await tester.pumpAndSettle();
      expect((box(l10n.galleryCheckAll), box(l10n.galleryCheckNews), box(l10n.galleryCheckTips)), (true, true, true));

      await pressOn(tester, find.text(l10n.galleryCheckTips), LogicalKeyboardKey.space);
      expect(box(l10n.galleryCheckAll), isNull);

      await pressOn(tester, find.text(l10n.galleryCheckAll), LogicalKeyboardKey.space);
      expect(box(l10n.galleryCheckAll), isTrue);
      await pressOn(tester, find.text(l10n.galleryCheckAll), LogicalKeyboardKey.space);
      expect((box(l10n.galleryCheckAll), box(l10n.galleryCheckNews), box(l10n.galleryCheckTips)), (false, false, false));
    }, variant: desktop);

    testWidgets('the radio buttons keep one choice, which the arrows move', (tester) async {
      final l10n = await openGallery(tester);
      SyncChoice? sync() {
        return tester.widget<RadioGroup<SyncChoice>>(find.byType(RadioGroup<SyncChoice>)).groupValue;
      }

      expect(sync(), SyncChoice.wifi);

      await tester.tap(find.text(l10n.gallerySyncNever));
      await tester.pumpAndSettle();
      expect(sync(), SyncChoice.never);

      await pressOn(tester, find.text(l10n.gallerySyncAlways), LogicalKeyboardKey.space);
      expect(sync(), SyncChoice.always);
      await press(tester, LogicalKeyboardKey.arrowDown);
      expect(sync(), SyncChoice.wifi);
      await press(tester, LogicalKeyboardKey.arrowUp);
      expect(sync(), SyncChoice.always);
    }, variant: desktop);

    testWidgets('the segmented button and the chips change', (tester) async {
      final l10n = await openGallery(tester);
      Set<DensityChoice> density() {
        final button = find.byType(SegmentedButton<DensityChoice>);
        return tester.widget<SegmentedButton<DensityChoice>>(button).selected;
      }

      bool chip(String label) => tester.widget<FilterChip>(find.widgetWithText(FilterChip, label)).selected;

      await tester.tap(find.text(l10n.galleryDensityCompact));
      await tester.pumpAndSettle();
      expect(density(), {DensityChoice.compact});
      await pressOn(tester, find.text(l10n.galleryDensitySpacious), LogicalKeyboardKey.space);
      expect(density(), {DensityChoice.spacious});

      expect(chip(l10n.galleryKindPhotos), isTrue);
      expect(chip(l10n.galleryKindVideos), isFalse);
      await tester.tap(find.text(l10n.galleryKindVideos));
      await tester.pumpAndSettle();
      expect(chip(l10n.galleryKindVideos), isTrue);
      await pressOn(tester, find.text(l10n.galleryKindPhotos), LogicalKeyboardKey.space);
      expect(chip(l10n.galleryKindPhotos), isFalse);
    }, variant: desktop);

    testWidgets('the slider answers the arrows, Page Up, Page Down, Home, End and a click on its track', (
      tester,
    ) async {
      await openGallery(tester);
      final slider = find.byType(Slider);
      double volume() => tester.widget<Slider>(slider).value;
      final start = volume();
      expect(find.text('${start.round()}'), findsWidgets);

      await pressOn(tester, slider, LogicalKeyboardKey.arrowRight);
      expect(volume(), start + 5);
      await press(tester, LogicalKeyboardKey.arrowLeft);
      expect(volume(), start);
      await press(tester, LogicalKeyboardKey.pageUp);
      expect(volume(), start + 25);
      await press(tester, LogicalKeyboardKey.pageDown);
      expect(volume(), start);
      await press(tester, LogicalKeyboardKey.end);
      expect(volume(), 100);
      expect(find.text('100'), findsWidgets);
      await press(tester, LogicalKeyboardKey.home);
      expect(volume(), 0);

      final track = tester.getRect(slider);
      await tester.tapAt(Offset(track.left + track.width * 0.75, track.center.dy));
      await tester.pumpAndSettle();
      expect(volume(), greaterThan(60));
    }, variant: desktop);
  });

  group('fields', () {
    testWidgets('take text, and the password shows on request', (tester) async {
      final l10n = await openGallery(tester);
      final password = find.widgetWithText(TextField, l10n.galleryPassword);
      bool hidden() => tester.widget<TextField>(password).obscureText;

      expect(find.text(l10n.galleryNameHelp), findsOneWidget);
      await tester.enterText(find.widgetWithText(TextField, l10n.galleryName), 'Atlas');
      await tester.pump();
      expect(find.text('Atlas'), findsOneWidget);

      expect(hidden(), isTrue);
      await tester.tap(find.byTooltip(l10n.galleryPasswordShow));
      await tester.pumpAndSettle();
      expect(hidden(), isFalse);
      await pressOn(tester, find.byTooltip(l10n.galleryPasswordHide), LogicalKeyboardKey.space);
      expect(hidden(), isTrue);
    }, variant: desktop);

    testWidgets('a field shows its error under it, and a disabled one takes no focus', (tester) async {
      final l10n = await openGallery(tester);
      expect(find.text(l10n.galleryEmailError), findsOneWidget);

      await tester.enterText(find.widgetWithText(TextField, l10n.galleryEmail), 'atlas@example.com');
      await tester.pump();
      expect(find.text(l10n.galleryEmailError), findsNothing);

      final disabled = find.widgetWithText(TextField, l10n.galleryProjectId);
      expect(tester.widget<TextField>(disabled).enabled, isFalse);
      await tester.tap(disabled, warnIfMissed: false);
      await tester.pump();
      final editable = tester.widget<EditableText>(find.descendant(of: disabled, matching: find.byType(EditableText)));
      expect(editable.focusNode.canRequestFocus, isFalse);
      expect(editable.focusNode.hasFocus, isFalse);
    });

    testWidgets('the text area grows with its text up to six lines, then scrolls', (tester) async {
      final l10n = await openGallery(tester);
      final notes = find.widgetWithText(TextField, l10n.galleryNotes);
      double height() => tester.getSize(notes).height;

      await tester.enterText(notes, 'One line');
      await tester.pump();
      final three = height();
      await tester.enterText(notes, List.filled(5, 'A line').join('\n'));
      await tester.pump();
      final five = height();
      expect(five, greaterThan(three));
      await tester.enterText(notes, List.filled(6, 'A line').join('\n'));
      await tester.pump();
      final six = height();
      await tester.enterText(notes, List.filled(12, 'A line').join('\n'));
      await tester.pump();
      expect(height(), six);
      expect(find.text(l10n.galleryNotesHelp), findsOneWidget);

      await tester.enterText(notes, 'x' * 201);
      await tester.pump();
      expect(find.text(l10n.galleryNotesTooLong), findsOneWidget);
    });

    testWidgets('the drop-down list takes a choice, opens with Enter, Space or Alt+Down, and Escape keeps it', (
      tester,
    ) async {
      final l10n = await openGallery(tester);
      final field = find.descendant(of: find.byType(DropdownMenu<String>), matching: find.byType(EditableText));
      String shown() => tester.widget<EditableText>(field).controller.text;
      bool open() => find.byType(MenuItemButton).hitTestable().evaluate().isNotEmpty;
      expect(shown(), l10n.galleryPriorityNormal);
      expect(open(), isFalse);

      await tester.tap(field);
      await tester.pumpAndSettle();
      await tester.tap(find.text(l10n.galleryPriorityHigh).hitTestable());
      await tester.pumpAndSettle();
      expect(shown(), l10n.galleryPriorityHigh);

      // Enter opens the list, the arrow goes to its first choice, Enter takes it.
      await pressOn(tester, field);
      expect(open(), isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(shown(), l10n.galleryPriorityLow);

      // Space opens it; Escape closes it without changing the choice.
      await pressOn(tester, field, LogicalKeyboardKey.space);
      expect(open(), isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await press(tester, LogicalKeyboardKey.escape);
      expect(open(), isFalse);
      expect(shown(), l10n.galleryPriorityLow);

      await chord(tester, LogicalKeyboardKey.altLeft, LogicalKeyboardKey.arrowDown);
      expect(open(), isTrue);
      await press(tester, LogicalKeyboardKey.escape);
      expect(shown(), l10n.galleryPriorityLow);
    }, variant: desktop);

    testWidgets('the date picker gives the date picked, and Escape leaves it', (tester) async {
      final l10n = await openGallery(tester);
      expect(find.text(l10n.galleryDateNone), findsOneWidget);

      await tester.tap(find.text(l10n.galleryDatePick));
      await tester.pumpAndSettle();
      final material = MaterialLocalizations.of(tester.element(find.byType(DatePickerDialog)));
      await tester.tap(find.text(material.okButtonLabel));
      await tester.pumpAndSettle();
      expect(find.byType(DatePickerDialog), findsNothing);
      expect(find.text(l10n.galleryDateNone), findsNothing);

      await pressOn(tester, find.text(l10n.galleryDatePick));
      expect(find.byType(DatePickerDialog), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.byType(DatePickerDialog), findsNothing);
    }, variant: desktop);
  });

  testWidgets('the tabs change with a click and with the arrows, and the row is one tab stop', (tester) async {
    final l10n = await openGallery(tester);
    int selected() => tester.widget<TabBar>(find.byType(TabBar)).controller!.index;
    expect(find.text(l10n.galleryTabOverviewText), findsOneWidget);

    await tester.tap(find.text(l10n.galleryTabActivity));
    await tester.pumpAndSettle();
    expect(selected(), 1);
    expect(find.text(l10n.galleryTabActivityText), findsOneWidget);
    expect(find.text(l10n.galleryTabOverviewText), findsNothing);

    await press(tester, LogicalKeyboardKey.arrowRight);
    expect(selected(), 2);
    expect(find.text(l10n.galleryTabSettingsText), findsOneWidget);
    await press(tester, LogicalKeyboardKey.arrowRight);
    expect(selected(), 2);
    await press(tester, LogicalKeyboardKey.home);
    expect(selected(), 0);
    await press(tester, LogicalKeyboardKey.end);
    expect(selected(), 2);
    await press(tester, LogicalKeyboardKey.arrowLeft);
    expect(selected(), 1);

    // Tab leaves the row instead of going to the next tab.
    final row = FocusManager.instance.primaryFocus;
    await press(tester, LogicalKeyboardKey.tab);
    final next = FocusManager.instance.primaryFocus!;
    expect(next, isNot(row));
    expect(next.context!.findAncestorWidgetOfExactType<TabBar>(), isNull);
    expect(selected(), 1);
  }, variant: desktop);

  testWidgets('the list selects with a click, the arrows and the first letters, and opens with Enter or a double '
      'click', (tester) async {
    final l10n = await openGallery(tester);
    bool selected(String label) => tester.widget<ListTile>(find.widgetWithText(ListTile, label)).selected;
    expect(selected(l10n.galleryListInbox), isTrue);
    expect(find.text(l10n.galleryListHint), findsOneWidget);

    await tester.tap(find.text(l10n.galleryListSent));
    await tester.pump(kDoubleTapTimeout);
    await tester.pumpAndSettle();
    expect(selected(l10n.galleryListSent), isTrue);
    expect(selected(l10n.galleryListInbox), isFalse);

    await press(tester, LogicalKeyboardKey.arrowDown);
    expect(selected(l10n.galleryListArchive), isTrue);
    await press(tester, LogicalKeyboardKey.home);
    expect(selected(l10n.galleryListInbox), isTrue);
    await press(tester, LogicalKeyboardKey.end);
    expect(selected(l10n.galleryListArchive), isTrue);
    await press(tester, LogicalKeyboardKey.arrowUp);
    expect(selected(l10n.galleryListSent), isTrue);
    await press(tester, LogicalKeyboardKey.keyD);
    expect(selected(l10n.galleryListDrafts), isTrue);

    await press(tester, LogicalKeyboardKey.enter);
    expect(find.text(l10n.galleryListOpened(l10n.galleryListDrafts)), findsOneWidget);

    await tester.tap(find.text(l10n.galleryListInbox));
    await tester.pump(kDoubleTapMinTime);
    await tester.tap(find.text(l10n.galleryListInbox));
    await tester.pumpAndSettle();
    expect(find.text(l10n.galleryListOpened(l10n.galleryListInbox)), findsOneWidget);
    expect(selected(l10n.galleryListInbox), isTrue);
    await tester.pump(const Duration(seconds: 1));
  }, variant: desktop);

  testWidgets('the tabs, the list and the rows of the table are one tab stop each, and no arrow leaves them', (
    tester,
  ) async {
    final l10n = await openGallery(tester);

    /// The one focus stop of the KeyboardSelection around [item].
    FocusNode stopOf(Finder item) {
      final selection = find.ancestor(of: item, matching: find.byType(KeyboardSelection));
      return tester.widget<Focus>(find.descendant(of: selection, matching: find.byType(Focus)).first).focusNode!;
    }

    bool inHeader(FocusNode node) {
      final header = find.descendant(of: find.byType(ScrollingTable), matching: find.byType(DataTable)).first;
      final focused = find.byElementPredicate((element) => element == node.context);
      return find.ancestor(of: focused, matching: header).evaluate().isNotEmpty;
    }

    Future<void> shiftTab() => chord(tester, LogicalKeyboardKey.shift, LogicalKeyboardKey.tab);
    FocusNode focus() => FocusManager.instance.primaryFocus!;
    final tabs = stopOf(find.text(l10n.galleryTabOverview));
    final list = stopOf(find.text(l10n.galleryListInbox));
    final rows = stopOf(find.text('budget.xlsx'));

    // Forward: the row of tabs, the list, the three headers that sort, the rows, then the next section.
    tabs.requestFocus();
    await tester.pumpAndSettle();
    await press(tester, LogicalKeyboardKey.tab);
    expect(focus(), list);
    for (var header = 0; header < 3; header++) {
      await press(tester, LogicalKeyboardKey.tab);
      expect(inHeader(focus()), isTrue);
    }
    await press(tester, LogicalKeyboardKey.tab);
    expect(focus(), rows);
    await press(tester, LogicalKeyboardKey.tab);
    expect(focus().context!.findAncestorWidgetOfExactType<ScrollingTable>(), isNull);
    expect(focus().context!.findAncestorWidgetOfExactType<KeyboardSelection>(), isNull);

    // Back: the same stops the other way.
    await shiftTab();
    expect(focus(), rows);
    for (var header = 0; header < 3; header++) {
      await shiftTab();
      expect(inHeader(focus()), isTrue);
    }
    await shiftTab();
    expect(focus(), list);
    await shiftTab();
    expect(focus(), tabs);

    // The arrows across a row or a column, and past either end, keep the focus where it is.
    const up = LogicalKeyboardKey.arrowUp, down = LogicalKeyboardKey.arrowDown;
    const left = LogicalKeyboardKey.arrowLeft, right = LogicalKeyboardKey.arrowRight;
    for (final (stop, keys) in [
      (tabs, [down, up, LogicalKeyboardKey.end, right]),
      (list, [left, right, LogicalKeyboardKey.home, up]),
      (rows, [left, right, LogicalKeyboardKey.end, down]),
    ]) {
      stop.requestFocus();
      await tester.pumpAndSettle();
      for (final key in keys) {
        await press(tester, key);
        expect(focus(), stop, reason: '$key');
      }
    }
  }, variant: desktop);

  group('table', () {
    /// The names of the files, in the order the table shows them.
    List<String> names(WidgetTester tester) {
      return [for (final row in tester.widget<ScrollingTable>(find.byType(ScrollingTable)).rows) row.first];
    }

    testWidgets('the header stays in sight while the rows scroll', (tester) async {
      final l10n = await openGallery(tester);
      final header = tester.getTopLeft(find.text(l10n.galleryTableName)).dy;
      final first = tester.getTopLeft(find.text('budget.xlsx')).dy;
      expect(find.text('team.jpg').hitTestable(), findsNothing);

      final body = find.descendant(of: find.byType(ScrollingTable), matching: find.byType(Scrollable));
      tester.state<ScrollableState>(body).position.jumpTo(200);
      await tester.pumpAndSettle();

      expect(tester.getTopLeft(find.text(l10n.galleryTableName)).dy, header);
      expect(tester.getTopLeft(find.text('budget.xlsx')).dy, first - 200);
      expect(find.text('team.jpg').hitTestable(), findsOneWidget);
    });

    testWidgets('a header sorts by its column, with a click or the keyboard', (tester) async {
      final l10n = await openGallery(tester);
      expect(names(tester).first, 'budget.xlsx');

      await tester.tap(find.text(l10n.galleryTableSize));
      await tester.pumpAndSettle();
      expect(names(tester).take(3), ['notes.txt', 'roadmap.md', 'budget.xlsx']);
      await tester.tap(find.text(l10n.galleryTableSize));
      await tester.pumpAndSettle();
      expect(names(tester).first, 'intro.mp4');

      await pressOn(tester, find.text(l10n.galleryTableName));
      expect(names(tester).first, 'budget.xlsx');
      await pressOn(tester, find.text(l10n.galleryTableName), LogicalKeyboardKey.space);
      expect(names(tester).first, 'teaser.mov');
    }, variant: desktop);

    testWidgets('a row is selected with a click and with the arrows, and stays in sight', (tester) async {
      await openGallery(tester);
      String? selected() {
        final table = tester.widget<ScrollingTable>(find.byType(ScrollingTable));
        return table.selected == null ? null : table.rows[table.selected!].first;
      }

      expect(selected(), isNull);
      await tester.tap(find.text('logo.png'));
      await tester.pumpAndSettle();
      expect(selected(), 'logo.png');
      expect(tester.widget<DataTable>(find.byType(DataTable).last).rows[3].selected, isTrue);

      await press(tester, LogicalKeyboardKey.arrowDown);
      expect(selected(), 'notes.txt');
      await press(tester, LogicalKeyboardKey.end);
      expect(selected(), 'teaser.mov');
      expect(find.text('teaser.mov').hitTestable(), findsOneWidget);
      await press(tester, LogicalKeyboardKey.home);
      expect(selected(), 'budget.xlsx');
      expect(find.text('budget.xlsx').hitTestable(), findsOneWidget);
      await press(tester, LogicalKeyboardKey.keyR);
      expect(selected(), 'report.pdf');
      await tester.pump(const Duration(seconds: 1));
    }, variant: desktop);
  });

  group('dialogs', () {
    testWidgets('the dialog keeps the focus inside, closes with Escape and gives the focus back', (tester) async {
      final l10n = await openGallery(tester);
      final open = find.text(l10n.galleryRenameOpen);
      bool inDialog() => FocusManager.instance.primaryFocus!.context!.findAncestorWidgetOfExactType<AlertDialog>() != null;

      await pressOn(tester, open);
      expect(find.text(l10n.galleryRenameTitle), findsOneWidget);
      expect(inDialog(), isTrue);
      for (var i = 0; i < 4; i++) {
        await press(tester, LogicalKeyboardKey.tab);
        expect(inDialog(), isTrue);
      }

      await press(tester, LogicalKeyboardKey.escape);
      expect(find.text(l10n.galleryRenameTitle), findsNothing);
      expect(focusOf(tester, open).hasFocus, isTrue);
      expect(find.text(l10n.galleryProjectNow(l10n.galleryNameHint)), findsOneWidget);

      await tester.tap(open);
      await tester.pumpAndSettle();
      await tester.enterText(find.descendant(of: find.byType(AlertDialog), matching: find.byType(TextField)), 'Atlas');
      await tester.tap(find.widgetWithText(FilledButton, l10n.galleryMenuRename));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryProjectNow('Atlas')), findsOneWidget);
    }, variant: desktop);

    testWidgets('the confirm dialog answers the mouse and the keyboard', (tester) async {
      final l10n = await openGallery(tester);
      final open = find.text(l10n.galleryDialogOpen);

      await tester.tap(open);
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryDialogTitle), findsOneWidget);
      expect(find.text(l10n.galleryDialogText), findsOneWidget);
      await tester.tap(find.text(l10n.galleryDialogConfirm));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryDialogDeleted), findsOneWidget);

      // Enter opens it; Cancel has the focus, so Enter again keeps the project.
      await pressOn(tester, open);
      expect(find.byType(AlertDialog), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(find.byType(AlertDialog), findsNothing);
      expect(find.text(l10n.galleryDialogKept), findsOneWidget);

      // Tab reaches the action, Enter confirms it.
      await pressOn(tester, open);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryDialogDeleted), findsOneWidget);

      // Escape closes it and keeps the project.
      await pressOn(tester, open);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.byType(AlertDialog), findsNothing);
      expect(find.text(l10n.galleryDialogKept), findsOneWidget);
    }, variant: desktop);
  });

  group('progress', () {
    testWidgets('the progress bar waits without a value, then shows how far it has gone', (tester) async {
      final l10n = await openGallery(tester);
      final start = find.widgetWithText(FilledButton, l10n.galleryProgressStart);
      double? progress() => tester.widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator)).value;
      expect(progress(), 0.6);
      expect(find.text('60%'), findsOneWidget);

      await tester.tap(start);
      await tester.pump();
      expect(progress(), isNull);
      expect(find.text(l10n.galleryPreparing), findsOneWidget);
      // While it runs, the button waits.
      expect(tester.widget<FilledButton>(start).onPressed, isNull);

      await tester.pump(const Duration(seconds: 1));
      await tester.pump(const Duration(milliseconds: 500));
      expect(progress(), inExclusiveRange(0, 0.6));
      await tester.pumpAndSettle();
      expect(progress(), 1);
      expect(find.text('100%'), findsOneWidget);
      expect(tester.widget<FilledButton>(start).onPressed, isNotNull);
    });

    testWidgets('the spinner turns while the task runs, with a label, and holds still for reduced motion', (
      tester,
    ) async {
      final l10n = await openGallery(tester);
      final spinner = find.byType(CircularProgressIndicator);
      expect(spinner, findsNothing);

      await tester.tap(find.text(l10n.galleryRefresh));
      await tester.pump();
      expect(tester.widget<CircularProgressIndicator>(spinner).semanticsLabel, l10n.galleryRefreshing);
      expect(tester.widget<CircularProgressIndicator>(spinner).value, isNull);
      await tester.pump(const Duration(seconds: 2));
      await tester.pumpAndSettle();
      expect(spinner, findsNothing);
      expect(find.text(l10n.galleryRefreshed), findsOneWidget);

      tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(
        disableAnimations: true,
      );
      addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
      await tester.pump();
      await tester.tap(find.text(l10n.galleryRefresh));
      await tester.pump();
      expect(tester.widget<CircularProgressIndicator>(spinner).value, isNotNull);
      await tester.pump(const Duration(seconds: 2));
      await tester.pumpAndSettle();
    });
  });

  group('messages', () {
    testWidgets('a toast shows without taking the focus, then goes away by itself', (tester) async {
      final l10n = await openGallery(tester);
      final info = find.widgetWithText(OutlinedButton, l10n.galleryLookInfo);

      await pressOn(tester, info);
      expect(find.text(l10n.galleryToastInfo), findsOneWidget);
      expect(find.descendant(of: find.byType(SnackBar), matching: find.byIcon(Icons.info_outline)), findsOneWidget);
      expect(focusOf(tester, info).hasFocus, isTrue);
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryToastInfo), findsNothing);

      await tester.tap(find.widgetWithText(OutlinedButton, l10n.galleryLookWarning));
      await tester.pumpAndSettle();
      expect(find.descendant(of: find.byType(SnackBar), matching: find.text(l10n.galleryStatusDiskText)),
          findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
    }, variant: desktop);

    testWidgets('the error toast has an action, which acts and closes it', (tester) async {
      final l10n = await openGallery(tester);

      await tester.tap(find.widgetWithText(OutlinedButton, l10n.galleryLookError));
      await tester.pumpAndSettle();
      final toast = find.byType(SnackBar);
      expect(find.descendant(of: toast, matching: find.byIcon(Icons.error_outline)), findsOneWidget);
      await tester.tap(find.descendant(of: toast, matching: find.text(l10n.galleryRetry)));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryLastAction(l10n.galleryRetry)), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
      expect(toast, findsNothing);
    });

    testWidgets('the alerts have four kinds, each with its icon, and one has an action', (tester) async {
      final l10n = await openGallery(tester);
      expect(find.byType(InlineAlert), findsNWidgets(4));
      for (final (title, icon) in [
        (l10n.galleryAlertInfo, Icons.info_outline),
        (l10n.galleryStatusSaved, Icons.check_circle_outline),
        (l10n.galleryStatusDisk, Icons.warning_amber_outlined),
        (l10n.galleryStatusFailed, Icons.error_outline),
      ]) {
        expect(find.descendant(of: find.widgetWithText(InlineAlert, title), matching: find.byIcon(icon)), findsOneWidget);
      }

      final alert = find.widgetWithText(InlineAlert, l10n.galleryStatusFailed);
      await pressOn(tester, find.descendant(of: alert, matching: find.text(l10n.galleryRetry)));
      expect(find.text(l10n.galleryLastAction(l10n.galleryRetry)), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
    }, variant: desktop);

    testWidgets('the badges have their five looks', (tester) async {
      final l10n = await openGallery(tester);
      final theme = themeOf(tester);
      Badge badge(String label) => tester.widget<Badge>(find.widgetWithText(Badge, label));
      expect(badge('3'), isNotNull);
      expect(badge(l10n.galleryLookNeutral).backgroundColor, theme.colorScheme.secondaryContainer);
      expect(badge(l10n.galleryLookAccent).backgroundColor, theme.colorScheme.primary);
      expect(badge(l10n.galleryLookDanger).backgroundColor, theme.colorScheme.error);
      expect(badge(l10n.galleryLookSuccess).backgroundColor, isNotNull);
      expect(badge(l10n.galleryLookWarning).backgroundColor, isNotNull);
    });

    testWidgets('the empty state holds an icon, a title, a text and an action', (tester) async {
      final l10n = await openGallery(tester);
      expect(find.byIcon(Icons.folder_open_outlined), findsOneWidget);
      expect(find.text(l10n.galleryEmptyTitle), findsOneWidget);
      expect(find.text(l10n.galleryEmptyText), findsOneWidget);

      await tester.tap(find.text(l10n.galleryEmptyAction));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryLastAction(l10n.galleryEmptyAction)), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
    });
  });

  group('layout', () {
    testWidgets('the card holds a title, a text and actions', (tester) async {
      final l10n = await openGallery(tester);
      final card = find.ancestor(of: find.text(l10n.galleryCardTitle), matching: find.byType(Card)).first;
      expect(find.descendant(of: card, matching: find.text(l10n.galleryCardText)), findsOneWidget);

      await tester.tap(find.descendant(of: card, matching: find.text(l10n.galleryCardOpen)));
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryLastAction(l10n.galleryCardOpen)), findsOneWidget);
    });

    testWidgets('the separators are horizontal and vertical', (tester) async {
      final l10n = await openGallery(tester);
      final row = find.ancestor(of: find.text(l10n.gallerySeparatorFiles), matching: find.byType(Wrap)).first;
      expect(find.descendant(of: row, matching: find.byType(VerticalDivider)), findsNWidgets(2));
      expect(find.byType(Divider), findsWidgets);
    });

    testWidgets('the collapsible opens and closes with a click, Enter and Space, and says whether it is open', (
      tester,
    ) async {
      final l10n = await openGallery(tester);
      final header = find.text(l10n.galleryAdvanced);
      final material = MaterialLocalizations.of(tester.element(header));
      // The hint Material gives the tile: "Collapsed" while it is closed, "Expanded" while it is open.
      String hint() {
        final hints = find.descendant(
          of: find.byType(ExpansionTile),
          matching: find.byWidgetPredicate((w) => w is Semantics && w.properties.hint != null),
        );
        return tester.widgetList<Semantics>(hints).map((w) => w.properties.hint).join(' ');
      }

      expect(find.text(l10n.galleryAdvancedText), findsNothing);
      expect(hint(), contains(material.expandedHint));

      await tester.tap(header);
      await tester.pumpAndSettle();
      expect(find.text(l10n.galleryAdvancedText), findsOneWidget);
      expect(hint(), contains(material.collapsedHint));

      await pressOn(tester, header);
      expect(find.text(l10n.galleryAdvancedText), findsNothing);
      await pressOn(tester, header, LogicalKeyboardKey.space);
      expect(find.text(l10n.galleryAdvancedText), findsOneWidget);
    }, variant: desktop);
  });

  testWidgets("the page speaks French when the app does, Material's own texts included", (tester) async {
    final l10n = await openGallery(tester, language: 'fr');
    expect(l10n.localeName, 'fr');
    expect(find.text(lookupAppLocalizations(const Locale('fr')).galleryButtons), findsOneWidget);
    // Numbers take the French way: a space before the percent sign.
    expect(find.textContaining(RegExp(r'^60\s%$')), findsOneWidget);

    await tester.tap(find.text(l10n.galleryDialogOpen));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(TextButton, 'Annuler'), findsOneWidget);
  });
}
