// The app with every item in: it draws a few of the components once, in the theme the terminal allows, and ends.
#include <iostream>
#include <memory>
#include <string>

#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/screen.hpp>

#include "agent/events.hpp"
#include "agent/status_line.hpp"
#include "components/checkbox.hpp"
#include "components/toast.hpp"
#include "i18n/i18n.hpp"
#include "theme/theme.hpp"

int main() {
  const app::Theme theme(true, app::ColorDepth::Ansi16, false);
  const auto checkbox = std::make_shared<app::components::Checkbox>(theme);
  checkbox->label = std::string(app::i18n::name(app::i18n::Lang::En));
  checkbox->checked = true;
  const app::agent::Conversation conversation("demo-model", 200'000);
  const ftxui::Element page = ftxui::vbox({
      checkbox->Render(),
      app::agent::element(app::agent::status_line::line(conversation, theme, app::i18n::Lang::En)),
      app::components::toast({.text = "Ready"}, theme, 30),
  });
  ftxui::Screen screen(60, 8);
  ftxui::Render(screen, page);
  std::cout << screen.ToString() << '\n';
  return 0;
}
