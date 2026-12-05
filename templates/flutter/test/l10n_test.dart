// The texts: every language has the keys and the placeholders of app_en.arb, the reference, and every text is
// used by the code. A text the code names but no file has does not compile, so `flutter analyze` finds it.

import 'dart:convert';
import 'dart:io';

import 'package:bodyshell/l10n/app_localizations.dart';
import 'package:bodyshell/l10n/languages.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

final Directory _folder = Directory('lib/l10n');

/// The texts of a language, by key, without the `@` entries that describe them.
Map<String, String> _texts(String language) {
  final arb = jsonDecode(File('${_folder.path}/app_$language.arb').readAsStringSync()) as Map<String, Object?>;
  return {
    for (final MapEntry(:key, :value) in arb.entries)
      if (!key.startsWith('@')) key: value! as String,
  };
}

/// The `{placeholders}` of a text.
Set<String> _placeholders(String text) {
  return {for (final match in RegExp(r'\{(\w+)\}').allMatches(text)) match.group(1)!};
}

void main() {
  final english = _texts('en');
  // One file per language: app_<language>.arb.
  final languages = [
    for (final file in _folder.listSync().whereType<File>())
      ?RegExp(r'app_(\w+)\.arb$').firstMatch(file.path)?.group(1),
  ];
  final others = languages.where((language) => language != 'en').toList();

  test('French is one of the languages', () {
    expect(others, contains('fr'));
  });

  test('every language has the same keys as English', () {
    for (final language in others) {
      final texts = _texts(language);
      expect(
        english.keys.where((key) => !texts.containsKey(key)),
        isEmpty,
        reason: 'app_$language.arb lacks these keys of app_en.arb',
      );
      expect(
        texts.keys.where((key) => !english.containsKey(key)),
        isEmpty,
        reason: 'app_$language.arb has these keys, which app_en.arb does not',
      );
    }
  });

  test('every text has the placeholders of its English text, and none is empty', () {
    for (final language in others) {
      final texts = _texts(language);
      for (final MapEntry(:key, value: text) in english.entries) {
        final translation = texts[key] ?? '';
        expect(translation.trim(), isNotEmpty, reason: '$key in app_$language.arb');
        expect(_placeholders(translation), _placeholders(text), reason: '$key in app_$language.arb');
      }
    }
  });

  test('every text is used by the code', () {
    final code = [
      for (final file in Directory('lib').listSync(recursive: true).whereType<File>())
        if (file.path.endsWith('.dart') && !file.uri.pathSegments.last.startsWith('app_localizations'))
          file.readAsStringSync(),
    ].join('\n');
    final unused = [
      for (final key in english.keys)
        if (!RegExp('\\.$key\\b').hasMatch(code)) key,
    ];
    expect(unused, isEmpty, reason: 'no file of lib/ reads these texts: remove them from the .arb files');
  });

  test('every language the app has can be chosen by its name', () {
    expect(appLanguages, unorderedEquals(['en', ...others]));
    for (final language in appLanguages) {
      expect(languageNames, contains(language));
      expect(lookupAppLocalizations(Locale(language)).localeName, language);
    }
  });
}
