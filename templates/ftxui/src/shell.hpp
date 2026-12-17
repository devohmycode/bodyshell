// The shell every terminal template of create-bodyshell follows (docs/tui-shell.md of devohmycode/bodyshell): a
// header, a navigation pane that folds, the content area, a status bar with the keys that work where the focus
// is; the help, the dialogs and the notifications over them; and what moves it all: keys, mouse, time and the
// terminal's size.
//
// The shell is one FTXUI component. main() gives it to FTXUI's loop; the tests draw it on an FTXUI `Screen` in
// memory and hand it events one by one.
#pragma once

#include <chrono>
#include <cstddef>
#include <filesystem>
#include <functional>
#include <memory>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include <ftxui/component/animation.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>
#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/terminal.hpp>

#include "components/dialog.hpp"
#include "components/toast.hpp"
#include "elements.hpp"
#include "i18n/i18n.hpp"
#include "pages/page.hpp"
// @bodyshell:if agents
#include "pages/agent.hpp"
// @bodyshell:end
#include "settings.hpp"
#include "terminal.hpp"
#include "theme/theme.hpp"

namespace app {

/// Below this size the app shows only a message, and comes back as soon as there is room.
inline constexpr int kMinWidth = 60;
inline constexpr int kMinHeight = 20;
/// Below this width the navigation pane folds by itself.
inline constexpr int kFoldBelow = 70;

/// The pane's width: 20 columns at 80 wide, 26 at 120, and in between in step.
[[nodiscard]] int pane_width(int width);

/// Where the keys go.
enum class Focus { Pane, Content };

class Shell : public ftxui::ComponentBase {
 public:
  using Clock = std::chrono::steady_clock;

  /// A shell with these settings, saved in `settings_path` when they change (nowhere when there is none), in
  /// the terminal that `env` describes.
  Shell(settings::Settings settings, std::optional<std::filesystem::path> settings_path, terminal::Env env);

  /// Called when the shell quits (q, Ctrl+C): the app stops its loop.
  std::function<void()> on_quit;
  /// Where the terminal's size comes from: the terminal itself, or what a test says.
  std::function<ftxui::Dimensions()> size = ftxui::Terminal::Size;
  /// Where the time comes from: the clock, or what a test says.
  std::function<Clock::time_point()> clock = Clock::now;

  // ---------------------------------------------------------------- what the pages read

  /// The theme of the moment: the palette for the terminal's colour depth, the styles, the symbols.
  [[nodiscard]] const Theme& theme() const { return theme_; }
  [[nodiscard]] const settings::Settings& settings() const { return settings_; }
  [[nodiscard]] const terminal::Env& env() const { return env_; }
  /// The language of the interface: the setting's, or the system's.
  [[nodiscard]] i18n::Lang lang() const;
  /// Whether the dark theme is on: the setting's, or the terminal's background.
  [[nodiscard]] bool dark() const;
  /// Whether symbols are drawn in ASCII: the setting, `BODYSHELL_ASCII`, or a terminal without UTF-8.
  [[nodiscard]] bool ascii() const;
  /// A text of the interface, in its language.
  [[nodiscard]] std::string_view tr(i18n::Key key) const;
  [[nodiscard]] std::string tr(i18n::Key key, i18n::Args args) const;
  [[nodiscard]] Clock::time_point now() const { return clock(); }
  /// The colour depth in a word or two, as the header and the pages show it.
  [[nodiscard]] std::string depth_name() const;
  /// The settings file as the pages show it, the home folder written `~`.
  [[nodiscard]] std::string settings_file() const;

  // ---------------------------------------------------------------- what the pages do

  /// Changes the settings, applies them at once and saves them when they changed. Returns whether they are
  /// safe: a file that could not be written is told in a notification.
  bool change(const std::function<void(settings::Settings&)>& edit);
  /// Shows a notification, which goes away by itself.
  void notify(std::string text, components::ToastKind kind);
  /// Opens a confirmation dialog; `on_answer` is called with whether it was confirmed.
  void confirm(components::Dialog::Texts texts, bool danger, std::function<void(bool confirmed)> on_answer);

