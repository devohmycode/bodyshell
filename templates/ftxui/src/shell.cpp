#include "shell.hpp"

#include <algorithm>
#include <system_error>
#include <utility>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_options.hpp>
#include <ftxui/screen/string.hpp>

#include "app_info.hpp"
#include "components/keys.hpp"
#include "env.hpp"
#include "text.hpp"

namespace app {

namespace {

using components::ToastKind;

/// The header's mark: the first letter of the app's name.
std::string mark_of(std::string_view name) {
  for (const std::string& glyph : ftxui::Utf8ToGlyphs(name)) {
    if (glyph.empty()) {
      continue;
    }
    if (glyph.size() == 1 && glyph[0] >= 'a' && glyph[0] <= 'z') {
      return std::string(1, static_cast<char>(glyph[0] - 'a' + 'A'));
    }
    return glyph;
  }
  return {};
}

}  // namespace

int pane_width(int width) {
  return std::clamp(20 + std::max(0, width - 80) * 6 / 40, 20, 26);
}

Shell::Shell(settings::Settings settings, std::optional<std::filesystem::path> settings_path, terminal::Env env)
    : settings_(settings),
      settings_path_(std::move(settings_path)),
      env_(std::move(env)),
      theme_(dark(), env_.depth, ascii()) {
  // The pages, in the order of the pane and of the number keys. To add one, see src/pages/page.hpp.
  pages_.push_back(home_page(*this));
  // @bodyshell:if agents
  agent_ = agent_page(*this);
  pages_.push_back(agent_);
  // @bodyshell:end
  // @bodyshell:if gallery
  pages_.push_back(components_page(*this));
  // @bodyshell:end
  pages_.push_back(appearance_page(*this));
  pages_.push_back(about_page(*this));

  // The pane is FTXUI's Menu: ↑ ↓ move its pointer, and each row is drawn in the theme.
  ftxui::MenuOption option;
  option.entries = &pane_titles_;
  option.selected = &cursor_;
  option.entries_option.transform = [this](const ftxui::EntryState& state) {
    const Theme& t = theme_;
    const bool current = state.index == static_cast<int>(page_);
    const int inside = pane_width(width_) - 2;
    const std::string row = " " + std::string(current ? t.sym->pointer : " ") + " " + state.label;
    const Style style = focus_ == Focus::Pane && state.active ? t.selected(true)
                        : current                             ? t.accent().with_bold()
                                                              : t.text();
    return styled(text::pad(text::truncate(row, inside, t.sym->ellipsis), inside), style);
  };
  pane_ = ftxui::Menu(std::move(option));
  for (const auto& each : pages_) {
    pane_titles_.emplace_back(tr(each->title()));
  }

  Add(pane_);
  for (const auto& each : pages_) {
    Add(each);
  }
}

// ---------------------------------------------------------------- what the pages read

i18n::Lang Shell::lang() const {
  switch (settings_.language) {
    case settings::LanguageChoice::En:
      return i18n::Lang::En;
    case settings::LanguageChoice::Fr:
      return i18n::Lang::Fr;
    case settings::LanguageChoice::System:
      break;
  }
  return env_.lang;
}

bool Shell::dark() const {
  switch (settings_.theme) {
    case settings::ThemeChoice::Dark:
      return true;
    case settings::ThemeChoice::Light:
      return false;
    case settings::ThemeChoice::System:
      break;
  }
  return env_.dark;
}

bool Shell::ascii() const {
  return settings_.symbols == settings::SymbolsChoice::Ascii || env_.ascii_forced;
}

std::string_view Shell::tr(i18n::Key key) const {
  return i18n::tr(lang(), key);
}

std::string Shell::tr(i18n::Key key, i18n::Args args) const {
  return i18n::tr(lang(), key, args);
}

std::string Shell::depth_name() const {
  switch (env_.depth) {
    case ColorDepth::TrueColor:
      return "truecolor";
    case ColorDepth::Ansi256:
      return std::string(tr("depth.256"));
    case ColorDepth::Ansi16:
      return std::string(tr("depth.16"));
    case ColorDepth::NoColor:
      break;
  }
  return std::string(tr("depth.none"));
}

std::string Shell::settings_file() const {
  if (!settings_path_) {
    return std::string(tr("settings.file.none"));
  }
  return settings::shown(*settings_path_, process_env);
}

// ---------------------------------------------------------------- what the pages do

bool Shell::change(const std::function<void(settings::Settings&)>& edit) {
  const settings::Settings before = settings_;
  edit(settings_);
  if (settings_ == before || !settings_path_) {
    return true;
  }
  const std::error_code error = settings::save(*settings_path_, settings_);
  if (error) {
    notify(tr("settings.save_failed", {{"error", error.message()}}), ToastKind::Danger);
  }
  return !error;
}

void Shell::notify(std::string text, ToastKind kind) {
  toast_ = components::Toast{std::move(text), kind, now()};
}

void Shell::confirm(components::Dialog::Texts texts, bool danger, std::function<void(bool confirmed)> on_answer) {
  close_dialog();
  dialog_ = std::make_shared<components::Dialog>(theme_, std::move(texts), danger,
                                                 [this, on_answer = std::move(on_answer)](bool confirmed) {
                                                   close_dialog();
                                                   on_answer(confirmed);
                                                 });
  Add(dialog_);
}

void Shell::close_dialog() {
  if (dialog_) {
    dialog_->Detach();
    dialog_.reset();
  }
}

// ---------------------------------------------------------------- where it stands

void Shell::open(PageId page) {
  for (std::size_t i = 0; i < pages_.size(); ++i) {
    if (pages_[i]->id() == page) {
      open_at(i);
    }
  }
}

void Shell::open_at(std::size_t index) {
  if (index != page_) {
    page_ = index;
    scroll_.offset = 0;
    pages_[page_]->control = 0;
  }
  cursor_ = static_cast<int>(index);
  scroll_.follow = true;
  // @bodyshell:if agents
  // the composer has the focus when the Agent page opens
  if (pages_[page_] == agent_) {
    focus_ = Focus::Content;
  }
  // @bodyshell:end
}

bool Shell::pane_shown() const {
  return width_ < kFoldBelow ? narrow_pane_ : settings_.pane;
}

void Shell::toggle_pane() {
  if (width_ < kFoldBelow) {
    narrow_pane_ = !narrow_pane_;
  } else {
    change([](settings::Settings& s) { s.pane = !s.pane; });
  }
  if (!pane_shown() && focus_ == Focus::Pane) {
    focus_ = Focus::Content;
  }
}

void Shell::quit() {
  quit_ = true;
  if (on_quit) {
    on_quit();
  }
}

bool Shell::tick() {
  if (toast_ && toast_->expired(now())) {
    toast_.reset();
  }
  bool moving = toast_.has_value();
  for (const auto& each : pages_) {
    moving = each->tick() || moving;
  }
  // @bodyshell:if agents
  // an approval takes the focus when it comes, if the Agent page is on screen
  if (actions_.empty() && agent_->take_focus() && pages_[page_] == agent_) {
    focus_ = Focus::Content;
  }
  // @bodyshell:end
  return moving;
}

/// Tab and Shift+Tab: from the pane to the page's controls, one after the other, and back.
void Shell::move_focus(bool forward) {
  Page& current = page();
  const int count = static_cast<int>(current.controls().size());
  if (focus_ == Focus::Pane) {
    focus_ = Focus::Content;
    current.control = forward ? 0 : std::max(0, count - 1);
  } else if (forward && current.control + 1 < count) {
    ++current.control;
  } else if (!forward && current.control > 0) {
    --current.control;
  } else if (pane_shown()) {
    focus_ = Focus::Pane;
  } else {
    current.control = forward ? 0 : std::max(0, count - 1);
  }
  scroll_.follow = true;
}

// ---------------------------------------------------------------- keys and mouse

// Freeze the targets until the palette closes. Background events can change the
// current approval or complete a turn while someone types a query.
void Shell::open_actions() {
  query_.clear();
  match_ = 0;
  std::string scope(tr("actions.item"));
  std::function<std::string()> check;
  const std::string enter(tr("key.enter"));
  auto add = [&](i18n::Key key, std::function<void()> run, std::string shortcut = {}, std::string disabled = {}) {
    auto reason = [check, disabled] {
      if (check) {
        const auto stale = check();
        if (!stale.empty()) {
          return stale;
        }
      }
      return disabled;
    };
    actions_.push_back({std::string(tr(key)), std::move(run), scope, std::move(shortcut), std::move(reason)});
  };
  if (focus_ == Focus::Pane) {
    const auto index = static_cast<std::size_t>(cursor_);
    add(pages_[index]->title(), [this, index] { open_at(index); }, enter);
  } else if (!page().controls().empty()) {
    const auto index = static_cast<std::size_t>(page().control);
    const auto& control = page().controls()[index];
    check = [this, index, component = control.component] {
      const auto& controls = page().controls();
      return index < controls.size() && controls[index].component == component ? std::string()
                                                                               : std::string(tr("actions.stale"));
    };
    const bool tick = control.kind == ControlKind::Check;
    add("actions.activate", [this, tick] { OnEvent(tick ? ftxui::Event::Character(' ') : ftxui::Event::Return); },
        tick ? std::string(tr("key.space")) : enter);
  }
  // @bodyshell:if agents
  if (focus_ == Focus::Content && pages_[page_] == agent_) {
    const auto part = agent_->part;
    const auto activity = agent_->conversation.activity;
    const auto* pending = agent_->conversation.pending();
    const auto target = pending ? pending->id : std::string();
    check = [this, part, activity, target, selected = agent_->selected] {
      const auto* current = agent_->conversation.pending();
      if (part != agent_->part || activity != agent_->conversation.activity ||
          selected != agent_->selected || target != (current ? current->id : std::string())) {
        return std::string(tr("actions.stale"));
      }
      return std::string();
    };
    auto key = [&](i18n::Key name, ftxui::Event event, std::string shortcut, std::string disabled = {}) {
      add(name, [this, event] { agent_->on_key(event); }, std::move(shortcut), std::move(disabled));
    };
    const bool idle = agent::takes_text(activity);
    const auto busy = idle ? std::string() : std::string(tr("actions.busy"));
    if (part == AgentPage::Part::Approval && pending) {
      key("agent.choice.deny", ftxui::Event::Character('n'), "n");
      key("agent.choice.once", ftxui::Event::Character('y'), "y");
      key("agent.choice.always", ftxui::Event::Character('a'), "a");
    } else if (part == AgentPage::Part::Conversation) {
      key("hint.follow", ftxui::Event::End, std::string(tr("key.end")));
      if (agent_->conversation.folds() > 0) {
        key("hint.fold", ftxui::Event::Return, enter);
      }
      key(pending ? i18n::Key("hint.answer") : i18n::Key("hint.composer"), ftxui::Event::Tab, "Tab");
    } else {
      key("hint.conversation", ftxui::Event::Tab, "Tab");
      key("hint.new_line", ftxui::Event::CtrlO, "Ctrl+O", busy);
      const bool blank = agent_->composer.text.find_first_not_of(" \n\t") == std::string::npos;
      key("hint.send", ftxui::Event::Return, enter, idle && blank ? std::string(tr("actions.blank")) : busy);
    }
    scope = tr("actions.page");
    add("hint.stop", [this] { agent_->interrupt(false); }, part == AgentPage::Part::Conversation ? "" : "Esc",
        idle ? std::string(tr("actions.idle")) : std::string());
    if (agent_->is_demo()) {
      if (!pending) {
        add("actions.failure", [this] { agent_->interrupt(true); }, {},
            idle ? std::string(tr("actions.idle")) : std::string());
      }
      if (activity == agent::Activity::Error) {
        add("actions.retry", [this] { agent_->restart(); });
      } else {
        add("actions.resume", [this] { agent_->restart(); }, {},
            activity == agent::Activity::Stopped ? std::string() : std::string(tr("actions.nothing")));
      }
    }
  }
  // @bodyshell:end
  check = {};
  scope = tr("actions.page");
  if (focus_ == Focus::Pane) {
    add("actions.focus", [this] { move_focus(true); }, "Tab");
  } else if (pane_shown()) {
    add("hint.pane", [this] { focus_ = Focus::Pane; });
  }
  scope = tr("actions.app");
  for (std::size_t i = 0; i < pages_.size(); ++i) {
    add(pages_[i]->title(), [this, i] { open_at(i); }, std::to_string(i + 1));
  }
  add("help.pane", [this] { toggle_pane(); }, "Ctrl+B");
  add("actions.theme", [this] {
    change([this](auto& value) {
      value.theme = dark() ? settings::ThemeChoice::Light : settings::ThemeChoice::Dark;
    });
  });
  add("actions.language", [this] {
    change([this](auto& value) {
      value.language = lang() == i18n::Lang::En ? settings::LanguageChoice::Fr : settings::LanguageChoice::En;
    });
  });
  add("help.title", [this] { help_ = true; }, "?");
  add("hint.quit", [this] { quit(); }, "Ctrl+C");
}

std::vector<std::size_t> Shell::matches() const {
  auto lower = [](std::string value) {
    for (char& c : value) {
      if (c >= 'A' && c <= 'Z') {
        c = static_cast<char>(c - 'A' + 'a');
      }
    }
    return value;
  };
  const auto needle = lower(query_);
  std::vector<std::size_t> found;
  for (std::size_t i = 0; i < actions_.size(); ++i) {
    const auto& action = actions_[i];
    if (lower(action.label + " " + action.scope + " " + action.shortcut).find(needle) != std::string::npos) {
      found.push_back(i);
    }
  }
  return found;
}

void Shell::action_key(const ftxui::Event& event) {
  const auto found = matches();
  if (event == ftxui::Event::Escape || event == ftxui::Event::CtrlP) {
    actions_.clear();
  } else if (event == ftxui::Event::Return && !found.empty()) {
    if (!actions_[found[match_]].reason().empty()) {
      return;
    }
    auto run = std::move(actions_[found[match_]].run);
    actions_.clear();
    run();
  } else if (event == ftxui::Event::ArrowDown && match_ + 1 < found.size()) {
    ++match_;
  } else if (event == ftxui::Event::ArrowUp && match_ > 0) {
    --match_;
  } else if (event == ftxui::Event::Backspace && !query_.empty()) {
    const auto glyphs = ftxui::Utf8ToGlyphs(query_);
    query_.resize(query_.size() - glyphs.back().size());
    match_ = 0;
  } else if (event.is_character() && query_.size() < 128) {
    query_ += event.character();
    match_ = 0;
  }
}

ftxui::Element Shell::draw_actions() const {
  const auto& t = theme_;
  const int width = std::min(width_ - 2, 68);
  const auto found = matches();
  ftxui::Elements lines;
  const auto query = std::string(tr("actions.search")) + " (" + std::to_string(found.size()) + "): " + query_ + "_";
  lines.push_back(styled(text::truncate(query, width - 4, "..."), t.accent()));
  if (found.empty()) {
    lines.push_back(styled(tr("actions.empty"), t.muted()));
  }
  const bool grouped = width_ >= 120 && height_ >= 28;
  const std::size_t count = grouped ? 16 : 8;
  const auto start = match_ >= count ? match_ - count + 1 : 0;
  std::string group;
  for (auto i = start; i < std::min(found.size(), start + count); ++i) {
    const auto& action = actions_[found[i]];
    if (grouped && group != action.scope) {
      group = action.scope;
      lines.push_back(styled(group, t.bold()));
    }
    const bool disabled = !action.reason().empty();
    const std::string prefix = i == match_ ? "> " : "  ";
    const std::string hint = disabled ? std::string(tr("actions.disabled")) : action.shortcut;
    const auto columns = width - 5 - text::width(hint);
    const auto label = text::pad(text::truncate(prefix + action.label, columns, "..."), columns);
    lines.push_back(styled(label + " " + hint, disabled ? t.muted() : i == match_ ? t.selected(true) : t.text()));
  }
  if (!found.empty()) {
    const auto& action = actions_[found[match_]];
    auto target = action.scope + " / " + std::string(tr(page().title()));
    const auto reason = action.reason();
    if (!reason.empty()) {
      target += " - " + reason;
    }
    lines.push_back(styled(text::truncate(target, width - 4, "..."), t.muted()));
  }
  lines.push_back(styled(tr("actions.keys"), t.muted()));
  return boxed(ftxui::vbox(std::move(lines)), *t.sym,
               {.border = t.border(true),
                .title = std::string(tr("actions.title")),
                .title_style = t.bold(),
                .padding = {.left = 1, .right = 1},
                .fill = t.surface()}) |
         fixed_width(width);
}

bool Shell::OnEvent(ftxui::Event event) {
  if (event.is_mouse()) {
    return !actions_.empty() || on_mouse(std::move(event));
  }
  if (event == ftxui::Event::CtrlC) {
    quit();
    return true;
  }
  if (!actions_.empty()) {
    action_key(event);
    return true;
  }
  if (!dialog_ && !help_ && event == ftxui::Event::CtrlP) {
    open_actions();
    return true;
  }
  const bool is_q = event == ftxui::Event::Character('q');
  if (help_) {
    if (event == ftxui::Event::Escape || event == ftxui::Event::Return || event == ftxui::Event::Character('?')) {
      help_ = false;
    } else if (is_q) {
      quit();
    }
    return true;
  }
  if (dialog_) {
    const ftxui::Component dialog = dialog_;  // its answer closes it: it stays alive until the key is dealt with
    if (!dialog->OnEvent(event) && is_q) {
      quit();
    }
    return true;
  }
  // @bodyshell:if agents
  // the Agent page takes its keys first, Tab and Esc included: it moves the focus between its own parts
  if (focus_ == Focus::Content && pages_[page_] == agent_ && agent_->on_key(event)) {
    return true;
  }
  // @bodyshell:end
  if (event == ftxui::Event::CtrlB) {
    toggle_pane();
    return true;
  }
  if (event == ftxui::Event::Tab || event == ftxui::Event::TabReverse) {
    move_focus(event == ftxui::Event::Tab);
    return true;
  }
  // the control that has the focus takes its keys first: a text field takes every letter, q and ? included
  Page& current = page();
  if (focus_ == Focus::Content && !current.controls().empty()) {
    const auto index = static_cast<std::size_t>(current.control);
    if (current.controls()[index].component->OnEvent(event)) {
      scroll_.follow = true;
      return true;
    }
  }
  if (event == ftxui::Event::Escape) {
    if (pane_shown()) {
      focus_ = Focus::Pane;
    }
    return true;
  }
  if (event == ftxui::Event::Character('?')) {
    help_ = true;
    return true;
  }
  if (is_q) {
    quit();
    return true;
  }
  if (event.is_character() && event.character().size() == 1) {
    const char c = event.character()[0];
    if (c >= '1' && c <= '9') {
      if (const auto index = static_cast<std::size_t>(c - '1'); index < pages_.size()) {
        open_at(index);
      }
      return true;
    }
  }
  if (event == ftxui::Event::PageUp || event == ftxui::Event::PageDown) {
    const int rows = std::max(2, scroll_.viewport) - 1;
    scroll_.by(event == ftxui::Event::PageUp ? -rows : rows);
    return true;
  }
  return focus_ == Focus::Pane ? pane_key(event) : content_key(event);
}

bool Shell::pane_key(const ftxui::Event& event) {
  if (keys::press(event)) {
    open_at(static_cast<std::size_t>(std::clamp(cursor_, 0, static_cast<int>(pages_.size()) - 1)));
    return true;
  }
  const bool moves =
      keys::up(event) || keys::down(event) || event == ftxui::Event::Home || event == ftxui::Event::End;
  if (!moves) {
    return false;
  }
  pane_->OnEvent(event);
  return true;
}

/// ↑ ↓ in the content: between the controls, or through the page when it has none.
bool Shell::content_key(const ftxui::Event& event) {
  Page& current = page();
  const int count = static_cast<int>(current.controls().size());
  if (count > 0) {
    if (keys::up(event)) {
      current.control = std::max(0, current.control - 1);
    } else if (keys::down(event)) {
      current.control = std::min(count - 1, current.control + 1);
    } else {
      return false;
    }
    scroll_.follow = true;
    return true;
  }
  if (keys::up(event)) {
    scroll_.by(-1);
  } else if (keys::down(event)) {
    scroll_.by(1);
  } else if (event == ftxui::Event::Home) {
    scroll_.offset = 0;
  } else if (event == ftxui::Event::End) {
    scroll_.offset = scroll_.max();
  } else {
    return false;
  }
  return true;
}

/// Mouse: a click opens a page or presses a control, the wheel scrolls the content.
bool Shell::on_mouse(ftxui::Event event) {
  const ftxui::Mouse mouse = event.mouse();
  if (mouse.motion == ftxui::Mouse::Moved) {
    return true;  // the mouse going by changes nothing: only the focus makes a control stand out
  }
  const bool click = keys::click(event);
  if (help_) {
    if (click) {
      help_ = false;
    }
    return true;
  }
  if (dialog_) {
    const ftxui::Component dialog = dialog_;
    dialog->OnEvent(event);
    return true;
  }
  // @bodyshell:if agents
  // the Agent page scrolls its conversation and takes the clicks on it itself
  if (pages_[page_] == agent_ && agent_->on_mouse(mouse)) {
    if (click) {
      focus_ = Focus::Content;
    }
    return true;
  }
  // @bodyshell:end
  if (mouse.button == ftxui::Mouse::WheelUp || mouse.button == ftxui::Mouse::WheelDown) {
    if (scroll_.box.Contain(mouse.x, mouse.y)) {
      scroll_.by(mouse.button == ftxui::Mouse::WheelDown ? 3 : -3);
    }
    return true;
  }
  if (!click) {
    return true;
  }
  if (pane_shown() && pane_->OnEvent(event)) {
    focus_ = Focus::Pane;
    open_at(static_cast<std::size_t>(cursor_));
    return true;
  }
  if (!scroll_.box.Contain(mouse.x, mouse.y)) {
    return true;
  }
  focus_ = Focus::Content;
  // every control hears of the click, so that none goes on believing the mouse is on it
  Page& current = page();
  for (std::size_t i = 0; i < current.controls().size(); ++i) {
    if (current.controls()[i].component->OnEvent(event)) {
      current.control = static_cast<int>(i);
    }
  }
  return true;
}

void Shell::OnAnimation(ftxui::animation::Params& params) {
  tick();
  ComponentBase::OnAnimation(params);
}

ftxui::Component Shell::ActiveChild() {
  if (dialog_) {
    return dialog_;
  }
  if (focus_ == Focus::Pane) {
    return pane_;
  }
  return pages_[page_];
}

void Shell::SetActiveChild(ftxui::ComponentBase* child) {
  // a component a click lands on takes the focus by itself
  if (child == pane_.get()) {
    focus_ = Focus::Pane;
  } else if (child == pages_[page_].get()) {
    focus_ = Focus::Content;
  }
}

// ---------------------------------------------------------------- drawing

ftxui::Element Shell::OnRender() {
  const bool moving = tick();
  theme_ = Theme(dark(), env_.depth, ascii());
  const ftxui::Dimensions terminal = size();
  width_ = terminal.dimx;
  height_ = terminal.dimy;
  if (moving) {
    ftxui::animation::RequestAnimationFrame();  // draws again soon: a spinner turns, a toast is about to leave
  }
  const Theme& t = theme_;
  if (width_ < kMinWidth || height_ < kMinHeight) {
    return draw_too_small() | t.base();
  }
  if (!pane_shown() && focus_ == Focus::Pane) {
    focus_ = Focus::Content;
  }

  ftxui::Element body;
  if (pane_shown()) {
    const int pane = pane_width(width_);
    body = ftxui::hbox({
        draw_pane() | fixed_width(pane),
        draw_content(width_ - pane) | ftxui::xflex,
    });
  } else {
    body = draw_content(width_);
  }

  ftxui::Elements layers;
  layers.push_back(ftxui::vbox({draw_header(), std::move(body) | ftxui::yflex, draw_status()}));
  if (dialog_) {
    dialog_->width = std::min(width_ - 4, 56);
    layers.push_back(dialog_->Render() | ftxui::center);
  }
  if (help_) {
    layers.push_back(draw_help() | ftxui::center);
  }
  if (!actions_.empty()) {
    layers.push_back(draw_actions() | ftxui::center);
  }
  return ftxui::dbox(std::move(layers)) | t.base();
}

ftxui::Element Shell::draw_header() const {
  const Theme& t = theme_;
  const std::string name(kAppName);
  const std::string chevron = "  " + std::string(t.sym->chevron) + "  ";
  const std::string title(tr(page().title()));
  const std::string separator = " " + std::string(t.sym->dot) + " ";
  std::string state = std::string(dark() ? tr("state.dark") : tr("state.light")) + separator +
                      std::string(i18n::name(lang()));
  if (page().id() == PageId::Appearance) {
    state += separator + depth_name();
  }
  state += " ";
  const std::string mark = mark_of(name);
  const int left = 1 + text::width(mark) + 1 + text::width(name) + text::width(chevron) + text::width(title);
  // the state leaves when the header is too narrow for both
  const bool room = left + text::width(state) + 2 <= width_;
  return ftxui::hbox({
      ftxui::text(" "),
      styled(mark, t.accent().with_bold()),
      ftxui::text(" "),
      styled(name, t.bold()),
      styled(chevron, t.muted()),
      styled(title, t.text()),
      ftxui::filler(),
      room ? styled(state, t.muted()) : ftxui::emptyElement(),
  });
}

ftxui::Element Shell::draw_pane() {
  const Theme& t = theme_;
  pane_titles_.clear();
  for (const auto& each : pages_) {
    pane_titles_.emplace_back(tr(each->title()));
  }
  return boxed(pane_->Render(), *t.sym,
               {.border = t.border(focus_ == Focus::Pane),
                .title = std::string(tr("pane.title")),
                .title_style = t.bold(),
                .title_rule = true,
                .padding = {.top = 1}});
}

/// The page, in its box: the rows that fit, a scroll bar when there are more, and the notification over it.
ftxui::Element Shell::draw_content(int box_width) {
  const Theme& t = theme_;
  const bool focused = focus_ == Focus::Content;
  Page& current = page();
  const int width = box_width - 4;  // the border and a blank column on each side
  // @bodyshell:if agents
  // the Agent page lays itself out in the whole area: the conversation scrolls above the composer, pinned to the
  // bottom (the header, the status bar and the box's borders take four rows)
  if (pages_[page_] == agent_) {
    ftxui::Elements own;
    own.push_back(agent_->draw(width, height_ - 4));
    if (toast_) {
      own.push_back(ftxui::vbox({
          ftxui::filler(),
          ftxui::hbox({ftxui::filler(), components::toast(*toast_, t, width - 2), ftxui::emptyElement() | fixed_width(1)}),
      }));
    }
    return boxed(ftxui::dbox(std::move(own)), *t.sym, {.border = t.border(focused), .padding = {.left = 1, .right = 1}});
  }
  // @bodyshell:end
  Doc doc = current.body(width);
  scroll_.focus = focused && !current.controls().empty() ? doc.rows(current.control) : std::nullopt;

  ftxui::Elements layers;
  layers.push_back(scrolled(std::move(doc).element(), scroll_));
  if (toast_) {
    // @bodyshell-example toast
    // at the bottom right, a column away from the edge
    layers.push_back(ftxui::vbox({
        ftxui::filler(),
        ftxui::hbox({
            ftxui::filler(),
            components::toast(*toast_, t, width - 2),
            ftxui::emptyElement() | fixed_width(1),
        }),
    }));
    // @bodyshell-example-end
  }
  ftxui::Element box = boxed(ftxui::dbox(std::move(layers)), *t.sym,
                             {.border = t.border(focused), .padding = {.left = 1, .right = 1, .top = 1}});
  return ftxui::dbox({
      std::move(box),
      ftxui::hbox({ftxui::filler(), scroll_bar(scroll_, *t.sym, t.border(focused))}),
  });
}

ftxui::Element Shell::draw_status() const {
  const Theme& t = theme_;
  std::vector<Hint> all = hints();
  const auto needed = [&] {
    int columns = 1;
    for (const Hint& hint : all) {
      columns += text::width(hint.key) + 1 + text::width(hint.action) + 2;
    }
    return all.empty() ? columns : columns - 2;
  };
  // the keys that matter least leave first when the bar is too narrow
  while (!all.empty() && needed() > width_) {
    auto least = all.begin();
    for (auto hint = all.begin(); hint != all.end(); ++hint) {
      if (hint->weight <= least->weight) {
        least = hint;
      }
    }
    all.erase(least);
  }
  ftxui::Elements parts;
  parts.push_back(ftxui::text(" "));
  for (const Hint& hint : all) {
    if (parts.size() > 1) {
      parts.push_back(ftxui::text("  "));
    }
    parts.push_back(styled(hint.key, t.text()));
    parts.push_back(ftxui::text(" "));
    parts.push_back(styled(hint.action, t.muted()));
  }
  return ftxui::hbox(std::move(parts));
}

/// The keys that work where the focus is, each with what it does.
std::vector<Shell::Hint> Shell::hints() const {
  const Theme& t = theme_;
  const std::string up_down(t.sym->up_down);
  const std::string left_right(t.sym->left_right);
  const std::string enter(tr("key.enter"));
  const std::string esc(tr("key.esc"));
  const auto hint = [this](std::string key, i18n::Key action, int weight) {
    return Hint{std::move(key), std::string(tr(action)), weight};
  };
  if (help_) {
    return {hint(esc, "hint.close", 9)};
  }
  if (dialog_) {
    return {hint(left_right, "hint.choose", 7), hint(enter, "hint.confirm", 8), hint(esc, "hint.cancel", 9)};
  }
  const Page& current = page();
  std::vector<Hint> out;
  // @bodyshell:if agents
  if (focus_ == Focus::Content && pages_[page_] == agent_) {
    out.push_back(hint("Ctrl+P", "actions.title", 3));
    for (AgentPage::Hint& each : agent_->hints(pane_shown())) {
      out.push_back(Hint{std::move(each.key), std::move(each.action), each.weight});
    }
    return out;
  }
  // @bodyshell:end
  if (focus_ == Focus::Pane) {
    out = {hint(up_down, "hint.move", 7), hint(enter, "hint.open", 7)};
  } else if (current.controls().empty()) {
    out = {hint(up_down, "hint.scroll", 7)};
  } else {
    switch (current.controls()[static_cast<std::size_t>(current.control)].kind) {
      case ControlKind::Choice:
        out = {hint(up_down, "hint.move", 6), hint(left_right, "hint.change", 7), hint(enter, "hint.choose", 6)};
        break;
      case ControlKind::Select:
        if (current.list_open()) {
          return {hint(up_down, "hint.move", 7), hint(enter, "hint.choose", 8), hint(esc, "hint.close", 9)};
        }
        out = {hint(up_down, "hint.move", 6), hint(left_right, "hint.change", 7), hint(enter, "hint.open", 6)};
        break;
      case ControlKind::Button:
        out = {hint(up_down, "hint.move", 6), hint(enter, "hint.press", 7)};
        break;
      case ControlKind::List:
        out = {hint(up_down, "hint.move", 7), hint(enter, "hint.pick", 6)};
        break;
      case ControlKind::Table:
        out = {hint(up_down, "hint.move", 7)};
        break;
      case ControlKind::Field:
        // a field takes q and ?: only Ctrl+C quits from it
        return {hint(enter, "hint.send", 7), hint("Tab", "hint.focus", 6), hint(esc, "hint.back", 5),
                hint("Ctrl+C", "hint.quit", 9)};
      case ControlKind::Check:
        out = {hint(up_down, "hint.move", 6), hint(std::string(tr("key.space")), "hint.tick", 7)};
        break;
      case ControlKind::Tabs:
        out = {hint(left_right, "hint.switch", 7), hint(up_down, "hint.move", 6)};
        break;
      case ControlKind::Progress:
        out = {hint(left_right, "hint.change", 7), hint(enter, "hint.fill", 6), hint(up_down, "hint.move", 5)};
        break;
      case ControlKind::Toggle:
        out = {hint(enter, "hint.toggle", 7), hint(up_down, "hint.move", 6)};
        break;
    }
  }
  out.push_back(hint("Tab", "hint.focus", 5));
  if (focus_ == Focus::Content && pane_shown()) {
    out.push_back(hint(esc, "hint.back", 4));
  }
  out.push_back(hint("Ctrl+P", "actions.title", 3));
  out.push_back(hint("Ctrl+B", "hint.pane", 3));
  out.push_back(hint("?", "hint.help", 8));
  out.push_back(hint("q", "hint.quit", 9));
  return out;
}

/// The help: every key, in a dialog.
ftxui::Element Shell::draw_help() const {
  const Theme& t = theme_;
  const std::vector<std::pair<std::string, std::string>> rows{
      {std::string(t.sym->up_down) + ", k j", std::string(tr("help.move"))},
      {std::string(t.sym->left_right), std::string(tr("help.change"))},
      {std::string(tr("help.keys.press")), std::string(tr("help.press"))},
      {std::string(tr("help.keys.focus")), std::string(tr("help.focus"))},
      {"1 " + std::string(t.sym->ellipsis) + " 9", std::string(tr("help.number"))},
      {"?", std::string(tr("help.help"))},
      {"Ctrl+B", std::string(tr("help.pane"))},
      {std::string(tr("key.esc")), std::string(tr("help.esc"))},
      {"q, Ctrl+C", std::string(tr("help.quit"))},
      {std::string(tr("help.keys.mouse")), std::string(tr("help.mouse"))},
  };
  const int width = std::min(width_ - 4, 76);
  int key_columns = 0;
  for (const auto& [key, action] : rows) {
    key_columns = std::max(key_columns, text::width(key));
  }
  key_columns += 2;
  ftxui::Elements lines;
  for (const auto& [key, action] : rows) {
    bool first = true;
    for (const std::string& part : text::wrap(action, width - 4 - key_columns)) {
      lines.push_back(ftxui::hbox({
          styled(text::pad(first ? key : std::string(), key_columns), t.accent()),
          styled(part, t.text()),
      }));
      first = false;
    }
  }
  // on a small terminal, the empty rows leave first: the one before the last line, then the one on top
  if (static_cast<int>(lines.size()) + 5 <= height_) {
    lines.push_back(ftxui::text(""));
  }
  lines.push_back(styled(std::string(tr("help.close")) + "  Ctrl+P " + std::string(tr("actions.title")), t.muted()));
  const int top = static_cast<int>(lines.size()) + 3 <= height_ ? 1 : 0;
  return boxed(ftxui::vbox(std::move(lines)), *t.sym,
               {.border = t.border(true),
                .title = std::string(tr("help.title")),
                .title_style = t.bold(),
                .padding = {.left = 1, .right = 1, .top = top},
                .fill = t.surface()}) |
         fixed_width(width);
}

ftxui::Element Shell::draw_too_small() const {
  const Theme& t = theme_;
  const std::string minimum =
      std::to_string(kMinWidth) + " " + std::string(t.sym->times) + " " + std::to_string(kMinHeight);
  ftxui::Elements lines;
  lines.push_back(ftxui::filler());
  for (const std::string& line : text::wrap(tr("shell.too_small", {{"size", minimum}}), std::max(1, width_ - 2))) {
    lines.push_back(ftxui::hbox({ftxui::filler(), styled(line, t.warning()), ftxui::filler()}));
  }
  lines.push_back(ftxui::filler());
  return ftxui::vbox(std::move(lines));
}

}  // namespace app
