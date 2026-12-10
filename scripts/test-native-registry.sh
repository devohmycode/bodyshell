#!/usr/bin/env bash
# Installs every item of a native registry (registry/<stack>, Bodyshell's own item format) with create-bodyshell built
# from this repository, into two projects:
#
#   - a project made by create-bodyshell with the profile `minimal`, to which every item is added one by one;
#   - a project not made by create-bodyshell (`cargo new`, `uv init`, set up as the registry's base item says), to which
#     the base item, then every item, is added one by one.
#
# Both must build without a warning and pass their tests, and adding every item a second time must change nothing.
#
#   scripts/test-native-registry.sh gpui-ce|pyside|slint [work-folder]
#
# The tool is built in a copy of packages/create-bodyshell inside the work folder, so that other builds of it are left
# alone. The Rust projects share one Cargo target folder: $CARGO_TARGET_DIR, or `made/target` in the work folder.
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
        cargo build --all-targets 2>&1 | tee "$2"
        cargo test 2>&1 | tee -a "$2"
      ) || return 1
      # The warnings RUSTFLAGS does not deny fail too: a build script's, such as Slint's compiler.
      ! grep -E '^warning' "$2"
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
        uv sync --quiet 2>&1 | tee "$2"
        uv run python -W error -m compileall -q src 2>&1 | tee -a "$2"
        uv run pytest -q -p no:cacheprovider 2>&1 | tee -a "$2"
      )
    }
    # Where Python or Qt names a file: `File "src/app/theme.py", line 3`, `file:///…/Toast.qml:12:5: …`.
    fault='([^\s"'"'"'<>]+\.(?:py|qml))(?:", line |:)\d+'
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
        if ([...files].some((p) => pattern(file.target).test(p))) console.log(`${item.name} (${file.target})`);
      }
    }
  ' "$1" "$registry" "$fault"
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
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-$made/target}

# --- A project made by create-bodyshell: it already has the base, so every other item is added.
what="the project made by create-bodyshell (minimal)"
node "$cli" "$made" --stack "$stack" --profile minimal --source "$root" --no-git --yes
others=()
for item in "${items[@]}"; do
  [ "$item" = "${base[0]}" ] || others+=("$item")
done
for item in "${others[@]}"; do add "$made" "$what" "$item"; done
if declare -F made_tests > /dev/null; then made_tests "$made"; fi
check_project "$made" "$what"
(cd "$made" && node "$cli" verify) || fail "$what fails verify, every item added"
add_again "$made" "$what" "${others[@]}"
echo "registry/$stack: every item adds to $what, which builds and passes its tests"

# --- A project not made by create-bodyshell: the base item first, then every item.
what="a project not made by create-bodyshell"
fresh_project "$fresh" "$toolkit_crate" "$toolkit_version"
lock "$fresh"
for item in "${items[@]}"; do add "$fresh" "$what" "$item"; done
declare_modules "$fresh"
check_project "$fresh" "$what"
add_again "$fresh" "$what" "${items[@]}"
echo "registry/$stack: every item adds to $what, which builds and passes its tests"

echo "registry/$stack: every item installs twice into both projects, which build and pass their tests"
