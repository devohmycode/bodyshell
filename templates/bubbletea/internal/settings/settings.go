// Package settings keeps the appearance settings in settings.toml, in the app's configuration folder:
// %APPDATA%\<slug> on Windows, $XDG_CONFIG_HOME/<slug> or ~/.config/<slug> on Linux, ~/Library/Application
// Support/<slug> on macOS, or the folder BODYSHELL_CONFIG_DIR names.
package settings

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strconv"

	"github.com/BurntSushi/toml"
)

// EnvConfigDir points the app at another configuration folder (tests use it).
const EnvConfigDir = "BODYSHELL_CONFIG_DIR"

// FileName is the name of the settings file in the configuration folder.
const FileName = "settings.toml"

// The values each setting takes; the first one is its default.
var (
	Themes    = []string{"system", "dark", "light"}
	Languages = []string{"system", "en", "fr"}
	SymbolSet = []string{"unicode", "ascii"}
)

// Settings are the appearance settings, as settings.toml keeps them.
type Settings struct {
	Theme    string // system, dark, light
	Language string // system, en, fr
	Symbols  string // unicode, ascii
	Pane     bool   // whether the navigation pane is unfolded
}

// Defaults are the settings of a first launch.
func Defaults() Settings {
	return Settings{Theme: Themes[0], Language: Languages[0], Symbols: SymbolSet[0], Pane: true}
}

// Dir is the configuration folder of the app called slug: the folder BODYSHELL_CONFIG_DIR names, else the user's
// configuration folder followed by the slug.
func Dir(slug string, lookup func(string) (string, bool)) (string, error) {
	if dir, ok := lookup(EnvConfigDir); ok && dir != "" {
		return dir, nil
	}
	base, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(base, slug), nil
}

// Load reads a settings file. A missing or unreadable file gives the defaults; a value the app does not know, or a
// key of the wrong type, is replaced by its default.
func Load(path string) Settings {
	s := Defaults()
	var raw map[string]any
	if _, err := toml.DecodeFile(path, &raw); err != nil {
		return s
	}
	pick := func(key string, allowed []string, into *string) {
		if v, ok := raw[key].(string); ok && slices.Contains(allowed, v) {
			*into = v
		}
	}
	pick("theme", Themes, &s.Theme)
	pick("language", Languages, &s.Language)
	pick("symbols", SymbolSet, &s.Symbols)
	if v, ok := raw["pane"].(bool); ok {
		s.Pane = v
	}
	return s
}

// Save writes the settings beside the file first, then moves the copy over it, so that a crash never leaves half a
// file. It creates the folder when needed.
func Save(path string, s Settings) error {
	if !slices.Contains(Themes, s.Theme) || !slices.Contains(Languages, s.Language) || !slices.Contains(SymbolSet, s.Symbols) {
		return errors.New("settings: a value is not one the app knows")
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	line := func(kv, comment string) string { return fmt.Sprintf("%-21s # %s\n", kv, comment) }
	text := "# Appearance settings, written by the app when one changes.\n" +
		line("theme = "+strconv.Quote(s.Theme), "system, dark, light") +
		line("language = "+strconv.Quote(s.Language), "system, en, fr") +
		line("symbols = "+strconv.Quote(s.Symbols), "unicode, ascii") +
		line("pane = "+strconv.FormatBool(s.Pane), "whether the navigation pane is unfolded")
	tmp, err := os.CreateTemp(filepath.Dir(path), FileName+".*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name()) // nothing left behind when the move fails
	if _, err := tmp.WriteString(text); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), path)
}
