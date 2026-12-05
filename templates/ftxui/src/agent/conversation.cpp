#include "agent/conversation.hpp"

#include <algorithm>
#include <string>
#include <utility>

#include "agent/message.hpp"
#include "elements.hpp"

namespace app::agent::conversation {

Rows rows(const Conversation& conversation, const Ctx& ctx) {
  int fold = 0;
  Rows out;
  for (std::size_t i = 0; i < conversation.turns.size(); ++i) {
    if (i > 0) {
      out.push_back({});
    }
    for (Row& row : message::rows(conversation.turns[i], fold, ctx)) {
      out.push_back(std::move(row));
    }
  }
  return out;
}

int View::max() const {
  return std::max(0, total_ - height_);
}

void View::arrived() {
  if (!follow) {
    unseen = true;
  }
}

void View::end() {
  follow = true;
  unseen = false;
}

void View::scroll_by(int rows) {
  if (max() == 0) {
    return;
  }
  const int from = follow ? max() : scroll;
  scroll = std::clamp(from + rows, 0, max());
  follow = false;
  if (scroll == max()) {
    end();
  }
}

void View::page(bool down) {
  const int rows = std::max(1, height_ - 1);
  scroll_by(down ? rows : -rows);
}

void View::show(int row) {
  const int first = follow ? max() : scroll;
  if (row < first) {
    scroll = row;
    follow = false;
  } else if (row >= first + height_) {
    scroll = std::max(0, row + 1 - height_);
    follow = false;
  }
  if (!follow && scroll >= max()) {
    end();
  }
}

ftxui::Element View::element(const Rows& rows, int height, const Ctx& ctx, std::optional<int> reveal) {
  const Theme& t = ctx.t;
  height_ = std::max(1, height);
  total_ = static_cast<int>(rows.size());
  if (reveal) {
    show(*reveal);
  }
  scroll = follow ? max() : std::min(scroll, max());
  ftxui::Elements lines;
  for (int i = scroll; i < scroll + height_; ++i) {
    lines.push_back(i < total_ ? agent::element(rows[static_cast<std::size_t>(i)]) : ftxui::text(""));
  }
  ftxui::Element view = ftxui::vbox(std::move(lines));
  if (unseen && !follow) {
    const std::string mark = " " + std::string(t.sym->below) + " " + std::string(i18n::tr(ctx.lang, "agent.new")) + " ";
    view = ftxui::dbox({
        std::move(view),
        ftxui::vbox({ftxui::filler(), ftxui::hbox({ftxui::filler(), styled(mark, t.accent().with_bold())})}),
    });
  }
  return view;
}

}  // namespace app::agent::conversation
