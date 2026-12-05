import 'dart:convert';
import 'dart:io';

import '../app_info.dart';
import 'settings_store.dart';

/// The store of a desktop app: settings.json in the app's own folder.
SettingsStore openStore() => FileSettingsStore(settingsDirectory());

/// The folder of the settings: the one the BODYSHELL_CONFIG_DIR variable names, else the app's own folder where
/// the system keeps settings (`%APPDATA%` on Windows, `~/Library/Application Support` on macOS,
/// `$XDG_CONFIG_HOME` or `~/.config` elsewhere).
String settingsDirectory({Map<String, String>? environment, String? operatingSystem}) {
  final env = environment ?? Platform.environment;
  final os = operatingSystem ?? Platform.operatingSystem;
  final separator = os == 'windows' ? r'\' : '/';
  String join(String folder, String name) => folder.endsWith(separator) ? '$folder$name' : '$folder$separator$name';
  String variable(String name) => env[name]?.trim() ?? '';

  final moved = variable(configDirVariable);
  if (moved.isNotEmpty) return moved;
  final home = variable(os == 'windows' ? 'USERPROFILE' : 'HOME');
  final base = switch (os) {
    'windows' => variable('APPDATA').isNotEmpty ? variable('APPDATA') : join(join(home, 'AppData'), 'Roaming'),
    'macos' => join(join(home, 'Library'), 'Application Support'),
    _ => variable('XDG_CONFIG_HOME').isNotEmpty ? variable('XDG_CONFIG_HOME') : join(home, '.config'),
  };
  return join(base, appFolder);
}

/// settings.json in a folder, written beside itself and then moved, so that a crash never leaves half a file.
class FileSettingsStore implements SettingsStore {
  FileSettingsStore(this.directory);

  static const String fileName = 'settings.json';

  final String directory;

  File get _file => File('$directory${Platform.pathSeparator}$fileName');

  @override
  String get location => _file.path;

  @override
  Map<String, Object?>? read() {
    try {
      final decoded = jsonDecode(_file.readAsStringSync());
      return decoded is Map<String, Object?> ? decoded : null;
    } on FileSystemException {
      return null; // no file yet, or one that cannot be read
    } on FormatException {
      return null; // not JSON: the defaults, until the next change writes the file again
    }
  }

  @override
  void write(Map<String, Object?> values) {
    try {
      Directory(directory).createSync(recursive: true);
      final draft = File('${_file.path}.tmp');
      draft.writeAsStringSync('${const JsonEncoder.withIndent('  ').convert(values)}\n', flush: true);
      draft.renameSync(_file.path);
    } on FileSystemException {
      // A folder that cannot be written: the settings stay in memory until the app closes.
    }
  }
}
