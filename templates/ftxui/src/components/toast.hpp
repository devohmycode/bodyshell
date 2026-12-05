// A notification: a toast in a small box, which the shell shows at the bottom right of the content and takes
// away by itself after three seconds.
#pragma once

#include <chrono>
#include <string>

#include <ftxui/dom/elements.hpp>

#include "theme/theme.hpp"

namespace app::components {

/// What a notification tells.
enum class ToastKind {
  /// Something was done.
  Success,
  /// Something failed.
  Danger,
};

struct Toast {
  using Clock = std::chrono::steady_clock;

  /// How long a toast stays.
  static constexpr std::chrono::seconds kLife{3};

  std::string text;
  ToastKind kind = ToastKind::Success;
  /// When it was shown.
  Clock::time_point shown = {};

  /// Whether it has gone away at `now`.
  [[nodiscard]] bool expired(Clock::time_point now) const { return now - shown >= kLife; }
};

/// The toast's box, at most `max_width` columns wide: its text wrapped, its border in the colour of its kind.
[[nodiscard]] ftxui::Element toast(const Toast& notice, const Theme& theme, int max_width);

}  // namespace app::components
