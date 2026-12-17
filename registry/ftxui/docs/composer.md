# Composer

The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added, and ↑ in an empty composer brings back the last message sent.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/composer.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/composer.cpp`
- `src/agent/composer.hpp`
- the components it uses: [agent-model](agent-model.md)
- `src/agent/composer.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/agent.cpp`, line 348:

```cpp
std::optional<std::string> notice;
if (conversation.activity == Activity::WaitingApproval) {
  notice = tr("agent.waiting") + std::string(t.sym->ellipsis);
} else if (!agent::takes_text(conversation.activity)) {
  notice = std::string();
}
ftxui::Element field_element =
    composer.element(t, width, field, has_focus && part == Part::Composer, notice, tr("agent.placeholder")) |
    ftxui::reflect(composer_box_);
```
