#include "components/dialog.hpp"

#include <memory>
#include <utility>

#include "elements.hpp"
#include "text.hpp"

namespace app::components {

namespace {

/// What a dialog and its buttons share: the answer is given once, and FTXUI may press a button after the dialog
/// has gone (it runs a button's action after the key that pressed it).
struct Answer {
  std::function<void(bool)> on_answer;
  bool given = false;
};

void give(const std::shared_ptr<Answer>& answer, bool confirmed) {
  if (!std::exchange(answer->given, true)) {
    answer->on_answer(confirmed);
  }
}

}  // namespace

Dialog::Dialog(const Theme& theme, Texts texts, bool danger, std::function<void(bool confirmed)> on_answer)
    : theme_(theme), texts_(std::move(texts)), danger_(danger), selected_(danger ? 1 : 0) {
  const auto answer = std::make_shared<Answer>(Answer{std::move(on_answer)});
  on_answer_ = [answer](bool confirmed) { give(answer, confirmed); };
  confirm_ = button(0);
  cancel_ = button(1);
  buttons_ = ftxui::Container::Horizontal({confirm_, cancel_}, &selected_);
  Add(buttons_);
}

ftxui::Component Dialog::button(int index) {
  ftxui::ButtonOption option;
  option.label = index == 0 ? &texts_.confirm : &texts_.cancel;
  // a copy of the answer, not `this`: see `Answer`
  option.on_click = [answer = on_answer_, index] { answer(index == 0); };
  option.transform = [this, index](const ftxui::EntryState& state) {
    const Style style = selected_ == index       ? theme_.selected(true)
                        : danger_ && index == 0 ? theme_.danger()
                                                : theme_.text();
    return styled("[ " + state.label + " ]", style);
  };
  return ftxui::Button(std::move(option));
}

ftxui::Element Dialog::OnRender() {
  ftxui::Elements rows;
  for (const std::string& line : text::wrap(texts_.message, width - 4)) {
    rows.push_back(styled(line, theme_.text()));
  }
  rows.push_back(ftxui::text(""));
  rows.push_back(ftxui::hbox({
      ftxui::filler(),
      confirm_->Render(),
      ftxui::text("  "),
      cancel_->Render(),
      ftxui::filler(),
  }));
  return boxed(ftxui::vbox(std::move(rows)), *theme_.sym,
               {.border = theme_.border(true),
                .title = texts_.title,
                .title_style = theme_.bold(),
                .padding = {.left = 1, .right = 1, .top = 1, .bottom = 1},
                .fill = theme_.surface()}) |
         fixed_width(width);
}

bool Dialog::OnEvent(ftxui::Event event) {
  if (event == ftxui::Event::Escape) {
    const auto answer = on_answer_;  // the answer may be the end of the dialog
    answer(false);
    return true;
  }
  if (event == ftxui::Event::Character(' ')) {
    return buttons_->OnEvent(ftxui::Event::Return);
  }
  return buttons_->OnEvent(std::move(event));
}

}  // namespace app::components
