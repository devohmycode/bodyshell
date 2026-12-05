#include "components/spinner.hpp"

#include <utility>

#include "components/keys.hpp"
#include "elements.hpp"

namespace app::components {

namespace {

constexpr std::chrono::milliseconds kFrame{100};

}  // namespace

Spinner::Spinner(const Theme& theme, std::function<Clock::time_point()> now) : theme_(theme), now_(std::move(now)) {}

std::size_t Spinner::frame() const {
  if (!since_) {
    return 0;
  }
  const auto frames = (now_() - *since_) / kFrame;
  return frames > 0 ? static_cast<std::size_t>(frames) : 0;
}

ftxui::Element Spinner::OnRender() {
  return ftxui::hbox({
      ftxui::spinner(theme_.sym->spinner, frame()) | (turning() ? theme_.accent() : theme_.muted()),
      ftxui::text(" "),
      styled(label, Focused() ? theme_.focus() : theme_.text()),
  });
}

bool Spinner::OnEvent(ftxui::Event event) {
  if (!keys::press(event)) {
    return false;
  }
  if (since_) {
    since_.reset();
  } else {
    since_ = now_();
  }
  return true;
}

}  // namespace app::components
