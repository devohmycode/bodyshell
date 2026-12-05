// Everything about the terminal: what it can show (colour depth, Unicode, the system's language, a light or dark
// background), and giving it back as it was (main screen, cursor, line mode, colours) when the app leaves, even
// after an error nothing caught.
#pragma once

#include <functional>
#include <iosfwd>
#include <optional>
#include <string>
#include <string_view>

#include "env.hpp"
#include "i18n/i18n.hpp"
#include "theme/theme.hpp"

namespace app::terminal {

/// The variable that asks for ASCII symbols (`BODYSHELL_ASCII=1`).
inline constexpr std::string_view kAsciiVar = "BODYSHELL_ASCII";

/// What the terminal can show and what the system says, read once at start-up from the environment.
struct Env {
  ColorDepth depth = ColorDepth::Ansi16;
  /// The variable the colour depth comes from (`COLORTERM`, `WT_SESSION`, `TERM`, `NO_COLOR`), if any.
  std::string_view depth_from = {};
  /// ASCII symbols are asked for by `BODYSHELL_ASCII` or by a locale that is not UTF-8, whatever the setting.
  bool ascii_forced = false;
  /// The system's language.
  i18n::Lang lang = i18n::Lang::En;
  /// Whether the terminal's background is dark: `COLORFGBG` where the terminal sets it, else dark.
  bool dark = true;
  /// The terminal's name, where it gives one (`TERM_PROGRAM`, Windows Terminal, `TERM`).
  std::string terminal = {};

  bool operator==(const Env&) const = default;
};

/// What the environment `env` says of the terminal; `windows` and `os_locale` (the user's language on Windows)
/// stand for the system. It reads nothing else, so the tests give it any environment.
[[nodiscard]] Env from(const EnvLookup& env, bool windows, const std::optional<std::string>& os_locale);

/// What this process's environment says of the terminal.
[[nodiscard]] Env detect();

/// The user's language as Windows gives it (`fr-FR`), since Windows sets no `LANG`; none on other systems.
[[nodiscard]] std::optional<std::string> os_locale();

/// The escape sequences that give the terminal back: the mouse reports stop, the main screen comes back, lines
/// wrap again, the cursor shows, colours and emphasis are reset. FTXUI sends its own when the app leaves
/// normally; these are for the times it could not.
[[nodiscard]] std::string_view restore_sequence();

/// Gives the terminal back: writes `restore_sequence()` to the terminal and puts the console's code pages back
/// (Windows).
void give_back();

/// Runs `app`. An error it does not catch gives the terminal back first (`restore`), then says what happened on
/// `errors`, so that the message is readable and the shell usable. Returns the exit code of the process.
int run_guarded(const std::function<void()>& app, const std::function<void()>& restore, std::ostream& errors);

/// The same for what nothing can catch (an error thrown from a destructor, on another thread): the terminal is
/// given back before the program stops. Call it once, before the app takes the terminal.
void install_crash_handler();

/// Remembers the console's code pages and puts them back when it goes (FTXUI sets them to UTF-8 and leaves them
/// so). Does nothing on other systems than Windows.
class ConsoleCodePages {
 public:
  ConsoleCodePages();
  ~ConsoleCodePages();
  ConsoleCodePages(const ConsoleCodePages&) = delete;
  ConsoleCodePages& operator=(const ConsoleCodePages&) = delete;
};

}  // namespace app::terminal
