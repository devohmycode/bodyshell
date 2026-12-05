// EmptyState: an icon, a title (a heading for assistive technology), a text and an optional action.

import 'package:bodyshell/widgets/empty_state.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

Future<void> _show(WidgetTester tester, Widget child) {
  return tester.pumpWidget(MaterialApp(home: Scaffold(body: child)));
}

void main() {
  testWidgets('holds an icon, a title and a text, without an action', (tester) async {
    await _show(tester, const EmptyState(icon: Icons.inbox_outlined, title: 'Nothing yet', text: 'Items show here.'));
    expect(find.byIcon(Icons.inbox_outlined), findsOneWidget);
    expect(find.text('Nothing yet'), findsOneWidget);
    expect(find.text('Items show here.'), findsOneWidget);
    expect(find.byType(ButtonStyleButton), findsNothing);

    final handle = tester.ensureSemantics();
    expect(tester.getSemantics(find.text('Nothing yet')), matchesSemantics(label: 'Nothing yet', isHeader: true));
    handle.dispose();
  });

  testWidgets('its action acts', (tester) async {
    var created = false;
    await _show(
      tester,
      EmptyState(
        icon: Icons.inbox_outlined,
        title: 'Nothing yet',
        text: 'Items show here.',
        action: FilledButton(onPressed: () => created = true, child: const Text('Create')),
      ),
    );
    await tester.tap(find.text('Create'));
    expect(created, isTrue);
  });
}
