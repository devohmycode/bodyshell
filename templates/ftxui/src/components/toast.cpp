#include "components/toast.hpp"

#include <algorithm>

#include "elements.hpp"
#include "text.hpp"

namespace app::components {

ftxui::Element toast(const Toast& notice, const Theme& theme, int max_width) {
  const int widest = std::clamp(max_width, 5, 48);
  ftxui::Elements lines;
  int columns = 0;
  for (const std::string& line : text::wrap(notice.text, widest - 4)) {
    columns = std::max(columns, text::width(line));
    lines.push_back(styled(line, theme.text()));
  }
  return boxed(ftxui::vbox(std::move(lines)), *theme.sym,
               {.border = notice.kind == ToastKind::Success ? theme.success() : theme.danger(),
                .padding = {.left = 1, .right = 1},
                .fill = theme.surface()}) |
         fixed_width(columns + 4);
}

}  // namespace app::components
