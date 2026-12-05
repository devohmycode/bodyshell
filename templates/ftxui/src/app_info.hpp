// The app's name and version, and what it was built with.
#pragma once

#include <string>
#include <string_view>

namespace app {

/// The app's name, as the header and the About page show it (its first letter is the header's mark). Rename it
/// with the app.
inline constexpr std::string_view kAppName = "Bodyshell";

/// The app's version: the one `project()` gives in CMakeLists.txt.
inline constexpr std::string_view kAppVersion = BODYSHELL_VERSION;

/// The version of FTXUI the app is built with (CMakeLists.txt).
inline constexpr std::string_view kFtxuiVersion = BODYSHELL_FTXUI_VERSION;

/// The compiler the app was built with, as the About page names it.
[[nodiscard]] inline std::string compiler() {
#if defined(__clang__)
  return "Clang " + std::to_string(__clang_major__) + "." + std::to_string(__clang_minor__);
#elif defined(__GNUC__)
  return "GCC " + std::to_string(__GNUC__) + "." + std::to_string(__GNUC_MINOR__);
#elif defined(_MSC_VER)
  return "MSVC " + std::to_string(_MSC_VER / 100) + "." + std::to_string(_MSC_VER % 100);
#else
  return "an unnamed compiler";
#endif
}

}  // namespace app
