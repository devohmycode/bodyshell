// A spinner beside a label, `⠋ Working…` (`| Working...` in ASCII), one frame every tenth of a second while it
// turns: Enter or Space starts and stops it. Its frames are FTXUI's `spinner` element, in the theme.
#pragma once

#include <chrono>
#include <cstddef>
#include <functional>
#include <optional>
#include <string>

#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class Spinner : public ftxui::ComponentBase {
 public:
  using Clock = std::chrono::steady_clock;

  /// A spinner that reads the time from `now` (the shell's clock, which the tests move by hand).
  Spinner(const Theme& theme, std::function<Clock::time_point()> now);

  /// What is written beside it: the page sets it, and sets it again when the language changes.
  std::string label;

  [[nodiscard]] bool turning() const { return since_.has_value(); }

  /// The number of the frame shown now: one more every tenth of a second since it started.
  [[nodiscard]] std::size_t frame() const;

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;
  bool Focusable() const override { return true; }

  const Theme& theme_;
  std::function<Clock::time_point()> now_;
  /// Since when it turns, if it does.
  std::optional<Clock::time_point> since_;
};

}  // namespace app::components
