package theme

import "strings"

// EnvASCII turns the ASCII symbols on when it is set to anything but "" or "0".
const EnvASCII = "BODYSHELL_ASCII"

// ForcedASCII tells whether the environment asks for ASCII whatever the setting says: BODYSHELL_ASCII, or a
// terminal without UTF-8. On Windows the console takes UTF-8; elsewhere the first of LC_ALL, LC_CTYPE and LANG that
// is set must name UTF-8 (none set at all counts as UTF-8).
func ForcedASCII(lookup LookupFunc, goos string) bool {
	if v, _ := lookup(EnvASCII); v != "" && v != "0" {
		return true
	}
	if goos == "windows" {
		return false
	}
	for _, name := range []string{"LC_ALL", "LC_CTYPE", "LANG"} {
		if v, _ := lookup(name); v != "" {
			v = strings.ToLower(v)
			return !strings.Contains(v, "utf-8") && !strings.Contains(v, "utf8")
		}
	}
	return false
}
