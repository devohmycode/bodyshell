// A row of tags that can be removed, with the count of new ones.
#include "components/tag_row.hpp"

#include "components/badge.hpp"
#include "ui.hpp"

namespace kit {

std::string tag_row(bool french) {
  return badge(1, french) + std::string(tr(french, "tag.remove")) + std::string(tr(french, "tag.empty"));
}

}  // namespace kit
