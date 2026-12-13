// A small count beside a mark.
#include "components/badge.hpp"

#include "ui.hpp"

namespace kit {

std::string badge(int count, bool french) {
  return std::to_string(count) + " " + std::string(tr(french, "badge.count"));
}

}  // namespace kit
