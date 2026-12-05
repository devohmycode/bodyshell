// The names the code needs besides its texts: the folder of the settings, the variable that moves it, and the
// version. The name people read is `appName` in lib/l10n/app_en.arb and app_fr.arb.

/// The folder that holds the settings on a desktop and the key that holds them in a browser: the app's own, so
/// that two apps made from the same template do not share their settings.
const String appFolder = 'bodyshell';

/// The variable that points the settings at another folder (tests, a portable install).
const String configDirVariable = 'BODYSHELL_CONFIG_DIR';

/// The version the About page shows, as `version` in pubspec.yaml has it (a test keeps the two equal).
const String appVersion = '0.1.0';
