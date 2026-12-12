// Package i18n holds the texts of the interface in English and in French.
//
// Every text the interface shows is looked up by its key with Catalog.T, or Catalog.Tf for a text with values (fmt
// verbs). A key kept in a table to be translated later goes through Key, so that the tests find it. Keys are
// always written as literals, so that the tests can read them from the code.
// The texts are JSON catalogues in locales, built into the app: en.json and fr.json, and beside them the
// catalogues a module or a component brings, named after their language too (agents.en.json, agents.fr.json). Each
// one holds its texts under their whole key ("page.home": "Home"). i18n_test.go checks that both languages hold the
// same keys.
//
// To add a language: its catalogues beside the French ones, its code in Lang and in languages, a value in
// settings.Languages, and its choice on the Appearance page.
package i18n

import (
	"embed"
	"encoding/json"
	"fmt"
	"maps"
	"strings"
)

// Lang is a language of the interface.
type Lang string

const (
	EN Lang = "en"
	FR Lang = "fr"
)

// languages lists the languages the catalogues are read for.
var languages = []Lang{EN, FR}

//go:embed locales/*.json
var locales embed.FS

// catalogues holds the texts of each language, from every catalogue named after it.
var catalogues = mustLoad()

// en and fr are the English texts, the reference, and the French ones.
var en, fr = catalogues[EN], catalogues[FR]

// mustLoad reads the catalogues: the last part of a file's name says its language (fr.json, agents.fr.json).
func mustLoad() map[Lang]map[string]string {
	out := map[Lang]map[string]string{}
	for _, l := range languages {
		out[l] = map[string]string{}
	}
	entries, err := locales.ReadDir("locales")
	if err != nil {
		panic(fmt.Sprintf("i18n: %v", err))
	}
	for _, e := range entries {
		parts := strings.Split(strings.TrimSuffix(e.Name(), ".json"), ".")
		texts, ok := out[Lang(parts[len(parts)-1])]
		if !ok {
			continue
		}
		data, err := locales.ReadFile("locales/" + e.Name())
		if err != nil {
			panic(fmt.Sprintf("i18n: %s: %v", e.Name(), err))
		}
		var found map[string]string
		if err := json.Unmarshal(data, &found); err != nil {
			panic(fmt.Sprintf("i18n: %s: %v", e.Name(), err))
		}
		maps.Copy(texts, found)
	}
	return out
}

// Catalog gives the texts of one language.
type Catalog struct {
	lang  Lang
	texts map[string]string
}

// For is the catalogue of a language; a language the app does not have gives English.
func For(l Lang) Catalog {
	texts, ok := catalogues[l]
	if !ok {
		l, texts = EN, en
	}
	return Catalog{lang: l, texts: texts}
}

// Lang is the catalogue's language.
func (c Catalog) Lang() Lang { return c.lang }

// T is the text of a key, in English when the language lacks it, and the key itself when English lacks it too.
func (c Catalog) T(key string) string {
	if s, ok := c.texts[key]; ok {
		return s
	}
	if s, ok := en[key]; ok {
		return s
	}
	return key
}

// Tf is the text of a key with its values filled in, as fmt.Sprintf does.
func (c Catalog) Tf(key string, args ...any) string { return fmt.Sprintf(c.T(key), args...) }

// Key marks a key kept in a table and translated with T where it is shown. It returns the key unchanged.
func Key(key string) string { return key }

// Resolve is the language of the interface for a setting: "en", "fr", or "system", which reads LC_ALL,
// LC_MESSAGES then LANG (and the user's language on Windows) and falls back on English when it is not French.
func Resolve(setting string, lookup func(string) (string, bool)) Lang {
	switch setting {
	case string(EN):
		return EN
	case string(FR):
		return FR
	}
	for _, name := range []string{"LC_ALL", "LC_MESSAGES", "LANG"} {
		if v, _ := lookup(name); v != "" && v != "C" && v != "POSIX" {
			return fromLocale(v)
		}
	}
	if v := userLanguage(); v != "" {
		return fromLocale(v)
	}
	return EN
}

// fromLocale reads a locale name such as fr_FR.UTF-8 or fr-CA.
func fromLocale(v string) Lang {
	v = strings.ToLower(v)
	if v == "fr" || strings.HasPrefix(v, "fr_") || strings.HasPrefix(v, "fr-") || strings.HasPrefix(v, "fr.") {
		return FR
	}
	return EN
}
