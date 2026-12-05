#include "terminal.hpp"

#include <cctype>
#include <charconv>
#include <cstdio>
#include <cstdlib>
#include <exception>
#include <initializer_list>
#include <ostream>

#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#else
#include <unistd.h>
#endif

namespace app::terminal {

namespace {

#if defined(_WIN32)
constexpr bool kWindows = true;

// The console's code pages when the app started; 0 until they are known.
unsigned g_output_code_page = 0;
unsigned g_input_code_page = 0;

void restore_code_pages() {
  if (g_output_code_page != 0) {
    SetConsoleOutputCP(g_output_code_page);
  }
  if (g_input_code_page != 0) {
    SetConsoleCP(g_input_code_page);
  }
}

/// Whether the console reads escape sequences right now. FTXUI turns that on while the app runs and puts the
/// console's own mode back when it leaves: a console that does not read them would print them.
bool terminal_reads_sequences() {
  DWORD mode = 0;
  return GetConsoleMode(GetStdHandle(STD_OUTPUT_HANDLE), &mode) != 0 &&
         (mode & ENABLE_VIRTUAL_TERMINAL_PROCESSING) != 0;
}
#else
constexpr bool kWindows = false;

bool terminal_reads_sequences() {
  return isatty(STDOUT_FILENO) != 0;
}
#endif

std::terminate_handler g_previous_terminate = nullptr;

[[noreturn]] void on_terminate() {
  give_back();
  if (g_previous_terminate != nullptr) {
    g_previous_terminate();  // says what was thrown, then stops the program
  }
  std::abort();
}

std::string lower(std::string text) {
  for (char& c : text) {
    c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  }
  return text;
}

bool contains(std::string_view text, std::string_view part) {
  return text.find(part) != std::string_view::npos;
}

/// The first variable of `names` that is set and not empty.
std::optional<std::string> first_of(const EnvLookup& env, std::initializer_list<std::string_view> names) {
  for (const std::string_view name : names) {
    if (auto value = non_empty(env, name)) {
      return value;
    }
  }
  return std::nullopt;
}

/// Whether `COLORFGBG` ("foreground;background", or "fg;default;bg") names a light background: colours 7 and 9
/// to 15.
bool light_background(const std::optional<std::string>& colorfgbg) {
  if (!colorfgbg) {
    return false;
  }
  std::string_view background = *colorfgbg;
  if (const std::size_t last = background.rfind(';'); last != std::string_view::npos) {
    background.remove_prefix(last + 1);
  }
  while (!background.empty() && background.front() == ' ') {
    background.remove_prefix(1);
  }
  while (!background.empty() && background.back() == ' ') {
    background.remove_suffix(1);
  }
  int color = -1;
  const char* end = background.data() + background.size();
  const auto [parsed, error] = std::from_chars(background.data(), end, color);
  if (error != std::errc() || parsed != end) {
    return false;
  }
  return color == 7 || (color >= 9 && color <= 15);
}

}  // namespace

Env from(const EnvLookup& env, bool windows, const std::optional<std::string>& os_locale) {
  Env out;
  if (env("NO_COLOR")) {
    // set, whatever it holds: no colour at all
    out.depth = ColorDepth::NoColor;
    out.depth_from = "NO_COLOR";
  } else if (const auto colorterm = non_empty(env, "COLORTERM");
             colorterm && (lower(*colorterm) == "truecolor" || lower(*colorterm) == "24bit")) {
    out.depth = ColorDepth::TrueColor;
    out.depth_from = "COLORTERM";
  } else if (non_empty(env, "WT_SESSION")) {
    // Windows Terminal draws 24-bit colours but sets neither COLORTERM nor TERM
    out.depth = ColorDepth::TrueColor;
    out.depth_from = "WT_SESSION";
  } else if (const auto term = non_empty(env, "TERM"); term && contains(*term, "256")) {
    out.depth = ColorDepth::Ansi256;
    out.depth_from = "TERM";
  } else {
    out.depth = ColorDepth::Ansi16;
  }

  // the console of Windows takes Unicode whatever the code page; elsewhere the locale says
  bool utf8 = true;
  if (!windows) {
    if (const auto ctype = first_of(env, {"LC_ALL", "LC_CTYPE", "LANG"})) {
      const std::string name = lower(*ctype);
      utf8 = contains(name, "utf-8") || contains(name, "utf8");
    }
  }
  const auto ascii = non_empty(env, kAsciiVar);
  out.ascii_forced = (ascii && *ascii != "0") || !utf8;

  auto locale = first_of(env, {"LC_ALL", "LC_MESSAGES", "LANG"});
  if (!locale && windows) {
    locale = os_locale;
  }
  out.lang = locale ? i18n::from_locale(*locale) : i18n::Lang::En;

  out.dark = !light_background(non_empty(env, "COLORFGBG"));

  if (auto program = non_empty(env, "TERM_PROGRAM")) {
    out.terminal = std::move(*program);
  } else if (non_empty(env, "WT_SESSION")) {
    out.terminal = "Windows Terminal";
  } else if (auto term = non_empty(env, "TERM")) {
    out.terminal = std::move(*term);
  }
  return out;
}

Env detect() {
  return from(process_env, kWindows, os_locale());
}

std::optional<std::string> os_locale() {
#if defined(_WIN32)
  wchar_t name[LOCALE_NAME_MAX_LENGTH] = {};
  const int length = GetUserDefaultLocaleName(name, LOCALE_NAME_MAX_LENGTH);  // counts the final zero
  if (length > 1) {
    std::string out;
    for (int i = 0; i < length - 1; ++i) {
      out += static_cast<char>(name[i]);  // a locale's name is ASCII
    }
    return out;
  }
#endif
  return std::nullopt;
}

std::string_view restore_sequence() {
  return "\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l\x1b[?1015l"  // the mouse reports stop
         "\x1b[?1049l"                                              // back to the main screen
         "\x1b[?7h"                                                 // lines wrap again
         "\x1b[?25h"                                                // the cursor shows
         "\x1b[0m";                                                 // colours and emphasis reset
}

void give_back() {
  if (terminal_reads_sequences()) {
    const std::string_view sequence = restore_sequence();
    std::fwrite(sequence.data(), 1, sequence.size(), stdout);
    std::fflush(stdout);
  }
#if defined(_WIN32)
  restore_code_pages();
#endif
}

int run_guarded(const std::function<void()>& app, const std::function<void()>& restore, std::ostream& errors) {
  try {
    app();
    return EXIT_SUCCESS;
  } catch (const std::exception& error) {
    restore();
    errors << "error: " << error.what() << std::endl;
  } catch (...) {
    restore();
    errors << "error: something that is not a std::exception was thrown" << std::endl;
  }
  return EXIT_FAILURE;
}

void install_crash_handler() {
  g_previous_terminate = std::set_terminate(on_terminate);
}

ConsoleCodePages::ConsoleCodePages() {
#if defined(_WIN32)
  g_output_code_page = GetConsoleOutputCP();
  g_input_code_page = GetConsoleCP();
#endif
}

ConsoleCodePages::~ConsoleCodePages() {
#if defined(_WIN32)
  restore_code_pages();
#endif
}

}  // namespace app::terminal
