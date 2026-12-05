// A message: one turn, the speaker's name on its own line (`You` in the accent colour, `Assistant` in bold), then its
// blocks in the order they came, indented by two columns.
#pragma once

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::message {

/// The turn's rows. `fold` counts the blocks that fold before this turn, and is moved past this turn's.
[[nodiscard]] Rows rows(const Turn& turn, int& fold, const Ctx& ctx);

}  // namespace app::agent::message
