// Command bodyshell is a terminal app on tview and tcell, started from the tview template of create-bodyshell.
package main

import (
	"fmt"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"

	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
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

	// tcell draws 24-bit colours when COLORTERM says so. Windows Terminal draws them without saying it (it sets
	// WT_SESSION): tell tcell, so that it does not replace the palette's colours by near ones.
	if _, set := os.LookupEnv("TCELL_TRUECOLOR"); !set && c.Depth == theme.TrueColor {
		os.Setenv("TCELL_TRUECOLOR", "on")
	}

	shell := ui.New(c)
	// A signal that ends the process (Ctrl+C reaches the app as a key) leaves through the same door as q, so that
	// the terminal is given back as it was.
	signals := make(chan os.Signal, 1)
	signal.Notify(signals, os.Interrupt, syscall.SIGTERM)
	go func() {
		<-signals
		shell.Stop()
	}()
	return shell.Run()
}
