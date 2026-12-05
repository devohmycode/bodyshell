// A progress bar, `████████░░░░░░░░  50%` (`########--------` in ASCII): ← → change it by a tenth, Enter or
// Space fills it little by little, or stops it. It is drawn cell by cell rather than with FTXUI's `gauge`, whose
// characters have no ASCII form and whose empty part is blank: the bar must still read without colours.
#pragma once

#include <chrono>
#include <functional>
#include <optional>

#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class Progress : public ftxui::ComponentBase {
 public:
  using Clock = std::chrono::steady_clock;

  /// A bar that reads the time from `now` (the shell's clock, which the tests move by hand).
  Progress(const Theme& theme, std::function<Clock::time_point()> now);

  /// From 0 to 100.
  int percent = 0;
  /// The columns the bar takes, its percentage included.
  int width = 40;

  /// Whether the bar fills by itself.
  [[nodiscard]] bool running() const { return since_.has_value(); }

  /// Grows a running bar by 2 % for each tenth of a second gone by; it stops when full.
  void tick();

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;
  bool Focusable() const override { return true; }

  const Theme& theme_;
  std::function<Clock::time_point()> now_;
  /// Since when the bar fills by itself, if it does.
  std::optional<Clock::time_point> since_;
};

}  // namespace app::components
