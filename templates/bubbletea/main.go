// Command bodyshell is a terminal app on Bubble Tea, started from the bubbletea template of create-bodyshell.
package main

import (
	"fmt"
	"os"
	"path/filepath"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/settings"
	"bodyshell/internal/ui"
)

const usage = `Usage: bodyshell [--version | --help]

Runs the app in the terminal. Settings: settings.toml in the app's configuration folder,
or in the folder the BODYSHELL_CONFIG_DIR variable names. NO_COLOR turns colours off,
BODYSHELL_ASCII=1 draws with ASCII symbols.`

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(args []string) error {
	for _, a := range args {
		switch a {
		case "--version", "-v":
			fmt.Println(ui.AppName, ui.Version)
			return nil
		case "--help", "-h":
			fmt.Println(usage)
			return nil
		default:
			return fmt.Errorf("unknown argument %q\n\n%s", a, usage)
		}
	}
	dir, err := settings.Dir(ui.AppSlug, os.LookupEnv)
	if err != nil {
		return err
	}
	path := filepath.Join(dir, settings.FileName)
	c := ui.NewContext(settings.Load(path), path, os.LookupEnv)
	// Bubble Tea gives the terminal back as it found it when the program ends, on Ctrl+C and after a panic.
	_, err = tea.NewProgram(ui.New(c), tea.WithColorProfile(c.Depth.Profile())).Run()
	return err
}
