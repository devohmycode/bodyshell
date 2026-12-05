#include "support.hpp"

#include <algorithm>
#include <atomic>
#include <utility>

#include <ftxui/component/mouse.hpp>
#include <ftxui/dom/node.hpp>
#include <ftxui/screen/string.hpp>

namespace test {

Rows rows(const ftxui::Screen& screen) {
  Rows out;
  for (int y = 0; y < screen.dimy(); ++y) {
    std::string row;
    bool second_half = false;
    for (int x = 0; x < screen.dimx(); ++x) {
      if (std::exchange(second_half, false)) {
        continue;  // the second cell of a wide character
      }
      const std::string& character = screen.CellAt(x, y).character;
      if (character.empty()) {
        row += ' ';
      } else {
        row += character;
        second_half = ftxui::string_width(character) == 2;
      }
    }
    out.push_back(std::move(row));
  }
  return out;
}

ftxui::Screen render(ftxui::Element element, int width, int height) {
  ftxui::Screen screen(width, height);
  ftxui::Render(screen, element);
  return screen;
}

Rows drawn(ftxui::Element element, int width, int height) {
  return rows(render(std::move(element), width, height));
}

std::string joined(const Rows& rows) {
  std::string out;
  for (const std::string& row : rows) {
    out += row;
    out += '\n';
  }
  return out;
}

bool contains(std::string_view row, std::string_view text) {
  return row.find(text) != std::string_view::npos;
}

bool contains(const Rows& rows, std::string_view text) {
  return row_of(rows, text) >= 0;
}

int row_of(const Rows& rows, std::string_view text) {
  for (std::size_t i = 0; i < rows.size(); ++i) {
    if (contains(rows[i], text)) {
      return static_cast<int>(i);
    }
  }
  return -1;
}

int column_of(std::string_view row, std::string_view text) {
  const std::size_t at = row.find(text);
  return at == std::string_view::npos ? -1 : ftxui::string_width(row.substr(0, at));
}

std::string head(std::string_view row, int columns) {
  std::string out;
  int taken = 0;
  for (const std::string& glyph : ftxui::Utf8ToGlyphs(row)) {
    if (glyph.empty()) {
      continue;
    }
    const int width = ftxui::string_width(glyph);
    if (taken + width > columns) {
      break;
    }
    out += glyph;
    taken += width;
  }
  return out;
}

std::string trimmed(std::string_view row) {
  while (!row.empty() && row.back() == ' ') {
    row.remove_suffix(1);
  }
  return std::string(row);
}

bool starts_with(std::string_view row, std::string_view text) {
  return row.starts_with(text);
}

bool ends_with(std::string_view row, std::string_view text) {
  return row.ends_with(text);
}

bool is_ascii(const Rows& rows) {
  return std::all_of(rows.begin(), rows.end(), [](const std::string& row) {
    return std::all_of(row.begin(), row.end(), [](char c) { return static_cast<unsigned char>(c) < 0x80; });
  });
}

bool press(const ftxui::Component& component, ftxui::Event event) {
  return component->OnEvent(std::move(event));
}

namespace {

ftxui::Event mouse_event(ftxui::Mouse::Button button, int x, int y) {
  ftxui::Mouse mouse;
  mouse.button = button;
  mouse.motion = ftxui::Mouse::Pressed;
  mouse.x = x;
  mouse.y = y;
  return ftxui::Event::Mouse("", mouse);
}

}  // namespace

ftxui::Event click_at(int x, int y) {
  return mouse_event(ftxui::Mouse::Left, x, y);
}

ftxui::Event wheel_at(int x, int y, bool down) {
  return mouse_event(down ? ftxui::Mouse::WheelDown : ftxui::Mouse::WheelUp, x, y);
}

app::terminal::Env plain_env() {
  app::terminal::Env env;
  env.depth = app::ColorDepth::TrueColor;
  env.depth_from = "COLORTERM";
  return env;
}

App::App(app::settings::Settings settings, app::terminal::Env env, std::optional<std::filesystem::path> settings_path)
    : now_(std::make_shared<Clock::time_point>(Clock::now())),
      shell_(std::make_shared<app::Shell>(settings, std::move(settings_path), std::move(env))) {
  shell_->clock = [now = now_] { return *now; };
  shell_->size = [] { return ftxui::Dimensions{80, 24}; };
}

ftxui::Screen App::screen(int width, int height) {
  width_ = width;
  height_ = height;
  shell_->size = [width, height] { return ftxui::Dimensions{width, height}; };
  return render(shell_->Render(), width, height);
}

Rows App::draw(int width, int height) {
  return rows(screen(width, height));
}

void App::send(ftxui::Event event) {
  static_cast<void>(screen(width_, height_));
  test::press(shell_, std::move(event));
}

void App::press(std::initializer_list<ftxui::Event> events) {
  for (const ftxui::Event& event : events) {
    send(event);
  }
}

void App::press(const ftxui::Event& event, int count) {
  for (int i = 0; i < count; ++i) {
    send(event);
  }
}

void App::type(std::string_view text) {
  for (const char c : text) {
    send(ftxui::Event::Character(c));
  }
}

void App::click(int x, int y) {
  send(click_at(x, y));
}

void App::wheel(int x, int y, bool down) {
  send(wheel_at(x, y, down));
}

void App::hover(int x, int y) {
  ftxui::Mouse mouse;
  mouse.button = ftxui::Mouse::None;
  mouse.motion = ftxui::Mouse::Moved;
  mouse.x = x;
  mouse.y = y;
  send(ftxui::Event::Mouse("", mouse));
}

ftxui::Event App::key_of(app::PageId page) const {
  const auto& pages = shell_->pages();
  for (std::size_t i = 0; i < pages.size(); ++i) {
    if (pages[i]->id() == page) {
      return ftxui::Event::Character(static_cast<char>('1' + i));
    }
  }
  return ftxui::Event::Character('1');
}

void App::focus(app::PageId page, int control) {
  press({key_of(page)});
  press(ftxui::Event::Tab, control + 1);
}

void App::advance(std::chrono::milliseconds time) {
  *now_ += time;
}

TempDir::TempDir(std::string_view name) {
  static std::atomic<int> count = 0;
  const auto stamp = std::chrono::steady_clock::now().time_since_epoch().count();
  path_ = std::filesystem::temp_directory_path() /
          ("bodyshell-test-" + std::string(name) + "-" + std::to_string(stamp) + "-" + std::to_string(count++));
  std::filesystem::create_directories(path_);
}

TempDir::~TempDir() {
  std::error_code ignored;
  std::filesystem::remove_all(path_, ignored);
}

}  // namespace test
