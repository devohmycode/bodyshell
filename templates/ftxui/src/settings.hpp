// The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell\settings.toml` on Windows,
// `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on
// macOS; `BODYSHELL_CONFIG_DIR` points it elsewhere).
//
// A missing or unreadable file gives the defaults, and a value the app does not know is replaced by its default.
// The file is written when a setting changes, beside itself first and then moved over, so that a crash never
// leaves half a file.
//
// The file is read by a small reader of this template, not a TOML library: top-level `key = value` lines whose
// value is a string or a boolean, and comments. That is all the file holds; for tables, arrays or numbers, bring
// in a library such as toml++.
#pragma once

#include <filesystem>
#include <optional>
#include <string>
#include <string_view>
#include <system_error>

#include "env.hpp"

namespace app::settings {

/// The folder name under the user's configuration folder. Rename it with the app.
inline constexpr std::string_view kAppDir = "bodyshell";

/// The variable that points the settings at another folder (tests use it).
inline constexpr std::string_view kConfigDirVar = "BODYSHELL_CONFIG_DIR";

/// The settings file's name in the settings folder.
inline constexpr std::string_view kFileName = "settings.toml";

/// Light or dark colours.
enum class ThemeChoice {
  /// The terminal's own background, where it can be told; else dark.
  System,
  Dark,
  Light,
};

/// The language of the interface.
enum class LanguageChoice {
  /// The system's (`LC_ALL`, `LC_MESSAGES`, `LANG`, the user's language on Windows), English when it is not French.
  System,
  En,
  Fr,
};

/// The characters boxes, checks and pointers are drawn with.
enum class SymbolsChoice { Unicode, Ascii };

struct Settings {
  ThemeChoice theme = ThemeChoice::System;
  LanguageChoice language = LanguageChoice::System;
  SymbolsChoice symbols = SymbolsChoice::Unicode;
  /// Whether the navigation pane is unfolded (Ctrl+B).
  bool pane = true;

  /// What the Appearance page's "Restore the defaults" gives: the theme and the symbols go back to their
  /// defaults; the language and the pane stay as they are.
  [[nodiscard]] Settings restored() const;

  bool operator==(const Settings&) const = default;
};

/// The settings a file holds: each value the app knows, the default for the others.
[[nodiscard]] Settings from_toml(std::string_view text);

/// The file's text, with the values each key takes.
[[nodiscard]] std::string to_toml(const Settings& settings);

/// The systems that keep the user's configuration in different places.
enum class Platform { Windows, MacOs, Other };

/// The system this app was built for.
#if defined(_WIN32)
inline constexpr Platform kPlatform = Platform::Windows;
#elif defined(__APPLE__)
inline constexpr Platform kPlatform = Platform::MacOs;
#else
inline constexpr Platform kPlatform = Platform::Other;
#endif

/// The user's configuration folder: `%APPDATA%` on Windows, `~/Library/Application Support` on macOS,
/// `$XDG_CONFIG_HOME` or `~/.config` elsewhere. None when the environment names no such folder.
[[nodiscard]] std::optional<std::filesystem::path> user_config_dir(const EnvLookup& env, Platform platform = kPlatform);

/// The settings folder: the folder `BODYSHELL_CONFIG_DIR` names when it is set, else the app's folder in the
/// user's configuration folder.
[[nodiscard]] std::optional<std::filesystem::path> dir(const EnvLookup& env, Platform platform = kPlatform);

/// The settings file, `settings.toml` in the settings folder (none on a system with no configuration folder).
[[nodiscard]] std::optional<std::filesystem::path> file(const EnvLookup& env, Platform platform = kPlatform);

/// Reads a settings file; a missing or unreadable one gives the defaults.
[[nodiscard]] Settings load(const std::filesystem::path& path);

/// Writes a settings file: beside itself first, then moved over it. Returns what went wrong, if anything did.
[[nodiscard]] std::error_code save(const std::filesystem::path& path, const Settings& settings);

/// A path as the pages show it, in UTF-8, the home folder written `~`.
[[nodiscard]] std::string shown(const std::filesystem::path& path, const EnvLookup& env, Platform platform = kPlatform);

}  // namespace app::settings
