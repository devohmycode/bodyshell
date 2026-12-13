// Every text in English, the reference.
#pragma once

#include <array>

#include "i18n/text.hpp"

namespace kit {

inline constexpr auto en = std::to_array<Text>({
    // The app
    {"app.title", "Cpp Kit"},
    {"app.quit", "Quit"},

    // What every screen shows
    {"base.footer", "Made with care"},
    // @bodyshell:if component:badge
    {"badge.count", "{count} new"},
    // @bodyshell:end
    // @bodyshell:if component:tag-row

    // The row of tags
    {"tag.remove", "Remove the \"tag\""},
    {"tag.empty", "No tag"},
    // @bodyshell:end
});

}  // namespace kit
