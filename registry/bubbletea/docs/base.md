# Bubble Tea base

What every Bubble Tea component stands on: the palette in light and dark with its 256-colour, 16-colour and NO_COLOR fallbacks and the Lip Gloss styles drawn with it, the Unicode and ASCII symbols, the translation code with its catalogues, text measured in terminal cells, the frame that boxes draw with, and the tests' helpers. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/base.json   # in any charm.land/bubbletea/v2 v2.2.0 project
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
- `internal/components/text.go`
- `internal/components/frame.go`
- `internal/components/core_test.go`
- `internal/components/helpers_test.go`
- the Go module `charm.land/lipgloss/v2` v2.1.1
- the Go module `github.com/charmbracelet/colorprofile` v0.4.3
- the Go module `github.com/charmbracelet/x/ansi` v0.12.0
- the Go module `golang.org/x/sys` v0.47.0
- 0 texts in `internal/i18n/locales/en.json`
- 0 texts in `internal/i18n/locales/fr.json`
