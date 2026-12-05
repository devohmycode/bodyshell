import 'package:flutter/widgets.dart';

import 'app.dart';
import 'settings/settings_controller.dart';
import 'settings/settings_store.dart';

void main() {
  // The settings are read before the first frame, so that the window opens in its theme and its language.
  runApp(App(settings: SettingsController(openSettingsStore())));
}
