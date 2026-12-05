#include "components/checkbox.hpp"

#include <utility>

#include "elements.hpp"

namespace app::components {

Checkbox::Checkbox(const Theme& theme) : theme_(theme) {
  ftxui::CheckboxOption option;
  option.label = &label;
  option.checked = &checked;
  option.transform = [this](const ftxui::EntryState& state) {
    const bool ticked = state.state;
    return ftxui::hbox({
        styled(ticked ? theme_.sym->check_on : theme_.sym->check_off, ticked ? theme_.accent() : theme_.text()),
        ftxui::text(" "),
        styled(state.label, Focused() ? theme_.focus() : theme_.text()),
    });
  };
  Add(ftxui::Checkbox(std::move(option)));
}

}  // namespace app::components
