package theme

import "testing"

func TestASCIIWhenAskedOrWithoutUTF8(t *testing.T) {
	cases := []struct {
		vars map[string]string
		goos string
		want bool
	}{
		{map[string]string{EnvASCII: "1"}, "windows", true},
		{map[string]string{EnvASCII: "0", "LANG": "fr_FR.UTF-8"}, "linux", false},
		{map[string]string{"LANG": "C"}, "linux", true},
		{map[string]string{"LC_ALL": "en_US.utf8", "LANG": "C"}, "linux", false},
		{map[string]string{"LC_CTYPE": "POSIX"}, "darwin", true},
		{map[string]string{}, "linux", false},
		{map[string]string{"LANG": "C"}, "windows", false},
	}
	for _, c := range cases {
		if got := ForcedASCII(env(c.vars), c.goos); got != c.want {
			t.Errorf("%v on %s: got %v, want %v", c.vars, c.goos, got, c.want)
		}
	}
}
