import 'settings_store_io.dart' if (dart.library.js_interop) 'settings_store_web.dart' as platform;

/// Where the settings are kept between launches: settings.json in the app's folder on a desktop, the browser's
/// storage on the web.
abstract class SettingsStore {
  /// What was saved, or null when nothing was (a first launch) or it cannot be read.
  Map<String, Object?>? read();

  /// Saves the settings. A place that cannot be written leaves the app running with its settings in memory.
  void write(Map<String, Object?> values);

  /// Where that is, in words the About page can show.
  String get location;
}

/// The store of the platform the app runs on.
SettingsStore openSettingsStore() => platform.openStore();

/// Settings that last as long as the app runs: for tests, and for a preview that must leave no trace.
class MemorySettingsStore implements SettingsStore {
  MemorySettingsStore([this.values]);

  Map<String, Object?>? values;

  @override
  String get location => 'memory';

  @override
  Map<String, Object?>? read() => values;

  @override
  void write(Map<String, Object?> values) => this.values = values;
}
