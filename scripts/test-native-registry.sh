#!/usr/bin/env bash
# Installs every item of a native registry (registry/<stack>, Bodyshell's own item format) with create-bodyshell built
# from this repository, into two projects:
#
#   - a project made by create-bodyshell with the profile `minimal`, to which every item is added one by one;
#   - a project not made by create-bodyshell (`cargo new`, `uv init`, `flutter create`, `go mod init`, a WinUI 3, an
#     Avalonia, a Terminal.Gui, an Ink, an OpenTUI, a CMake, a Vite and Solid or an Angular project written by hand, set
#     up as the registry's base item says), to which
#     the base item, then every item, is added one by one.
#
# Both must build without a warning and pass their tests, and adding every item a second time must change nothing.
# zgx's items are Luau: there the tests are zgx's lint and a page of every component built headless
# (scripts/native-registry/zgx). winui's are C# and XAML: there the test is a page of every component, shown once in
# the app's window (scripts/native-registry/winui). flutter's are Dart: `flutter analyze` must find no issue, and the
# tests the items bring must pass. avalonia's are C# and AXAML too: there the hand-written project gets a window of
# every component and tests that drive it on Avalonia's headless platform (scripts/native-registry/avalonia).
# terminalgui's are C#: there the hand-written project gets a screen of every component and tests that drive it on a
# simulated terminal (scripts/native-registry/terminalgui). textual's are Python on Textual: there both projects get a
# test that drives every component, in English and in French, with Unicode and ASCII symbols, in truecolor and in 16
# colours (scripts/native-registry/textual). bubbletea's and tview's are Go: Go has no warning, so `go vet` must find
# nothing and gofmt nothing to reformat, and the tests the items bring must pass. ink's are TypeScript on Ink and React: there
# both projects get a screen of every component and tests that drive it on Ink's test terminal, with Unicode and ASCII
# symbols, in English and in French, the demo agent playing into the agent components (scripts/native-registry/ink).
# opentui's are TypeScript on OpenTUI and React, run by Bun: the same screen and tests, drawn by OpenTUI's test
# renderer, with Bun installing, type-checking and testing (scripts/native-registry/opentui). angular's are standalone
# Angular components: there the hand-written app (as `ng new` makes it) gets a page of every base component and tests
# that render it in jsdom, in English and in French, and the builder's warnings fail the build
# (scripts/native-registry/angular). ftxui's are C++ on FTXUI,
# built with CMake: both projects build with warnings as errors in their own code and pass their tests under CTest; the
# hand-written project (scripts/native-registry/ftxui) gets a test that draws every component on FTXUI's screen in
# memory, with Unicode and ASCII symbols, in English and in French, the demo agent playing into a conversation.
# solid's are TypeScript on SolidJS and Tailwind CSS: there the Vite app written by hand gets a page of every
# component and tests that drive it in Chromium, keyboard, words in English and in French and an accessibility audit
# in both themes (scripts/native-registry/solid); the project made by create-bodyshell has its build and verify.
#
#   scripts/test-native-registry.sh angular|avalonia|bubbletea|dioxus|egui|flutter|ftxui|gpui|gpui-ce|ink|opentui|pyside|ratatui|slint|solid|terminalgui|textual|tview|winui|zgx [work-folder]
#
# The tool is built in a copy of packages/create-bodyshell inside the work folder, so that other builds of it are left
# alone. The Rust projects share one Cargo target folder: $CARGO_TARGET_DIR, or `target` in the work folder, which
# a new run keeps.
set -euo pipefail

stack=${1:?usage: test-native-registry.sh <stack> [work-folder]}
root=$(cd "$(dirname "$0")/.." && pwd)
registry="$root/registry/$stack"
work=${2:-$(mktemp -d)}
mkdir -p "$work"
work=$(cd "$work" && pwd)

fail() {
  [ -n "${GITHUB_ACTIONS:-}" ] && echo "::error::registry/$stack: $*"
  echo "registry/$stack: $*" >&2
  exit 1
}

[ -f "$registry/registry.json" ] || fail "no registry.json: run \"create-bodyshell registry\" first"

