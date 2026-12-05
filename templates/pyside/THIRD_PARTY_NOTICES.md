# Third-party notices

This template is MIT-licensed (see `LICENSE`). It takes no code from another project, and its icons are its own
drawings. It runs on the libraries below, each under its own licence.

## Libraries the app runs on

| Component | Licence | Project |
|---|---|---|
| PySide6-Essentials 6.12 (Qt for Python) | LGPL-3.0-only, or GPL-2.0-only, or GPL-3.0-only, or a commercial licence of The Qt Company | https://code.qt.io/cgit/pyside/pyside-setup.git |
| Shiboken6 6.12 (the binding layer under PySide6) | the same | the same |
| Qt 6.12, the libraries inside PySide6-Essentials (the app uses Qt Core, GUI, QML, Quick, Quick Controls, Quick Layouts, SVG) | LGPL-3.0-only for these modules, or GPL, or commercial; Copyright (C) The Qt Company Ltd. and other contributors | https://code.qt.io |
| Libraries inside Qt (FreeType, HarfBuzz, libpng, libjpeg, zlib, PCRE2 and others) | permissive licences, which Qt lists | https://doc.qt.io/qt-6/licenses-used-in-qt.html |

The exact versions are those of `uv.lock`; `uv tree` lists them.

## What the LGPL asks of an app that ships Qt for Python

None of this weighs on you while people get Qt for Python themselves: `uv sync` fetches it from PyPI, and you hand
out your own code only, under the licence you choose. It applies from the day you hand out Qt itself: a folder or an
installer made with `pyside6-deploy`, PyInstaller or Nuitka, a container image, a device.

This is a summary to find your way, not legal advice: the two licence texts decide. The numbers are those of
section 4 of the LGPL, version 3 ("Combined Works").

1. **Say that the app uses Qt.** Each copy gives prominent notice that it uses Qt for Python and Qt, and that the
   LGPL covers them (4a). The About page says so (`licences_qt` under `[about]` in the catalogues): keep it, or say
   it somewhere as visible.
2. **Ship the two texts.** A copy of the GNU GPL and of the GNU LGPL goes with the app (4b):
   `LICENSE-GPL-3.0.txt` and `LICENSE-LGPL-3.0.txt`, beside this file.
3. **Show Qt's copyright where you show yours.** If the app shows copyright notices while it runs, Qt's is among
   them, with a word on where the two texts are (4c).
4. **Leave Qt replaceable.** The person who has the app must be able to run it with a changed version of Qt or of
   PySide6 (4d). Qt for Python is a set of shared libraries and Python modules loaded when the app starts, which is
   what the licence calls a suitable shared library mechanism, as long as your package keeps them as files of their
   own that can be swapped: a plain folder does. Do not link Qt statically, and do not lock its files up; otherwise
   the licence asks you to give what is needed to rebuild the app around a changed Qt.
5. **Do not forbid it.** The terms of your own licence may not prohibit changing these libraries, nor reverse
   engineering done to debug such changes (the first sentence of section 4).
6. **Give the source of the Qt you ship.** With the binaries of Qt and PySide6, you offer their complete source, in
   the same versions: in the package, or from a place you name next to the app and keep reachable (section 6 of the
   GPL, on which the LGPL stands). Unchanged, they are the releases published under
   https://download.qt.io/official_releases/ (`qt/` and `QtForPython/`); changed, your changes go with them.
7. **On a device people cannot change otherwise**, give what is needed to install a changed Qt on it (4e, and
   section 6 of the GPL).

Three more things to know:

- Ship only the Qt modules the app uses. Some modules of Qt are not under the LGPL at all, only under the GPL or a
  commercial licence: Qt Charts, Qt Data Visualization, Qt Graphs, Qt Quick 3D, Qt Virtual Keyboard and Qt Lottie
  among them (https://doc.qt.io/qt-6/qtmodules.html says which). The template uses none of them; a closed app that
  uses one needs the commercial licence.
- A commercial licence of The Qt Company replaces these duties with its own terms.
- The wheels of PySide6 do not carry the two texts, which is why this template does.

## Tools for the tests (not shipped with the app)

| Component | Licence | Project |
|---|---|---|
| pytest, pluggy, iniconfig | MIT | https://pytest.org |
| packaging | Apache-2.0 or BSD-2-Clause | https://github.com/pypa/packaging |
| Pygments | BSD-2-Clause | https://pygments.org |
| colorama (Windows only) | BSD-3-Clause | https://github.com/tartley/colorama |

## Licence texts

- `LICENSE`: the MIT licence of the template's own code and icons.
- `LICENSE-LGPL-3.0.txt`: the GNU Lesser General Public License, version 3, as Qt publishes it.
- `LICENSE-GPL-3.0.txt`: the GNU General Public License, version 3, which the LGPL refers to.
