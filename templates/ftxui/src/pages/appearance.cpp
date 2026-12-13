// The Appearance page: theme, language, symbols, the colour depth (shown), the settings file and "Restore the
// defaults". Every choice applies at once and is saved in `settings.toml`.

#include <array>
#include <cstddef>
#include <memory>
#include <string>
#include <vector>

#include "components/button.hpp"
#include "components/radio.hpp"
#include "components/select.hpp"
#include "pages/page.hpp"
#include "shell.hpp"

namespace app {

namespace {

using settings::LanguageChoice;
using settings::Settings;
using settings::SymbolsChoice;
using settings::ThemeChoice;

/// The values of each setting, in the order the page shows them.
constexpr std::array kThemes{ThemeChoice::System, ThemeChoice::Dark, ThemeChoice::Light};
constexpr std::array kLanguages{LanguageChoice::System, LanguageChoice::En, LanguageChoice::Fr};
constexpr std::array kSymbols{SymbolsChoice::Unicode, SymbolsChoice::Ascii};

/// Where a value is among those of its setting.
template <typename Values, typename Value>
int index_of(const Values& values, Value value) {
  for (std::size_t i = 0; i < values.size(); ++i) {
    if (values[i] == value) {
      return static_cast<int>(i);
    }
  }
  return 0;
}

/// The value at `index` among those of its setting.
template <typename Values>
auto value_at(const Values& values, int index) {
  return values[static_cast<std::size_t>(index) % values.size()];
}

/// The controls of the page, in Tab order.
enum Controls { kTheme, kLanguage, kSymbolSet, kRestore };

class AppearancePage : public Page {
 public:
  explicit AppearancePage(Shell& shell);

  i18n::Key title() const override { return "page.appearance"; }
  Doc body(int width) override;
  bool list_open() const override { return language_->open(); }

 private:
  /// The colour depth, and the variable it comes from.
  std::string depth() const;
  /// Asks, then sets the theme and the symbols back to their defaults.
  void restore();

  std::shared_ptr<components::RadioRow> theme_;
  std::shared_ptr<components::Select> language_;
  std::shared_ptr<components::RadioRow> symbols_;
  std::shared_ptr<components::Button> restore_;
};

AppearancePage::AppearancePage(Shell& shell) : Page(shell, PageId::Appearance) {
  // @bodyshell-example radio-group
  theme_ = std::make_shared<components::RadioRow>(shell.theme(), [this](int option) {
    shell_.change([option](Settings& s) { s.theme = value_at(kThemes, option); });
  });
  // @bodyshell-example-end
  // @bodyshell-example select
  language_ = std::make_shared<components::Select>(shell.theme(), [this](int option) {
    shell_.change([option](Settings& s) { s.language = value_at(kLanguages, option); });
    language_->selected = index_of(kLanguages, shell_.settings().language);
  });
  // @bodyshell-example-end
  symbols_ = std::make_shared<components::RadioRow>(shell.theme(), [this](int option) {
    shell_.change([option](Settings& s) { s.symbols = value_at(kSymbols, option); });
  });
  // @bodyshell-example button
  restore_ = std::make_shared<components::Button>(shell.theme(), [this] { restore(); });
  // @bodyshell-example-end
  add(ControlKind::Choice, theme_);
  add(ControlKind::Select, language_);
  add(ControlKind::Choice, symbols_);
  add(ControlKind::Button, restore_);
}

std::string AppearancePage::depth() const {
  const terminal::Env& env = shell_.env();
  switch (env.depth) {
    case ColorDepth::TrueColor:
      return env.depth_from == "WT_SESSION" ? tr("appearance.depth.wt_session") : tr("appearance.depth.colorterm");
    case ColorDepth::Ansi256:
      return tr("appearance.depth.term");
    case ColorDepth::Ansi16:
      return tr("depth.16");
    case ColorDepth::NoColor:
      break;
  }
  return tr("appearance.depth.no_color");
}

void AppearancePage::restore() {
  shell_.confirm({.title = tr("appearance.restore.title"),
                  .message = tr("appearance.restore.text"),
                  .confirm = tr("appearance.restore.confirm"),
                  .cancel = tr("dialog.cancel")},
                 false, [this](bool confirmed) {
                   if (confirmed && shell_.change([](Settings& s) { s = s.restored(); })) {
                     shell_.notify(tr("settings.restored"), components::ToastKind::Success);
                   }
                 });
}

Doc AppearancePage::body(int width) {
  const Theme& t = theme();
  const Settings& chosen = shell_.settings();
  const std::vector<std::string> labels{tr("appearance.theme"), tr("appearance.language"),
                                        tr("appearance.symbols"), tr("appearance.colours"), tr("settings.file")};
  const int label_columns = layout::label_width(labels, width);
  // radio buttons are two columns apart on a narrow screen, so that the theme's choices fit beside their label
  const int gap = width >= 90 ? 3 : 2;

  Doc doc;
  doc.add(layout::heading(tr("page.appearance"), t));
  doc.blank();

  theme_->options = {tr("choice.system"), tr("choice.dark"), tr("choice.light")};
  theme_->selected = index_of(kThemes, chosen.theme);
  theme_->gap = gap;
  doc.add(layout::setting(t, width, label_columns,
                          {.label = labels[0],
                           .focused = focused(kTheme),
                           .value = theme_->Render(),
                           .value_width = theme_->width(),
                           .hint = tr("appearance.theme.hint")}),
          kTheme);
  doc.blank();

  // "System" says the language it stands for
  language_->options = {tr("choice.system") + " (" + std::string(i18n::name(shell_.env().lang)) + ")",
                        std::string(i18n::name(i18n::Lang::En)), std::string(i18n::name(i18n::Lang::Fr))};
  language_->selected = index_of(kLanguages, chosen.language);
  doc.add(layout::setting(t, width, label_columns,
                          {.label = labels[1],
                           .focused = focused(kLanguage),
                           .value = language_->Render(),
                           .value_width = language_->width,
                           .hint = tr("appearance.language.hint")}),
          kLanguage);
  doc.blank();

  // the sets' names are the same in every language
  symbols_->options = {"Unicode", "ASCII"};
  symbols_->selected = index_of(kSymbols, chosen.symbols);
  symbols_->gap = gap;
  doc.add(layout::setting(t, width, label_columns,
                          {.label = labels[2],
                           .focused = focused(kSymbolSet),
                           .value = symbols_->Render(),
                           .value_width = symbols_->width(),
                           .hint = shell_.env().ascii_forced ? tr("appearance.symbols.forced")
                                                             : tr("appearance.symbols.hint")}),
          kSymbolSet);
  doc.blank();

  doc.add(layout::text_setting(t, width, label_columns, labels[3], depth(), tr("appearance.colours.hint")));
  doc.blank();
  doc.add(layout::rule(t, width));
  doc.add(layout::text_setting(t, width, label_columns, labels[4], shell_.settings_file(),
                               tr("appearance.file.hint")));
  doc.blank();

  restore_->label = tr("appearance.restore");
  doc.add(restore_->Render(), kRestore);
  return doc;
}

}  // namespace

std::shared_ptr<Page> appearance_page(Shell& shell) {
  return std::make_shared<AppearancePage>(shell);
}

}  // namespace app
