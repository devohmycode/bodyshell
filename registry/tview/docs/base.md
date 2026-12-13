# tview base

What every tview component stands on: the palette in light and dark with its 256-colour, 16-colour and NO_COLOR fallbacks and the tcell styles drawn with it, the Unicode and ASCII symbols, the translation code with its catalogues, text measured and drawn in terminal cells, the text, line and rule, the frame and cards that boxes draw with, and the tests' helpers. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/base.json   # in any github.com/rivo/tview v0.42.0 project
```

## What it brings

- `internal/theme/theme.go`
- `internal/theme/palette.go`
- `internal/theme/depth.go`
- `internal/theme/symbols.go`
- `internal/theme/light.json`
- `internal/theme/dark.json`
- `internal/theme/theme_test.go`
- `internal/i18n/i18n.go`
- `internal/i18n/locale_other.go`
- `internal/i18n/locale_windows.go`
- `internal/i18n/i18n_test.go`
- `internal/components/draw.go`
- `internal/components/text.go`
- `internal/components/frame.go`
- `internal/components/core_test.go`
- `internal/components/helpers_test.go`
- the Go module `github.com/gdamore/tcell/v2` v2.13.10
- the Go module `github.com/rivo/uniseg` v0.4.7
- the Go module `golang.org/x/sys` v0.50.0
- 0 texts in `internal/i18n/locales/en.json`
- 0 texts in `internal/i18n/locales/fr.json`
