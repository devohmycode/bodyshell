#include "components/progress.hpp"

#include <algorithm>
#include <string>
#include <utility>

#include "components/keys.hpp"
#include "elements.hpp"
#include "text.hpp"

namespace app::components {

namespace {

/// How often a running bar grows, by 2 %.
constexpr std::chrono::milliseconds kStep{100};

}  // namespace

Progress::Progress(const Theme& theme, std::function<Clock::time_point()> now)
    : theme_(theme), now_(std::move(now)) {}

void Progress::tick() {
  if (!since_) {
    return;
  }
  const auto steps = static_cast<int>((now_() - *since_) / kStep);
  if (steps <= 0) {
    return;
  }
  percent = std::min(100, percent + 2 * steps);
  if (percent >= 100) {
    since_.reset();
  } else {
    *since_ += steps * kStep;
  }
}

ftxui::Element Progress::OnRender() {
  const Symbols& sym = *theme_.sym;
  const int cells = std::max(0, width - 6);
  const int full = cells * std::clamp(percent, 0, 100) / 100;
  std::string label = std::to_string(percent) + "%";
  label.insert(0, static_cast<std::size_t>(std::max(0, 5 - text::width(label))), ' ');
  return ftxui::hbox({
      styled(text::repeat(sym.bar_full, full), Focused() ? theme_.accent().with_bold() : theme_.accent()),
      styled(text::repeat(sym.bar_empty, cells - full), theme_.muted()),
      styled(label, theme_.text()),
  });
}

bool Progress::OnEvent(ftxui::Event event) {
  if (keys::left(event)) {
    percent = std::max(0, percent - 10);
  } else if (keys::right(event)) {
    percent = std::min(100, percent + 10);
  } else if (keys::press(event)) {
    if (since_) {
      since_.reset();
    } else {
      if (percent >= 100) {
        percent = 0;
      }
      since_ = now_();
    }
  } else {
    return false;
  }
  return true;
}

}  // namespace app::components
