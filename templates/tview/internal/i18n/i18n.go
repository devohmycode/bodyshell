// Package i18n holds the texts of the interface in English and in French.
//
// Every text the interface shows is looked up by its key with Catalog.T, or Catalog.Tf for a text with values (fmt
// verbs). A key kept in a table to be translated later goes through Key, so that the tests find it. Keys are
// always written as literals, so that i18n_test.go can read them from the code.
// The English texts are in en.go, the French ones in fr.go; i18n_test.go checks that both hold the same keys, that
// every key the code uses exists and that no text is left unused.
//
// To add a language: a map like fr.go, its code in Lang and in catalogues, a value in settings.Languages, and its
// choice on the Appearance page.
package i18n

import (
	"fmt"
	"strings"
)

// Lang is a language of the interface.
type Lang string

const (
	EN Lang = "en"
	FR Lang = "fr"
)

var catalogues = map[Lang]map[string]string{EN: en, FR: fr}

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
