# Spinner

A spinner beside a label, `⠋ Working…` (`| Working...` in ASCII), one frame every tenth of a second while it turns: Enter or Space starts and stops it.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/spinner.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/spinner.cpp`
- `src/components/spinner.hpp`
- `src/components/spinner.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 218:

```cpp
spinner_->label = spinner_->turning() ? tr("gallery.spinner.working") + std::string(sym.ellipsis)
                                      : tr("gallery.spinner.stopped");
doc.add(spinner_->Render(), kSpinner);
```
