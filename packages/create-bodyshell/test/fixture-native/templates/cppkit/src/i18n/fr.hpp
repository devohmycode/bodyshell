// Every text in French, with the keys of en.hpp.
#pragma once

#include <array>

#include "i18n/text.hpp"

namespace kit {

inline constexpr auto fr = std::to_array<Text>({
    {"app.title", "Cpp Kit"},
    {"app.quit", "Quitter"},
    {"base.footer", "Fait avec soin"},
    // @bodyshell:if component:badge
    {"badge.count", "{count} nouveaux"},
    // @bodyshell:end
    // @bodyshell:if component:tag-row
    {"tag.remove", "Retirer l'« étiquette »"},
    {"tag.empty", "Aucune étiquette"},
    // @bodyshell:end
});

}  // namespace kit