# --- What each native stack needs. A new native stack adds its case here.
case "$stack" in
  gpui-ce)
    ecosystem=cargo
    # A Rust binary as `cargo new` makes it, with the toolkit as the base item's docs ask: the code calls it gpui_kit.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      printf 'gpui-kit = { package = "%s", version = "%s" }\n' "$2" "$3" >> "$1/Cargo.toml"
    }
    # The modules the items brought, declared in src/main.rs: the base's as its docs say, and `mod ai;` as the agent
    # components' src/ai/mod.rs says. Nothing calls them, so those the base's docs mark are allowed dead code.
    declare_modules() { # <folder>
      {
        echo 'mod controls;'
        echo '#[allow(dead_code)]'
        echo 'mod accent;'
        echo '#[allow(dead_code)]'
        echo 'mod i18n;'
        echo '#[allow(dead_code)]'
        echo 'mod theme;'
        if [ -f "$1/src/ai/mod.rs" ]; then echo 'mod ai;'; fi
        echo
        echo 'fn main() {}'
      } > "$1/src/main.rs"
    }
    ;;
  gpui)
    ecosystem=cargo
    # A Rust binary as `cargo new` makes it, with the toolkit, and its test support for the tests the dialog and the
    # tooltip carry, as the base item's docs ask.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      printf '%s = "%s"\n\n[dev-dependencies]\n%s = { version = "%s", features = ["test-support"] }\n' "$2" "$3" "$2" "$3" >> "$1/Cargo.toml"
    }
    # The base's modules, declared in src/main.rs as its docs say. Nothing calls them, so those the base's docs mark
    # are allowed dead code.
    declare_modules() { # <folder>
      {
        echo 'mod controls;'
        echo '#[allow(dead_code)]'
        echo 'mod accent;'
        echo '#[allow(dead_code)]'
        echo 'mod i18n;'
        echo '#[allow(dead_code)]'
        echo 'mod theme;'
        echo
        echo 'fn main() {}'
      } > "$1/src/main.rs"
    }
    ;;
  egui)
    ecosystem=cargo
    # A Rust binary as `cargo new` makes it, with eframe, and egui's harness for the tests the components carry, as
    # the base item's docs ask.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      printf '%s = "%s"\n\n[dev-dependencies]\negui_kittest = { version = "%s", features = ["eframe"] }\n' "$2" "$3" "$3" >> "$1/Cargo.toml"
    }
    # The base's modules, declared in src/main.rs as its docs say. Nothing calls them, so those the base's docs mark
    # are allowed dead code.
    declare_modules() { # <folder>
      {
        echo 'mod widgets;'
        echo '#[allow(dead_code)]'
        echo 'mod i18n;'
        echo '#[allow(dead_code)]'
        echo 'mod icons;'
        echo '#[allow(dead_code)]'
        echo 'mod theme;'
        echo
        echo 'fn main() {}'
      } > "$1/src/main.rs"
    }
    ;;
  ratatui)
    ecosystem=cargo
    # A Rust binary as `cargo new` makes it, with Ratatui as the base item's docs ask: its default features bring
    # crossterm, which the components read keys from.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      printf '%s = "%s"\n' "$2" "$3" >> "$1/Cargo.toml"
    }
    # The base's modules, declared in src/main.rs as its docs say, and `mod agent;` as the agent components'
    # src/agent/mod.rs says. Nothing calls them, so those the base's docs mark are allowed dead code.
    declare_modules() { # <folder>
      {
        echo 'mod components;'
        echo '#[allow(dead_code)]'
        echo 'mod i18n;'
        echo '#[allow(dead_code)]'
        echo 'mod symbols;'
        echo '#[allow(dead_code)]'
        echo 'mod text;'
        echo '#[allow(dead_code)]'
        echo 'mod theme;'
        if [ -f "$1/src/agent/mod.rs" ]; then
          echo '#[allow(dead_code)]'
          echo 'mod agent;'
        fi
        echo
        echo 'fn main() {}'
      } > "$1/src/main.rs"
    }
    ;;
  bubbletea)
    ecosystem=go
    # A Go module as `go mod init` makes it, its path in several parts as a real one's, requiring Bubble Tea as the
    # base item's docs ask.
    fresh_project() { # <folder> <toolkit module> <toolkit version>
      mkdir -p "$1"
      (
        cd "$1"
        go mod init example.com/native/app
        printf 'package main\n\nfunc main() {}\n' > main.go
        go get "$2@$3"
      )
    }
    # The modules the new ones require and go.sum, as the base item's docs say, and a main that draws with the base:
    # the theme at the terminal's depth, a frame, and a text of a component's catalogue in French.
    declare_modules() { # <folder>
      cat > "$1/main.go" <<'EOF'
package main

import (
	"fmt"
	"os"
	"strings"

	"example.com/native/app/internal/components"
	"example.com/native/app/internal/i18n"
	"example.com/native/app/internal/theme"
)

func main() {
	depth, _ := theme.DetectDepth(os.LookupEnv)
	t := theme.New(true, depth, theme.SymbolsFor(false))
	box := components.Frame{Title: i18n.For(i18n.FR).T("agent.assistant"), Border: t.Border, Header: t.Bold}
	fmt.Println(strings.Join(box.Render(t.Sym, []string{" native app"}, 24, 0), "\n"))
}
EOF
      (cd "$1" && go mod tidy)
    }
    ;;
  tview)
    ecosystem=go
    # A Go module as `go mod init` makes it, its path in several parts as a real one's, requiring tview as the base
    # item's docs ask.
    fresh_project() { # <folder> <toolkit module> <toolkit version>
      mkdir -p "$1"
      (
        cd "$1"
        go mod init example.com/native/app
        printf 'package main\n\nfunc main() {}\n' > main.go
        go get "$2@$3"
      )
    }
    # The modules the new ones require and go.sum, as the base item's docs say, and a main that draws with the base on
    # tcell's simulation screen: the theme at the terminal's depth given to tview, and a card titled with a text of a
    # component's catalogue in French.
    declare_modules() { # <folder>
      cat > "$1/main.go" <<'EOF'
package main

import (
	"fmt"
	"os"
	"strings"

	"github.com/gdamore/tcell/v2"

	"example.com/native/app/internal/components"
	"example.com/native/app/internal/i18n"
	"example.com/native/app/internal/theme"
)

func main() {
	depth, _ := theme.DetectDepth(os.LookupEnv)
	t := theme.New(true, depth, theme.SymbolsFor(false))
	t.Install()
	screen := tcell.NewSimulationScreen("UTF-8")
	if err := screen.Init(); err != nil {
		panic(err)
	}
	defer screen.Fini()
	screen.SetSize(24, 3)
	card := components.NewCard(&t).Set(i18n.For(i18n.FR).T("agent.assistant"), "native app")
	card.SetRect(0, 0, 24, 3)
	card.Draw(screen)
	screen.Show()
	cells, w, h := screen.GetContents()
	for y := range h {
		var row strings.Builder
		for x := range w {
			if r := cells[y*w+x].Runes; len(r) > 0 {
				row.WriteString(string(r))
			} else {
				row.WriteByte(' ')
			}
		}
		fmt.Println(strings.TrimRight(row.String(), " "))
	}
}
EOF
      (cd "$1" && go mod tidy)
    }
    ;;
  zgx)
    ecosystem=luau
    template="$root/templates/zgx"
    # A Rust host for an interface in Luau, as `cargo new` makes it and the base item's docs ask: zgx's crates at the
    # template's rev with zgx's patches, its dependencies optimized, LUAU_CXXFLAGS (all copied from the template, which
    # also keeps one compiled build for both projects), and the host loading ui/app.luau and its words.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      {
        grep -E '^zgx(-desktop|-script)? = ' "$template/Cargo.toml"
        echo
        awk '/^\[/ { keep = ($0 ~ /^\[(patch\.crates-io|profile\.)/) } keep' "$template/Cargo.toml"
      } >> "$1/Cargo.toml"
      mkdir -p "$1/.cargo" "$1/ui"
      cp "$template/.cargo/config.toml" "$1/.cargo/"
      cat > "$1/src/main.rs" <<'RUST'
