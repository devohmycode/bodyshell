//go:build !windows

package i18n

// userLanguage is empty outside Windows: LC_ALL, LC_MESSAGES and LANG say it there.
func userLanguage() string { return "" }