  // ---------------------------------------------------------------- where it stands

  /// Opens a page.
  void open(PageId page);
  /// The page on screen.
  [[nodiscard]] Page& page() const { return *pages_[page_]; }
  [[nodiscard]] const std::vector<std::shared_ptr<Page>>& pages() const { return pages_; }
  [[nodiscard]] Focus focus() const { return focus_; }
  /// The row of the pane under the pointer.
  [[nodiscard]] int cursor() const { return cursor_; }
  /// Whether the navigation pane is on screen.
  [[nodiscard]] bool pane_shown() const;
  [[nodiscard]] bool help_open() const { return help_; }
  [[nodiscard]] bool dialog_open() const { return dialog_ != nullptr; }
  [[nodiscard]] bool quit_requested() const { return quit_; }
  /// Where the page is scrolled to.
  [[nodiscard]] const Scroll& scroll() const { return scroll_; }
  // @bodyshell:if agents
  /// The Agent page: `shell->agent().connect(…)` plugs a real agent in place of the demo.
  [[nodiscard]] AgentPage& agent() const { return *agent_; }
  // @bodyshell:end

  /// Time goes by: notifications go away, the spinner turns, the progress bar fills. Returns whether
  /// something on screen still moves by itself.
  bool tick();

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;
  void OnAnimation(ftxui::animation::Params& params) override;
  ftxui::Component ActiveChild() override;
  void SetActiveChild(ftxui::ComponentBase* child) override;
  bool Focusable() const override { return true; }

  void open_at(std::size_t index);
  void quit();
  void toggle_pane();
  void move_focus(bool forward);
  void close_dialog();
  bool on_mouse(ftxui::Event event);
  bool pane_key(const ftxui::Event& event);
  bool content_key(const ftxui::Event& event);

  [[nodiscard]] ftxui::Element draw_header() const;
  [[nodiscard]] ftxui::Element draw_pane();
  [[nodiscard]] ftxui::Element draw_content(int box_width);
  [[nodiscard]] ftxui::Element draw_status() const;
  [[nodiscard]] ftxui::Element draw_help() const;
  [[nodiscard]] ftxui::Element draw_too_small() const;

  /// A key of the status bar: what to press, what it does, and how much it matters (the bar keeps the ones
  /// that matter most when it is narrow).
  struct Hint {
    std::string key;
    std::string action;
    int weight;
  };
  [[nodiscard]] std::vector<Hint> hints() const;

  settings::Settings settings_;
  std::optional<std::filesystem::path> settings_path_;
  terminal::Env env_;
  Theme theme_;

  std::vector<std::shared_ptr<Page>> pages_;
  // @bodyshell:if agents
  /// The Agent page, also in `pages_`: it lays itself out and takes its keys first (docs: README, "Agent page").
  std::shared_ptr<AgentPage> agent_;
  // @bodyshell:end
  std::size_t page_ = 0;
  Focus focus_ = Focus::Pane;
  int cursor_ = 0;
  /// The pane's rows, for FTXUI's Menu that draws them.
  std::vector<std::string> pane_titles_;
  ftxui::Component pane_;
  Scroll scroll_;
  /// Below `kFoldBelow` columns, whether Ctrl+B unfolded the pane for now.
  bool narrow_pane_ = false;
  /// The terminal's size at the last draw.
  int width_ = 80;
  int height_ = 24;

  struct Action {
    std::string label;
    std::function<void()> run;
    std::string scope;
    std::string shortcut;
    std::function<std::string()> reason;
  };
  void open_actions();
  void action_key(const ftxui::Event& event);
  [[nodiscard]] std::vector<std::size_t> matches() const;
  [[nodiscard]] ftxui::Element draw_actions() const;
  std::vector<Action> actions_;
  std::string query_;
  std::size_t match_ = 0;

  bool help_ = false;
  std::shared_ptr<components::Dialog> dialog_;
  std::optional<components::Toast> toast_;
  bool quit_ = false;
};

}  // namespace app
