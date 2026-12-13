# Text field

A one-line text field in a box: letters are typed in (q and ? too, while it has the focus), ← → Home End move the cursor, Backspace and Delete erase, Enter sends the text. It is FTXUI's Input, in a box and in the theme.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/text-field.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/text_field.cpp`
- `src/components/text_field.hpp`
- `src/components/text_field.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 174:

```cpp
field_->title = tr("gallery.field.title");
field_->placeholder = tr("gallery.field.placeholder");
field_->width = std::min(width, 40);
doc.add(field_->Render(), kField);
```
