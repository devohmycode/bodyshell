// Text measured in terminal columns: width, wrapping, padding and cutting.
#pragma once

#include <string>
#include <string_view>
#include <vector>

namespace app::text {

/// The width of a text in columns (a wide character takes two).
[[nodiscard]] int width(std::string_view text);

/// A text cut into lines of at most `max` columns, between words where it can; `\n` starts a new line.
[[nodiscard]] std::vector<std::string> wrap(std::string_view text, int max);

/// A text cut to `max` columns, with `ellipsis` at its end when it was too long.
[[nodiscard]] std::string truncate(std::string_view text, int max, std::string_view ellipsis);

/// A text followed by spaces up to `columns` columns.
[[nodiscard]] std::string pad(std::string_view text, int columns);

/// A text written `count` times.
[[nodiscard]] std::string repeat(std::string_view text, int count);

}  // namespace app::text