use std::{path::Path, time::Duration};
use zgx_desktop::{Application, WindowOptions};
use zgx_script::ScriptHost;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let ui = Path::new(env!("CARGO_MANIFEST_DIR")).join("ui");
    Application::new()
        .window(WindowOptions { title: "native_app".into(), ..Default::default() })
        .run(move |cx| {
            let host = ScriptHost::new(&cx.ui.runtime, ui.join("app.luau")).i18n(ui.join("locales"), "en");
            let _ = host.reload();
            cx.tasks.spawn(host.watch(Duration::from_millis(250)));
            cx.render(host.view());
        })
}
RUST
      printf '{\n\t"languageMode": "strict",\n\t"aliases": { "ds": "./ds" }\n}\n' > "$1/ui/.luaurc"
      printf 'local ds = require("@ds/components")\nds.setup()\n\nreturn ui.column { p = "$space.4", ds.Text { "native_app" } }\n' > "$1/ui/app.luau"
    }
    # The versions the template locks, zgx's among them (Cargo.lock decides the toolkit's version for add).
    lock() { cp "$template/Cargo.lock" "$1/" && (cd "$1" && cargo update --workspace); }
    # A zgx app takes the components from ui/ds/components.luau, which the items fill in: nothing to declare.
    declare_modules() { :; }
    # The page of every component and its test (scripts/native-registry/zgx), which build_and_test copies in.
    tests="$root/scripts/native-registry/zgx"
    ;;
  pyside)
    ecosystem=pip
    # A Python package as `uv init --package` makes it, depending on the toolkit, with pytest for its tests.
    fresh_project() { # <folder> <toolkit distribution> <toolkit version>
      uv init --quiet --package --vcs none --name native-app "$1"
      printf '.venv/\n__pycache__/\n.pytest_cache/\n' > "$1/.gitignore"
      (cd "$1" && uv add --quiet "$2$3" && uv add --quiet --dev "pytest>=9.2,<10")
    }
    # Nothing calls the items: a test loads every QML file they brought, set up as the base's docs say.
    declare_modules() { # <folder>
      write_probe "$1" native_app
    }
    # The project made by create-bodyshell gets the same test, beside its own.
    made_tests() { # <folder>
      write_probe "$1" made
    }
    ;;
  textual)
    ecosystem=pip
    # A Python package as `uv init --package` makes it, depending on the toolkit, with pytest for its tests.
    fresh_project() { # <folder> <toolkit distribution> <toolkit version>
      uv init --quiet --package --vcs none --name native-app "$1"
      printf '.venv/\n__pycache__/\n.pytest_cache/\n' > "$1/.gitignore"
      (cd "$1" && uv add --quiet "$2$3" && uv add --quiet --dev "pytest>=9.2,<10")
    }
    # Nothing calls the items: a test (scripts/native-registry/textual) sets the base up as its docs say and drives
    # every component, in both languages, both symbol sets and both colour depths.
    declare_modules() { # <folder>
      write_textual_probe "$1" native_app
    }
    # The project made by create-bodyshell gets the same test, beside its own.
    made_tests() { # <folder>
      write_textual_probe "$1" made
    }
    ;;
  slint)
    ecosystem=cargo
    # A Rust binary as `cargo new` makes it, with Slint and slint-build at the toolkit's version, and the build script
    # the base item's docs give.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      printf '%s = "%s"\n\n[build-dependencies]\nslint-build = "%s"\n' "$2" "$3" "$3" >> "$1/Cargo.toml"
      cat > "$1/build.rs" <<'EOF'
