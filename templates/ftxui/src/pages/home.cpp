// The Home page: a welcome, two cards about what the template holds, and the first steps.

#include <algorithm>
#include <array>
#include <cstddef>
#include <string>

#include "app_info.hpp"
#include "elements.hpp"
#include "pages/page.hpp"
#include "text.hpp"

namespace app {

namespace {

/// A card is at least this wide; narrower, the cards go one under the other.
constexpr int kCardMin = 24;

struct Card {
  std::string title;
  std::string text;
};

class HomePage : public Page {
 public:
  explicit HomePage(Shell& shell) : Page(shell, PageId::Home) {}

  i18n::Key title() const override { return "page.home"; }
  Doc body(int width) override;

 private:
  /// A card `columns` wide, as tall as its text.
  ftxui::Element draw(const Card& card, int columns) const;
};

ftxui::Element HomePage::draw(const Card& card, int columns) const {
  const Theme& t = theme();
  ftxui::Elements lines;
  for (const std::string& line : text::wrap(card.text, columns - 4)) {
    lines.push_back(styled(line, t.text()));
  }
  ftxui::Element box = boxed(ftxui::vbox(std::move(lines)), *t.sym,
                             {.border = t.border(false),
                              .title = card.title,
                              .title_style = t.bold(),
                              .padding = {.left = 1, .right = 1},
                              .fill = t.surface()}) |
                       fixed_width(columns);
  // in a row of cards, each one keeps its own height
  return ftxui::vbox({std::move(box), ftxui::filler()});
}

Doc HomePage::body(int width) {
  const Theme& t = theme();
  Doc doc;
  doc.add(layout::heading(tr("home.welcome", {{"app", kAppName}}), t));
  doc.blank();
  doc.add(layout::paragraph(tr("home.intro"), t.text(), width));
  doc.blank();

  const std::array cards{
      Card{tr("home.card.shell"), tr("home.card.shell.text")},
      Card{tr("home.card.theme"), tr("home.card.theme.text")},
  };
  const std::size_t per_row = width > 2 * kCardMin ? 2 : 1;
  const int columns = (width + 1) / static_cast<int>(per_row) - 1;
  for (std::size_t first = 0; first < cards.size(); first += per_row) {
    ftxui::Elements row;
    for (std::size_t i = first; i < std::min(first + per_row, cards.size()); ++i) {
      if (!row.empty()) {
        row.push_back(ftxui::text(" "));
      }
      row.push_back(draw(cards[i], columns));
    }
    doc.add(ftxui::hbox(std::move(row)));
    doc.blank();
  }

  doc.add(layout::heading(tr("home.start"), t));
  const std::array steps{tr("home.step.rename"), tr("home.step.pages"), tr("home.step.verify")};
  for (std::size_t i = 0; i < steps.size(); ++i) {
    ftxui::Elements lines;
    for (const std::string& line : text::wrap(steps[i], width - 5)) {
      lines.push_back(styled((lines.empty() ? "  " + std::to_string(i + 1) + ". " : "     ") + line, t.text()));
    }
    doc.add(ftxui::vbox(std::move(lines)));
  }
  return doc;
}

}  // namespace

std::shared_ptr<Page> home_page(Shell& shell) {
  return std::make_shared<HomePage>(shell);
}

}  // namespace app
