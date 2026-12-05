// What the tests share: elements and the shell drawn on FTXUI's screen in memory, keys and clicks given one by
// one, a clock moved by hand, a folder that goes away with the test. No test looks at a real terminal.
#pragma once

#include <chrono>
#include <filesystem>
#include <initializer_list>
#include <memory>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>
#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/screen.hpp>

#include "settings.hpp"
#include "shell.hpp"
#include "terminal.hpp"
#include "theme/theme.hpp"

namespace test {

using Rows = std::vector<std::string>;

/// Each row of a screen, as text.
[[nodiscard]] Rows rows(const ftxui::Screen& screen);

/// What an element draws on a screen of `width` × `height`.
[[nodiscard]] ftxui::Screen render(ftxui::Element element, int width, int height);
[[nodiscard]] Rows drawn(ftxui::Element element, int width, int height);

/// The rows, one per line.
[[nodiscard]] std::string joined(const Rows& rows);
/// Whether a row holds `text`.
[[nodiscard]] bool contains(const Rows& rows, std::string_view text);
[[nodiscard]] bool contains(std::string_view row, std::string_view text);
/// The number of the first row that holds `text`, or -1.
[[nodiscard]] int row_of(const Rows& rows, std::string_view text);
/// The column where `text` starts in a row, or -1.
[[nodiscard]] int column_of(std::string_view row, std::string_view text);
/// The first `columns` columns of a row.
[[nodiscard]] std::string head(std::string_view row, int columns);
/// A row without the spaces at its end.
[[nodiscard]] std::string trimmed(std::string_view row);
[[nodiscard]] bool starts_with(std::string_view row, std::string_view text);
[[nodiscard]] bool ends_with(std::string_view row, std::string_view text);
/// Whether every character of the rows is ASCII.
[[nodiscard]] bool is_ascii(const Rows& rows);

/// A key given to a component; returns whether the component used it.
bool press(const ftxui::Component& component, ftxui::Event event);
/// A click of the left button, or a turn of the wheel, at a cell of the screen.
[[nodiscard]] ftxui::Event click_at(int x, int y);
[[nodiscard]] ftxui::Event wheel_at(int x, int y, bool down);

/// A truecolor, Unicode, English terminal with a dark background: what the rendering tests draw on.
[[nodiscard]] app::terminal::Env plain_env();

/// The shell in a terminal of 80 × 24, with a clock that stands still until a test moves it. As in FTXUI's loop,
/// the shell is drawn before each key or click, at the size of the last draw: the pages lay out their controls
/// as they draw.
class App {
 public:
  using Clock = app::Shell::Clock;

  explicit App(app::settings::Settings settings = {}, app::terminal::Env env = plain_env(),
               std::optional<std::filesystem::path> settings_path = std::nullopt);

  app::Shell* operator->() const { return shell_.get(); }
  [[nodiscard]] app::Shell& shell() const { return *shell_; }

  /// Draws the shell in a terminal of `width` × `height`.
  [[nodiscard]] ftxui::Screen screen(int width = 80, int height = 24);
  Rows draw(int width = 80, int height = 24);

  /// Keys, one after the other.
  void press(std::initializer_list<ftxui::Event> events);
  /// A key, `count` times.
  void press(const ftxui::Event& event, int count);
  /// A text, one character at a time.
  void type(std::string_view text);
  void click(int x, int y);
  void wheel(int x, int y, bool down);
  /// The mouse going by, no button down.
  void hover(int x, int y);
  /// The number key that opens a page.
  [[nodiscard]] ftxui::Event key_of(app::PageId page) const;
  /// Opens a page and puts the focus on its control `control`.
  void focus(app::PageId page, int control);

  /// Lets time go by.
  void advance(std::chrono::milliseconds time);

 private:
  /// Draws the shell, as the loop does before it reads the next event, then gives it the event.
  void send(ftxui::Event event);

  std::shared_ptr<Clock::time_point> now_;
  std::shared_ptr<app::Shell> shell_;
  int width_ = 80;
  int height_ = 24;
};

/// A new empty folder under the system's temporary folder, removed when the test ends.
class TempDir {
 public:
  explicit TempDir(std::string_view name);
  ~TempDir();
  TempDir(const TempDir&) = delete;
  TempDir& operator=(const TempDir&) = delete;

  [[nodiscard]] const std::filesystem::path& path() const { return path_; }

 private:
  std::filesystem::path path_;
};

}  // namespace test