fn main() {
    let config = slint_build::CompilerConfiguration::new()
        .with_style("fluent".into())
        .with_bundled_translations("locales")
        .with_default_translation_context(slint_build::DefaultTranslationContext::None);
    slint_build::compile_with_config("ui/app.slint", config).expect("the .slint files compile");
}
EOF
    }
    # The entry file and src/main.rs, as the base's docs say. Slint checks every file ui/components.slint exports, so
    # one import brings them all; main gives the window its palettes and the French texts.
    declare_modules() { # <folder>
      cat > "$1/ui/app.slint" <<'EOF'
import { Theme, Colors } from "theme.slint";
import { FocusRing } from "components.slint";

export { Theme, Colors }

export component AppWindow inherits Window {
    background: Theme.c.window-bg;
    FocusRing { }
}
EOF
      cat > "$1/src/main.rs" <<'EOF'
slint::include_modules!();

#[allow(dead_code)]
mod i18n;
#[allow(dead_code)]
mod theme;

fn main() -> Result<(), slint::PlatformError> {
    let ui = AppWindow::new()?;
    let palette = ui.global::<Theme>();
    palette.set_light(theme::Palette::light().for_window(false).to_slint());
    palette.set_dark(theme::Palette::dark().for_window(false).to_slint());
    i18n::select(i18n::Lang::Fr);
    ui.run()
}
EOF
    }
    ;;
  dioxus)
    ecosystem=cargo
    # A Rust binary as `cargo new` makes it, with Dioxus and the features the base item's docs give.
    fresh_project() { # <folder> <toolkit crate> <toolkit version>
      cargo new --vcs none --bin --name native_app "$1"
      printf '%s = { version = "%s", default-features = false, features = ["desktop", "macro", "html", "signals", "hooks", "launch", "document"] }\n' "$2" "$3" >> "$1/Cargo.toml"
    }
    # The base's modules, declared in src/main.rs as its docs say, and the page's head built from the items' style
    # sheets and scripts (no window opens).
    declare_modules() { # <folder>
      cat > "$1/src/main.rs" <<'EOF'
mod components;
#[allow(dead_code)]
mod i18n;

fn main() {
    let head = format!("<style>{}{}</style>{}", components::TOKENS, components::style(), components::scripts());
    println!("{} bytes of head", head.len());
}
EOF
    }
    ;;
  winui)
    ecosystem=nuget
    project="$root/scripts/native-registry/winui"
    # A WinUI 3 app written by hand, as small as `dotnet new winui` makes one (whose templates a machine may not have),
    # on the template's versions of the Windows App SDK and its build tools.
    fresh_project() { # <folder> <toolkit package> <toolkit versions>
      local props="$root/templates/winui/Directory.Packages.props" sdk tools
      sdk=$(sed -n 's/.*Include="Microsoft.WindowsAppSDK" Version="\([^"]*\)".*/\1/p' "$props")
      tools=$(sed -n 's/.*Include="Microsoft.Windows.SDK.BuildTools" Version="\([^"]*\)".*/\1/p' "$props")
      mkdir -p "$1"
      cp "$project/project/App.xaml" "$project/project/App.xaml.cs" "$1/"
      sed -e "s/@WINDOWSAPPSDK@/$sdk/" -e "s/@BUILDTOOLS@/$tools/" "$project/project/NativeApp.csproj" > "$1/NativeApp.csproj"
      printf 'bin/
obj/
smoke.log
' > "$1/.gitignore"
    }
    # The theme merged last into App.xaml and the accent applied at start, as the base item's docs say, and a page of
    # every component as the window's content.
    declare_modules() { # <folder>
      sed -i 's|^\( *\)</ResourceDictionary.MergedDictionaries>|\1    <ResourceDictionary Source="Styles/Theme.xaml" />\n&|' "$1/App.xaml"
      cp "$project/wired/App.xaml.cs" "$project/wired/MainPage.xaml" "$project/wired/MainPage.xaml.cs" "$1/"
    }
    ;;
  avalonia)
    ecosystem=nuget
    project="$root/scripts/native-registry/avalonia"
    props="$root/templates/avalonia/Directory.Packages.props"
    # The tests of the hand-written project, a project of their own beside the app's.
    dotnet_tests=Tests/NativeApp.Tests.csproj
    # An Avalonia app written by hand, as small as `dotnet new avalonia.app` makes one, on the template's version of
    # Avalonia, its App.axaml already holding the base's theme as its docs say: each component's look goes in after it.
    fresh_project() { # <folder> <toolkit package> <toolkit versions>
      local avalonia
      avalonia=$(sed -n 's/.*<AvaloniaVersion>\([^<]*\)<.*/\1/p' "$props")
      mkdir -p "$1"
      cp "$project/project/App.axaml" "$project/project/App.axaml.cs" "$project/project/MainWindow.axaml" \
        "$project/project/MainWindow.axaml.cs" "$project/project/Program.cs" "$project/project/global.json" "$1/"
      sed "s/@AVALONIA@/$avalonia/" "$project/project/NativeApp.csproj" > "$1/NativeApp.csproj"
      printf 'bin/\nobj/\n' > "$1/.gitignore"
    }
    # The texts attached at start and every window tracked, as the base item's docs say, a window of every component,
    # and its tests, on the template's versions of Avalonia.Headless and xunit.v3.
    declare_modules() { # <folder>
      local avalonia xunit
      avalonia=$(sed -n 's/.*<AvaloniaVersion>\([^<]*\)<.*/\1/p' "$props")
      xunit=$(sed -n 's/.*Include="xunit.v3" Version="\([^"]*\)".*/\1/p' "$props")
      cp "$project/wired/App.axaml.cs" "$project/wired/MainWindow.axaml" "$project/wired/MainWindow.axaml.cs" "$1/"
      mkdir -p "$1/Tests"
      cp "$project/wired/Tests/ComponentsTests.cs" "$1/Tests/"
      sed -e "s/@AVALONIA@/$avalonia/" -e "s/@XUNIT@/$xunit/" "$project/wired/Tests/NativeApp.Tests.csproj" > "$1/$dotnet_tests"
    }
    ;;
  terminalgui)
    ecosystem=nuget
    project="$root/scripts/native-registry/terminalgui"
    template="$root/templates/terminalgui"
    props="$template/Directory.Packages.props"
    # The tests of the hand-written project, a project of their own beside the app's.
    dotnet_tests=Tests/NativeApp.Tests.csproj
    # A console app written by hand, as `dotnet new console` makes one, on the template's versions of Terminal.Gui and
    # System.Text.Json and its SDK, its palettes and texts embedded as the base item's docs say.
    fresh_project() { # <folder> <toolkit package> <toolkit versions>
      local terminalgui json
      terminalgui=$(sed -n 's/.*Include="Terminal.Gui" Version="\([^"]*\)".*/\1/p' "$props")
      json=$(sed -n 's/.*Include="System.Text.Json" Version="\([^"]*\)".*/\1/p' "$props")
      mkdir -p "$1"
      cp "$project/project/Program.cs" "$template/global.json" "$1/"
      sed -e "s/@TERMINALGUI@/$terminalgui/" -e "s/@SYSTEMTEXTJSON@/$json/" "$project/project/NativeApp.csproj" \
        > "$1/NativeApp.csproj"
      printf 'bin/\nobj/\nTestResults/\n' > "$1/.gitignore"
    }
    # The app set up as the base item's docs say, with a screen of every component, and its tests on a simulated
    # terminal, on the template's version of xunit.v3.
    declare_modules() { # <folder>
      local xunit
      xunit=$(sed -n 's/.*Include="xunit.v3" Version="\([^"]*\)".*/\1/p' "$props")
      cp "$project/wired/Program.cs" "$project/wired/Showcase.cs" "$1/"
      mkdir -p "$1/Tests"
      cp "$project/wired/Tests/ShowcaseHost.cs" "$project/wired/Tests/ShowcaseTests.cs" "$1/Tests/"
      sed "s/@XUNIT@/$xunit/" "$project/wired/Tests/NativeApp.Tests.csproj" > "$1/$dotnet_tests"
    }
    ;;
  ink)
    ecosystem=npm
    project="$root/scripts/native-registry/ink"
    template="$root/templates/ink"
    # A Node package written by hand, as one starts an Ink app in TypeScript: Ink at the version the items are written
    # for, and the template's versions of TypeScript, of the types and of Ink's test library, with its compiler options.
    # React is not there: the base item adds it.
    fresh_project() { # <folder> <toolkit package> <toolkit versions>
      mkdir -p "$1/src"
      cp "$project/project/src/main.tsx" "$1/src/"
      cp "$template/tsconfig.json" "$template/tsconfig.test.json" "$1/"
      node -e '
        const fs = require("fs");
        const [from, to, template, ink] = process.argv.slice(1);
        const dev = JSON.parse(fs.readFileSync(template, "utf8")).devDependencies;
        const fill = { INK: ink, TYPES_NODE: dev["@types/node"], TYPES_REACT: dev["@types/react"], INK_TESTING_LIBRARY: dev["ink-testing-library"], TYPESCRIPT: dev.typescript };
        fs.writeFileSync(to, fs.readFileSync(from, "utf8").replace(/@([A-Z_]+)@/g, (_, name) => fill[name]));
      ' "$project/project/package.json" "$1/package.json" "$template/package.json" "$3"
      printf 'node_modules/\ndist/\n' > "$1/.gitignore"
    }
    # The base item alone: the package builds before any component brings a text to the catalogues.
    base_alone() { # <folder>
      (cd "$1" && npm install --no-audit --no-fund && npm run build)
    }
    # The app set up as the base item's docs say, around a screen of every component, and the tests that drive it.
    declare_modules() { # <folder>
      mkdir -p "$1/test"
      cp "$project/wired/src/main.tsx" "$project/wired/src/showcase.tsx" "$1/src/"
      cp "$project/wired/test/showcase.test.tsx" "$1/test/"
    }
    # The project made by create-bodyshell gets the same screen and its tests, beside its own.
    made_tests() { # <folder>
      cp "$project/wired/src/showcase.tsx" "$1/src/"
      cp "$project/wired/test/showcase.test.tsx" "$1/test/"
    }
    ;;
  opentui)
    ecosystem=npm
    # Bun installs, type-checks and tests, in place of npm.
    node_tool=bun
    project="$root/scripts/native-registry/opentui"
    template="$root/templates/opentui"
    # A Bun package written by hand, as one starts an OpenTUI app on its core: OpenTUI at the version the items are
    # written for, and the template's versions of TypeScript and of the types, with its compiler options. React and
    # OpenTUI's React renderer are not there: the base item adds them.
    fresh_project() { # <folder> <toolkit package> <toolkit version>
      mkdir -p "$1/src"
      cp "$project/project/src/main.tsx" "$1/src/"
      cp "$template/tsconfig.json" "$1/"
      node -e '
        const fs = require("fs");
        const [from, to, template, core] = process.argv.slice(1);
        const dev = JSON.parse(fs.readFileSync(template, "utf8")).devDependencies;
        const fill = { OPENTUI_CORE: core, TYPES_BUN: dev["@types/bun"], TYPES_REACT: dev["@types/react"], TYPESCRIPT: dev.typescript };
        fs.writeFileSync(to, fs.readFileSync(from, "utf8").replace(/@([A-Z_]+)@/g, (_, name) => fill[name]));
      ' "$project/project/package.json" "$1/package.json" "$template/package.json" "$3"
      printf 'node_modules/\n' > "$1/.gitignore"
    }
    # The base item alone: the package type-checks before any component brings a text to the catalogues.
    base_alone() { # <folder>
      (cd "$1" && bun install && bun run typecheck)
    }
    # The app set up as the base item's docs say, around a screen of every component, and the tests that drive it.
    declare_modules() { # <folder>
      mkdir -p "$1/test"
      cp "$project/wired/src/main.tsx" "$project/wired/src/showcase.tsx" "$1/src/"
      cp "$project/wired/test/showcase.test.tsx" "$1/test/"
    }
    # The project made by create-bodyshell gets the same screen and its tests, beside its own.
    made_tests() { # <folder>
      cp "$project/wired/src/showcase.tsx" "$1/src/"
      cp "$project/wired/test/showcase.test.tsx" "$1/test/"
    }
    ;;
  angular)
    ecosystem=npm
    # The Angular builder reports what it lets through (a budget passed, a template's diagnostic) as warnings.
    build_warning='\[WARNING\]'
    project="$root/scripts/native-registry/angular"
    template="$root/templates/angular"
    # An Angular app as `ng new` makes it (zoneless, strict, tested by Vitest in jsdom), with Tailwind CSS 4 as the base
    # item's docs ask: Angular and its tools at the template's versions, which the items' range takes.
    fresh_project() { # <folder> <toolkit package> <toolkit version>
      cp -R "$project/project/." "$1/"
      node -e '
        const fs = require("fs");
        const [from, to, template] = process.argv.slice(1);
        const pkg = JSON.parse(fs.readFileSync(template, "utf8"));
        const deps = pkg.dependencies, dev = pkg.devDependencies;
        const fill = {
          ANGULAR: deps["@angular/common"], ANGULAR_CORE: deps["@angular/core"], RXJS: deps.rxjs, TSLIB: deps.tslib,
          ANGULAR_BUILD: dev["@angular/build"], ANGULAR_CLI: dev["@angular/cli"], ANGULAR_COMPILER_CLI: dev["@angular/compiler-cli"],
          TAILWINDCSS: dev.tailwindcss, TAILWINDCSS_POSTCSS: dev["@tailwindcss/postcss"], POSTCSS: dev.postcss, TYPESCRIPT: dev.typescript,
        };
        fs.writeFileSync(to, fs.readFileSync(from, "utf8").replace(/@([A-Z_]+)@/g, (_, name) => fill[name]));
      ' "$project/project/package.json" "$1/package.json" "$template/package.json"
      printf 'node_modules/\ndist/\n.angular/\nout-tsc/\n' > "$1/.gitignore"
    }
    # The base item alone: the app builds and passes its test before any component brings a text to the catalogues.
    base_alone() { # <folder>
      (cd "$1" && npm install --no-audit --no-fund && npm run build && npm test)
    }
    # The app set up as the base item's docs say (the packages the items added installed, the theme after Tailwind),
    # around a page of every base component, and the tests that render it. The page of all 24 needs more than the
    # 500 kB `ng new` warns over: the app's budget warns at 1 MB, where it fails.
    declare_modules() { # <folder>
      (cd "$1" && npm install --no-audit --no-fund)
      cp "$project/wired/src/styles.css" "$1/src/"
      cp "$project/wired/src/app/app.ts" "$project/wired/src/app/showcase.ts" "$project/wired/src/app/app.spec.ts" "$1/src/app/"
    }
    ;;
  solid)
    ecosystem=npm
    project="$root/scripts/native-registry/solid"
    template="$root/templates/solid"
    # A Vite app written by hand on SolidJS and Tailwind CSS 4: SolidJS at the version the items are written for, and
    # the template's versions of Vite, its Solid and Tailwind plugins, tw-animate-css, TypeScript, the types and
    # Playwright with its accessibility audit, with the template's compiler options.
    fresh_project() { # <folder> <toolkit package> <toolkit version>
      mkdir -p "$1/src"
      cp "$project/project/index.html" "$project/project/vite.config.ts" "$template/tsconfig.json" "$1/"
      cp "$project/project/src/index.css" "$project/project/src/main.tsx" "$1/src/"
      node -e '
        const fs = require("fs");
        const [from, to, template, solid] = process.argv.slice(1);
        const dev = JSON.parse(fs.readFileSync(template, "utf8")).devDependencies;
        const fill = {
          SOLID: solid, AXE_CORE_PLAYWRIGHT: dev["@axe-core/playwright"], PLAYWRIGHT_TEST: dev["@playwright/test"],
          TAILWINDCSS_VITE: dev["@tailwindcss/vite"], TYPES_NODE: dev["@types/node"], TAILWINDCSS: dev.tailwindcss,
          TW_ANIMATE_CSS: dev["tw-animate-css"], TYPESCRIPT: dev.typescript, VITE: dev.vite,
          VITE_PLUGIN_SOLID: dev["vite-plugin-solid"],
        };
        fs.writeFileSync(to, fs.readFileSync(from, "utf8").replace(/@([A-Z_]+)@/g, (_, name) => fill[name]));
      ' "$project/project/package.json" "$1/package.json" "$template/package.json" "$3"
      printf 'node_modules/\ndist/\ntest-results/\nplaywright-report/\n' > "$1/.gitignore"
    }
    # The base item alone: the app builds, its stylesheet importing the base after Tailwind CSS and tw-animate-css.
    # No lock file yet: the components add their packages to package.json after it.
    base_alone() { # <folder>
      cp "$project/wired/src/index.css" "$1/src/"
      (cd "$1" && npm install --no-audit --no-fund --no-package-lock && npm run build)
    }
    # The app set up as the base item's docs say, around a page of every component, and the tests that drive it in
    # Chromium.
    declare_modules() { # <folder>
      mkdir -p "$1/tests"
      cp "$project/wired/src/index.css" "$project/wired/src/main.tsx" "$project/wired/src/showcase.tsx" "$1/src/"
      cp "$project/wired/playwright.config.ts" "$1/"
      cp "$project/wired/tests/showcase.spec.ts" "$1/tests/"
    }
    ;;
  ftxui)
    ecosystem=cmake
    project="$root/scripts/native-registry/ftxui"
    template="$root/templates/ftxui"
    # The template's pins: FTXUI's version and the hash of its archive, doctest's (the first and the second URL_HASH).
    pins() { # <file>
      local ftxui ftxui_hash doctest doctest_hash
      ftxui=$(sed -n 's/^set(FTXUI_VERSION \([^)]*\))$/\1/p' "$template/CMakeLists.txt")
      ftxui_hash=$(sed -n 's/.*URL_HASH SHA256=\([0-9a-f]*\).*/\1/p' "$template/CMakeLists.txt" | sed -n 1p)
      doctest=$(sed -n 's/^ *set(DOCTEST_VERSION \([^)]*\))$/\1/p' "$template/CMakeLists.txt")
      doctest_hash=$(sed -n 's/.*URL_HASH SHA256=\([0-9a-f]*\).*/\1/p' "$template/CMakeLists.txt" | sed -n 2p)
      sed -e "s/@FTXUI_VERSION@/$ftxui/g" -e "s/@FTXUI_SHA256@/$ftxui_hash/" \
        -e "s/@DOCTEST_VERSION@/$doctest/g" -e "s/@DOCTEST_SHA256@/$doctest_hash/" "$1"
    }
    # A CMake project written by hand that fetches FTXUI at the template's version, and an app that does nothing yet.
    fresh_project() { # <folder> <toolkit name> <toolkit version>
      mkdir -p "$1/src"
      pins "$project/project/CMakeLists.txt" > "$1/CMakeLists.txt"
      cp "$project/project/src/main.cpp" "$1/src/"
      printf 'build/\n' > "$1/.gitignore"
    }
    # The components built into a library as the base item's docs say (include(cmake/Components.cmake),
    # use_components), which the app and a test of every component link, with doctest at the template's version.
    declare_modules() { # <folder>
      mkdir -p "$1/tests"
      pins "$project/wired/CMakeLists.txt" > "$1/CMakeLists.txt"
      cp "$project/wired/src/main.cpp" "$1/src/"
      cp "$project/wired/tests/showcase_test.cpp" "$1/tests/"
    }
    ;;
  flutter)
    ecosystem=pub
    # A Flutter app as `flutter create` makes it, on the Dart SDK of the Flutter that runs it.
    fresh_project() { # <folder> <toolkit SDK> <toolkit version>
      flutter create --no-pub --platforms web --project-name native_app "$1"
    }
    # The app given the base's theme, as its docs say, and a test of it in place of the counter's.
    declare_modules() { # <folder>
      cat > "$1/lib/main.dart" <<'EOF'
import 'package:flutter/material.dart';

import 'theme/app_theme.dart';

void main() => runApp(const NativeApp());

class NativeApp extends StatelessWidget {
  const NativeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      theme: buildTheme(seed: AppColors.seed, brightness: Brightness.light),
      darkTheme: buildTheme(seed: AppColors.seed, brightness: Brightness.dark),
      home: const Scaffold(body: Center(child: Text('native_app'))),
    );
  }
}
EOF
      cat > "$1/test/widget_test.dart" <<'EOF'
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:native_app/main.dart';
import 'package:native_app/theme/app_theme.dart';

