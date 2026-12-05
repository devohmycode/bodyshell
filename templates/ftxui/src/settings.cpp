#include "settings.hpp"

#include <array>
#include <cctype>
#include <cstddef>
#include <fstream>
#include <iterator>
#include <map>
#include <utility>

#include "text.hpp"

namespace app::settings {

namespace {

namespace fs = std::filesystem;

// ---------------------------------------------------------------- the values and how the file writes them

struct ThemeName {
  ThemeChoice value;
  std::string_view name;
};
constexpr std::array kThemes{ThemeName{ThemeChoice::System, "system"}, ThemeName{ThemeChoice::Dark, "dark"},
                             ThemeName{ThemeChoice::Light, "light"}};

struct LanguageName {
  LanguageChoice value;
  std::string_view name;
};
constexpr std::array kLanguages{LanguageName{LanguageChoice::System, "system"}, LanguageName{LanguageChoice::En, "en"},
                                LanguageName{LanguageChoice::Fr, "fr"}};

struct SymbolsName {
  SymbolsChoice value;
  std::string_view name;
};
constexpr std::array kSymbols{SymbolsName{SymbolsChoice::Unicode, "unicode"},
                              SymbolsName{SymbolsChoice::Ascii, "ascii"}};

/// The name of a value in the file.
template <typename Names, typename Value>
std::string_view name_of(const Names& names, Value value) {
  for (const auto& entry : names) {
    if (entry.value == value) {
      return entry.name;
    }
  }
  return names.front().name;
}

// ---------------------------------------------------------------- reading TOML

/// A value of the file: a string, or a boolean.
struct TomlValue {
  bool is_string = false;
  std::string text = {};
  bool flag = false;
};

bool is_space(char c) {
  return c == ' ' || c == '\t';
}

bool is_bare_key(char c) {
  return std::isalnum(static_cast<unsigned char>(c)) != 0 || c == '_' || c == '-';
}

void skip_spaces(std::string_view line, std::size_t& at) {
  while (at < line.size() && is_space(line[at])) {
    ++at;
  }
}

/// A string in double quotes, from the character after the opening one; `at` ends after the closing one.
std::optional<std::string> read_basic_string(std::string_view line, std::size_t& at) {
  std::string out;
  while (at < line.size()) {
    const char c = line[at++];
    if (c == '"') {
      return out;
    }
    if (c != '\\') {
      out += c;
      continue;
    }
    if (at >= line.size()) {
      return std::nullopt;
    }
    switch (line[at++]) {
      case '"':
        out += '"';
        break;
      case '\\':
        out += '\\';
        break;
      case 'n':
        out += '\n';
        break;
      case 't':
        out += '\t';
        break;
      case 'r':
        out += '\r';
        break;
      default:
        return std::nullopt;  // an escape this reader does not know
    }
  }
  return std::nullopt;  // never closed
}

/// A string in single quotes, written as it is.
std::optional<std::string> read_literal_string(std::string_view line, std::size_t& at) {
  const std::size_t end = line.find('\'', at);
  if (end == std::string_view::npos) {
    return std::nullopt;
  }
  std::string out(line.substr(at, end - at));
  at = end + 1;
  return out;
}

/// The key and the value of a `key = value` line, when this reader understands both.
std::optional<std::pair<std::string, TomlValue>> read_line(std::string_view line) {
  std::size_t at = 0;
  skip_spaces(line, at);
  std::string key;
  if (at < line.size() && line[at] == '"') {
    ++at;
    auto quoted = read_basic_string(line, at);
    if (!quoted) {
      return std::nullopt;
    }
    key = std::move(*quoted);
  } else {
    while (at < line.size() && is_bare_key(line[at])) {
      key += line[at++];
    }
  }
  skip_spaces(line, at);
  if (key.empty() || at >= line.size() || line[at] != '=') {
    return std::nullopt;
  }
  ++at;
  skip_spaces(line, at);

  TomlValue value;
  if (line.substr(at).starts_with("\"\"\"") || line.substr(at).starts_with("'''")) {
    return std::nullopt;  // a string on several lines
  }
  if (at < line.size() && (line[at] == '"' || line[at] == '\'')) {
    const bool basic = line[at] == '"';
    ++at;
    auto text = basic ? read_basic_string(line, at) : read_literal_string(line, at);
    if (!text) {
      return std::nullopt;
    }
    value.is_string = true;
    value.text = std::move(*text);
  } else if (line.substr(at).starts_with("true")) {
    value.flag = true;
    at += 4;
  } else if (line.substr(at).starts_with("false")) {
    at += 5;
  } else {
    return std::nullopt;  // a number, a date, an array, a table
  }
  skip_spaces(line, at);
  if (at < line.size() && line[at] != '#') {
    return std::nullopt;  // something follows the value
  }
  return std::pair{std::move(key), std::move(value)};
}

/// The top-level keys of a TOML text whose value is a string or a boolean. What this reader does not
/// understand is left out, and so is everything from the first table on.
std::map<std::string, TomlValue> read_toml(std::string_view text) {
  std::map<std::string, TomlValue> values;
  std::size_t start = 0;
  while (start <= text.size()) {
    std::size_t end = text.find('\n', start);
    if (end == std::string_view::npos) {
      end = text.size();
    }
    std::string_view line = text.substr(start, end - start);
    start = end + 1;
    if (!line.empty() && line.back() == '\r') {
      line.remove_suffix(1);
    }
    std::size_t first = 0;
    skip_spaces(line, first);
    if (first == line.size() || line[first] == '#') {
      continue;
    }
    if (line[first] == '[') {
      break;  // a table: the keys after it are not top-level
    }
    if (auto entry = read_line(line)) {
      values.emplace(std::move(entry->first), std::move(entry->second));
    }
  }
  return values;
}

/// The value named `name` among `names`, when the file's `key` is a string that names one.
template <typename Names>
auto choice(const std::map<std::string, TomlValue>& values, const std::string& key, const Names& names) {
  using Value = decltype(names.front().value);
  const auto found = values.find(key);
  if (found != values.end() && found->second.is_string) {
    for (const auto& entry : names) {
      if (entry.name == found->second.text) {
        return std::optional<Value>(entry.value);
      }
    }
  }
  return std::optional<Value>();
}

/// `key = value`, followed by the values the key takes.
std::string line_of(std::string_view key, std::string_view value, std::string_view comment) {
  return text::pad(std::string(key) + " = " + std::string(value), 22) + "# " + std::string(comment) + "\n";
}

std::string quoted(std::string_view value) {
  return "\"" + std::string(value) + "\"";
}

std::string utf8(const fs::path& path) {
  const std::u8string text = path.u8string();
  return {reinterpret_cast<const char*>(text.data()), text.size()};
}

/// The user's home folder.
std::optional<fs::path> home_dir(const EnvLookup& env, Platform platform) {
  if (auto home = non_empty(env, platform == Platform::Windows ? "USERPROFILE" : "HOME")) {
    return fs::path(*home);
  }
  return std::nullopt;
}

}  // namespace

Settings Settings::restored() const {
  Settings settings = *this;
  settings.theme = Settings{}.theme;
  settings.symbols = Settings{}.symbols;
  return settings;
}

Settings from_toml(std::string_view text) {
  const auto values = read_toml(text);
  Settings settings;
  settings.theme = choice(values, "theme", kThemes).value_or(settings.theme);
  settings.language = choice(values, "language", kLanguages).value_or(settings.language);
  settings.symbols = choice(values, "symbols", kSymbols).value_or(settings.symbols);
  if (const auto pane = values.find("pane"); pane != values.end() && !pane->second.is_string) {
    settings.pane = pane->second.flag;
  }
  return settings;
}

std::string to_toml(const Settings& settings) {
  return line_of("theme", quoted(name_of(kThemes, settings.theme)), "system, dark, light") +
         line_of("language", quoted(name_of(kLanguages, settings.language)), "system, en, fr") +
         line_of("symbols", quoted(name_of(kSymbols, settings.symbols)), "unicode, ascii") +
         line_of("pane", settings.pane ? "true" : "false", "whether the navigation pane is unfolded");
}

std::optional<fs::path> user_config_dir(const EnvLookup& env, Platform platform) {
  switch (platform) {
    case Platform::Windows:
      if (auto roaming = non_empty(env, "APPDATA")) {
        return fs::path(*roaming);
      }
      if (auto home = home_dir(env, platform)) {
        return *home / "AppData" / "Roaming";
      }
      return std::nullopt;
    case Platform::MacOs:
      if (auto home = home_dir(env, platform)) {
        return *home / "Library" / "Application Support";
      }
      return std::nullopt;
    case Platform::Other:
      break;
  }
  // XDG: a relative path there is not valid, and is left aside
  if (auto xdg = non_empty(env, "XDG_CONFIG_HOME"); xdg && xdg->front() == '/') {
    return fs::path(*xdg);
  }
  if (auto home = home_dir(env, platform)) {
    return *home / ".config";
  }
  return std::nullopt;
}

std::optional<fs::path> dir(const EnvLookup& env, Platform platform) {
  if (auto elsewhere = non_empty(env, kConfigDirVar)) {
    return fs::path(*elsewhere);
  }
  if (auto config = user_config_dir(env, platform)) {
    return *config / kAppDir;
  }
  return std::nullopt;
}

std::optional<fs::path> file(const EnvLookup& env, Platform platform) {
  if (auto folder = dir(env, platform)) {
    return *folder / kFileName;
  }
  return std::nullopt;
}

Settings load(const fs::path& path) {
  std::ifstream in(path, std::ios::binary);
  if (!in) {
    return {};
  }
  const std::string text((std::istreambuf_iterator<char>(in)), std::istreambuf_iterator<char>());
  return from_toml(text);
}

std::error_code save(const fs::path& path, const Settings& settings) {
  std::error_code error;
  if (path.has_parent_path()) {
    fs::create_directories(path.parent_path(), error);
    if (error) {
      return error;
    }
  }
  fs::path beside = path;
  beside += ".tmp";
  {
    std::ofstream out(beside, std::ios::binary | std::ios::trunc);
    out << to_toml(settings);
    out.flush();
    if (!out) {
      return std::make_error_code(std::errc::io_error);
    }
  }
  fs::rename(beside, path, error);
  if (error) {
    std::error_code ignored;
    fs::remove(beside, ignored);
  }
  return error;
}

std::string shown(const fs::path& path, const EnvLookup& env, Platform platform) {
  if (const auto home = home_dir(env, platform)) {
    // what follows the home folder: empty, "." or "../…" when the path is not under it
    const fs::path rest = path.lexically_relative(*home);
    if (!rest.empty() && *rest.begin() != fs::path(".") && *rest.begin() != fs::path("..")) {
      return "~" + std::string(1, static_cast<char>(fs::path::preferred_separator)) + utf8(rest);
    }
  }
  return utf8(path);
}

}  // namespace app::settings