void main() {
  testWidgets("the app wears the base's theme", (tester) async {
    await tester.pumpWidget(const NativeApp());
    final theme = Theme.of(tester.element(find.text('native_app')));
    expect(theme.colorScheme, AppColors.light);
    expect(theme.extension<StatusColors>(), StatusColors.light);
  });
}
EOF
    }
    ;;
  *) echo "no native setup for $stack in $(basename "$0"): add its case" >&2; exit 2 ;;
esac

# A test of a pyside project: the base set up as its docs say (the style, theme and tr given to the engine), every
# QML file of the items loads without an error or a warning, and the AppStyle module lists each of its controls.
write_probe() { # <folder> <package>
  local qml
  qml=$(node -e '
    const fs = require("fs"), path = require("path");
    const dir = process.argv[1], files = new Set();
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "registry.json")) {
      for (const file of JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).files ?? []) {
        const m = /\/qml\/(.+\.qml)$/.exec(file.target);
        if (m) files.add(JSON.stringify(m[1]));
      }
    }
    console.log([...files].sort().join(", "));
  ' "$registry")
  mkdir -p "$1/tests"
  cat > "$1/tests/test_registry_items.py" <<EOF
"""The registry's items: every QML file they brought loads, set up as the base item's docs say."""

import os
import sys
from collections.abc import Iterator
from pathlib import Path

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
os.environ.setdefault("QT_QUICK_BACKEND", "software")
os.environ.setdefault("QML_DISABLE_DISK_CACHE", "1")
if sys.platform == "win32":
    os.environ.setdefault("QT_QPA_FONTDIR", str(Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"))

import pytest
from PySide6.QtCore import QtMsgType, QUrl, qInstallMessageHandler
from PySide6.QtGui import QGuiApplication
from PySide6.QtQml import QQmlApplicationEngine, QQmlComponent

from $2 import i18n, theme, ui

QML = [$qml]
WARNINGS: list[str] = []


def collect(kind: QtMsgType, _context: object, text: str) -> None:
    print(text, file=sys.stderr)
    if kind not in (QtMsgType.QtDebugMsg, QtMsgType.QtInfoMsg) and ".qml" in text:
        WARNINGS.append(text)


@pytest.fixture(scope="module")
def engine() -> Iterator[QQmlApplicationEngine]:
    previous = qInstallMessageHandler(collect)
    ui.use_style()
    QGuiApplication.instance() or QGuiApplication([])
    engine = QQmlApplicationEngine()
    ui.expose(engine, theme.Theme(parent=engine), i18n.text_map("fr", engine))
    yield engine
    qInstallMessageHandler(previous)


@pytest.mark.parametrize("name", QML)
def test_every_qml_file_of_the_items_loads(engine: QQmlApplicationEngine, name: str) -> None:
    WARNINGS.clear()
    component = QQmlComponent(engine, QUrl.fromLocalFile(str(ui.QML_DIR / name)))
    assert component.isReady(), component.errorString()
    made = component.create(engine.rootContext())
    assert made is not None, component.errorString()
    made.deleteLater()
    assert WARNINGS == []


def test_the_style_lists_each_of_its_controls() -> None:
    folder = ui.QML_DIR / "AppStyle"
    lines = (folder / "qmldir").read_text(encoding="utf-8").splitlines()
    listed = {line.split()[2] for line in lines if line.strip() and not line.startswith(("#", "module"))}
    assert listed == {path.name for path in folder.glob("*.qml")}
EOF
}

# A test of a textual project (scripts/native-registry/textual), named after the project's package.
write_textual_probe() { # <folder> <package>
  mkdir -p "$1/tests"
  sed "s/@PACKAGE@/$2/g" "$root/scripts/native-registry/textual/test_registry_items.py" > "$1/tests/test_registry_items.py"
}

case "$ecosystem" in
  cargo)
    # Warnings denied for every build, verify's included, so that nothing builds twice with other flags.
    export RUSTFLAGS="${RUSTFLAGS:-} -D warnings"
    lock() { (cd "$1" && cargo generate-lockfile); }
    # Every target, then the tests. The output goes to the log, where the compiler names the files at fault
    # (` --> src/controls/slider.rs:12:5`).
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        cargo build --all-targets 2>&1 | tee "$2" || exit 1
        cargo test 2>&1 | tee -a "$2" || exit 1
      ) || return 1
      # The warnings RUSTFLAGS does not deny fail too: a build script's, such as Slint's compiler. Cargo's report
      # that a dependency will be rejected by a future Rust (`block` on macOS) is about the dependency, not the
      # project's code, and does not fail; nor does its retry after a network error, which fails the build if it lasts.
      ! grep -E '^warning' "$2" | grep -vE 'will be rejected by a future version of Rust|^warning: spurious network error'
    }
    # Where the compiler names a file: ` --> src/controls/slider.rs:12:5`.
    fault='-->\s+([^\s:]+(?::\\[^\s:]+)?):\d+'
    ;;
  pip)
    lock() { (cd "$1" && uv lock --quiet); }
    # The environment, every module compiled with warnings as errors, then the tests (warnings fail them too).
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        uv sync --quiet 2>&1 | tee "$2" || exit 1
        uv run python -W error -m compileall -q src 2>&1 | tee -a "$2" || exit 1
        uv run pytest -q -p no:cacheprovider 2>&1 | tee -a "$2" || exit 1
      )
    }
    # Where Python or Qt names a file: `File "src/app/theme.py", line 3`, `file:///…/Toast.qml:12:5: …`.
    fault='([^\s"'"'"'<>]+\.(?:py|qml))(?:", line |:)\d+'
    ;;
  luau)
    export RUSTFLAGS="${RUSTFLAGS:-} -D warnings"
    # Where a log names a file at fault: a script's line (`ds\progress_common.luau:22:`).
    fault='([^\s:"]+\.luau):\d+:'
    # The host, then zgx's own command line (lint, test), in the project's build. The scripts have no build: zgx's
    # lint must find no error in them (its warnings are advice), and the page of every component must build headless
    # in English and in French with all its words found.
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        cp "$tests/showcase.luau" ui/ || exit 1
        mkdir -p ui/tests
        cp "$tests/showcase.test.luau" ui/tests/ || exit 1
        cargo build --all-targets 2>&1 | tee "$2" || exit 1
        cargo build -p zgx-script --bin zgx 2>&1 | tee -a "$2" || exit 1
        zgx="$CARGO_TARGET_DIR/debug/zgx"
        [ -f "$zgx.exe" ] && zgx="$zgx.exe"
        summary=$("$zgx" lint ui 2>&1 | tee -a "$2" | tail -n 1) || true
        case "$summary" in
          "0 errors,"*) ;;
          *) echo "zgx lint: $summary" | tee -a "$2"; exit 1 ;;
        esac
        "$zgx" test ui 2>&1 | tee -a "$2" || exit 1
      )
    }
    ;;
  pub)
    # pubspec.yaml asks for the toolkit's version: nothing to lock before adding.
    lock() { :; }
    # The packages, then the analyzer (any issue fails, an info included) and the tests.
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        flutter pub get 2>&1 | tee "$2" || exit 1
        flutter analyze 2>&1 | tee -a "$2" || exit 1
        flutter test 2>&1 | tee -a "$2" || exit 1
      )
    }
    # Where the analyzer or a test names a file: `lib\widgets\toast.dart:12:5`, `test/toast_test.dart:40:7`.
    fault='([^\s:"'"'"']+\.dart):\d+'
    ;;
  npm)
    # package.json asks for the toolkit's version: nothing to lock before adding.
    lock() { :; }
    # The packages, those the items added to package.json among them, then the build, where the compiler's strict
    # options make an unused name an error, and the tests.
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        # On Bun (opentui): its install, the type check and its test runner.
        if [ "${node_tool:-npm}" = bun ]; then
          bun install 2>&1 | tee "$2" || exit 1
          bun run typecheck 2>&1 | tee -a "$2" || exit 1
          bun test 2>&1 | tee -a "$2" || exit 1
          exit 0
        fi
        if [ -f package-lock.json ]; then
          npm ci --no-audit --no-fund 2>&1 | tee "$2" || exit 1
        else
          npm install --no-audit --no-fund 2>&1 | tee "$2" || exit 1
        fi
        npm run build 2>&1 | tee -a "$2" || exit 1
        # A project with no test script (angular's and solid's, made with the profile minimal) has its build, and
        # verify after it.
        if node -e 'process.exit(require("./package.json").scripts?.test ? 0 : 1)'; then
          npm test 2>&1 | tee -a "$2" || exit 1
        fi
      ) || return 1
      # A warning the build lets through fails too, where the stack says how it is written (angular).
      [ -z "${build_warning:-}" ] || ! grep -E "$build_warning" "$2"
    }
    # Where the compiler or a test names a file: `src/components/table.tsx(12,5): error TS…`, `src/ui.tsx:40:7`.
    fault='([^\s(:"'"'"']+\.tsx?)[(:]\d+'
    ;;
  cmake)
    # CMakeLists.txt fetches the toolkit at its version: nothing to lock before adding.
    lock() { :; }
    # Configured (FetchContent downloads FTXUI), built with warnings as errors in the project's own targets, then the
    # tests under CTest.
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        cmake -S . -B build 2>&1 | tee "$2" || exit 1
        cmake --build build --config Release --parallel 4 2>&1 | tee -a "$2" || exit 1
        ctest --test-dir build -C Release --output-on-failure 2>&1 | tee -a "$2" || exit 1
      )
    }
    # Where the compiler names a file: `src/agent/plan.cpp:12:5: error: …`, `D:\app\src\agent\plan.cpp(12,5): error C…`.
    fault='([^\s(:"]+\.(?:cpp|hpp))[(:]\d+'
    ;;
  go)
    # go.mod asks for the toolkit's version: nothing to lock before adding.
    lock() { :; }
    # Go's compiler has no warning: gofmt must find nothing to reformat and `go vet` nothing to report, then the tests
    # run, those the items brought among them.
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        unformatted=$(gofmt -l . 2>&1 | tee "$2")
        [ -z "$unformatted" ] || { echo "gofmt would reformat: $unformatted" | tee -a "$2"; exit 1; }
        go build ./... 2>&1 | tee -a "$2" || exit 1
        go vet ./... 2>&1 | tee -a "$2" || exit 1
        go test -count=1 ./... 2>&1 | tee -a "$2" || exit 1
      )
    }
    # Where gofmt, the compiler, vet or a test names a file: `internal/components/list.go:12:5: …`, `list_test.go:20: …`.
    fault='([^\s:"]+\.go):\d+'
    ;;
  nuget)
    # NuGet asks the project file for the toolkit's version: nothing to lock.
    lock() { :; }
    # Warnings as errors, then the tests where the stack has them (avalonia,
    # terminalgui: the solution of a project made by create-bodyshell, else the hand-written project's tests), or the
    # app shown once, if the project has a page that says how it went (NATIVE_APP_SMOKE): it ends with 0 when every
    # component loaded.
    build_and_test() { # <folder> <log>
      (
        cd "$1"
        # (Called in a test, a failing command does not end the function: each one says so itself.)
        if [ -n "${dotnet_tests:-}" ]; then
          if ls ./*.slnx > /dev/null 2>&1; then
            dotnet build -warnaserror 2>&1 | tee "$2" || exit 1
            dotnet test --no-build 2>&1 | tee -a "$2" || exit 1
          else
            dotnet build -warnaserror "$dotnet_tests" 2>&1 | tee "$2" || exit 1
            dotnet test --no-build --project "$dotnet_tests" 2>&1 | tee -a "$2" || exit 1
          fi
          exit 0
        fi
        dotnet build -warnaserror 2>&1 | tee "$2" || exit 1
        [ -f MainPage.xaml.cs ] || exit 0
        exe=$(find bin -name 'NativeApp.exe' | head -n 1)
        rm -f smoke.log
        code=0
        NATIVE_APP_SMOKE="$PWD/smoke.log" timeout 300 "./$exe" || code=$?
        cat smoke.log 2>/dev/null | tee -a "$2" || true
        [ "$code" -eq 0 ] || { echo "the app shown once ended with $code" | tee -a "$2"; exit 1; }
      )
    }
    # Where the compiler names a file: `D:\app\Controls\DataTable.xaml.cs(12,5): error CS…`, or a XAML (AXAML) error's.
    fault='([^\s(:]+\.(?:cs|a?xaml))\(\d+'
    ;;
esac

# The items that bring the files a build log points at, as "item (file)", one per line.
items_at_fault() { # <log>
  node -e '
    const fs = require("fs"), path = require("path");
    const [log, dir, fault] = process.argv.slice(1);
    const files = new Set([...fs.readFileSync(log, "utf8").matchAll(new RegExp(fault, "g"))]
      .map((m) => m[1].replace(/\\/g, "/")));
    // A target names the project package by a placeholder (`src/{snake}/theme.py`): any folder stands for it.
    const pattern = (target) => new RegExp("(^|/)" + target.split(/\{[a-z]+\}/)
      .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^/]+") + "$");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "registry.json")) {
      const item = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const file of item.files ?? []) {
        // A script names its file from the root of the scripts (ds/x.luau for ui/ds/x.luau).
        if ([...files].some((p) => pattern(file.target).test(p) || file.target.endsWith("/" + p))) console.log(`${item.name} (${file.target})`);
      }
    }
  ' "$1" "$registry" "$fault"
}

# A project in a repository of its own, as a project is, before it builds: a work folder inside this repository's out/,
# which its .gitignore leaves out, would otherwise hide every file from the tools that read the ignore rules (oxlint
# finds nothing to lint, Tailwind CSS no class to make). Made after the items are added: `add` wants a clean tree in a
# repository.
own_repository() { # <project>
  (cd "$1" && git init -q)
}

# Builds and tests a project, or fails naming the items whose files the compiler or the tests point at.
check_project() { # <project> <description>
  local log="$work/build.log" culprits
  build_and_test "$1" "$log" && return 0
  culprits=$(items_at_fault "$log" | sort -u | paste -sd ',' - | sed 's/,/, /g')
  fail "$2 does not build without a warning or fails its tests, every item added${culprits:+; the errors are in the files of: $culprits}"
}

# --- The tool, built from the repository in a copy of its own.
tool="$work/tool"
rm -rf "$tool"
mkdir -p "$tool"
(cd "$root/packages/create-bodyshell" && tar --exclude=./node_modules --exclude=./dist -cf - .) | (cd "$tool" && tar -xf -)
(cd "$tool" && npm ci --no-audit --no-fund && npm run build)
cli="$tool/dist/cli.js"

# The items in the registry's order (the base item first), with their type, and the toolkit they are written for.
listing=$(node -e '
  const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  console.log(`toolkit ${r.toolkit.crate} ${r.toolkit.version}`);
  for (const i of r.items) console.log(`${i.type} ${i.name}`);
' "$registry/registry.json")
read -r _ toolkit_crate toolkit_version <<< "$(head -n 1 <<< "$listing")"
items=() base=()
while read -r type name; do
  items+=("$name")
  [ "$type" = registry:style ] && base+=("$name")
done < <(tail -n +2 <<< "$listing")
[ "${#base[@]}" -eq 1 ] || fail "expected one base item (registry:style), found ${#base[@]}"
echo "registry/$stack: ${#items[@]} items for $toolkit_crate $toolkit_version, base item ${base[0]}"

add() { # <project> <description> <item>
  (cd "$1" && node "$cli" add "$registry/$3.json" --source "$root") || fail "adding $3 to $2 failed"
}

# Every item added again, one by one: the project, committed as it stood, must not change.
add_again() { # <project> <description> <item...>
  local project=$1 what=$2 item changes
  shift 2
  # Line endings compared as they are written, whatever the machine's git settings.
  (cd "$project" && git init -q && git config core.autocrlf false && git add -A \
    && git -c user.name=test -c user.email=test@localhost commit -qm installed)
  for item in "$@"; do
    add "$project" "$what" "$item"
    changes=$(cd "$project" && git status --porcelain)
    if [ -n "$changes" ]; then
      (cd "$project" && git --no-pager diff && git status --short)
      fail "adding $item a second time to $what changed it: $changes"
    fi
  done
}

made="$work/made"
fresh="$work/fresh"
rm -rf "$made" "$fresh"
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-$work/target}

# --- A project made by create-bodyshell: it already has the base, so every other item is added.
what="the project made by create-bodyshell (minimal)"
node "$cli" "$made" --stack "$stack" --profile minimal --source "$root" --no-git --yes
others=()
for item in "${items[@]}"; do
  [ "$item" = "${base[0]}" ] || others+=("$item")
done
for item in "${others[@]}"; do add "$made" "$what" "$item"; done
if declare -F made_tests > /dev/null; then made_tests "$made"; fi
own_repository "$made"
check_project "$made" "$what"
(cd "$made" && node "$cli" verify) || fail "$what fails verify, every item added"
add_again "$made" "$what" "${others[@]}"
echo "registry/$stack: every item adds to $what, which builds and passes its tests"

# --- A project not made by create-bodyshell: the base item first, then every item.
what="a project not made by create-bodyshell"
fresh_project "$fresh" "$toolkit_crate" "$toolkit_version"
lock "$fresh"
for item in "${items[@]}"; do
  add "$fresh" "$what" "$item"
  # Where a stack says how, the base item alone must build already.
  if [ "$item" = "${base[0]}" ] && declare -F base_alone > /dev/null; then
    base_alone "$fresh" || fail "$what does not build with the base item alone"
  fi
done
declare_modules "$fresh"
own_repository "$fresh"
check_project "$fresh" "$what"
add_again "$fresh" "$what" "${items[@]}"
echo "registry/$stack: every item adds to $what, which builds and passes its tests"

echo "registry/$stack: every item installs twice into both projects, which build and pass their tests"
