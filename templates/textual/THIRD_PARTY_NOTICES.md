# Third-party notices

This template is MIT-licensed (see `LICENSE`). It takes no code from another project; it builds on the libraries
below, each under its own licence. When you distribute your app with its dependencies (a wheel bundle, an executable
made with a freezer), ship these notices with it.

## Libraries the app runs on

| Component | Licence | Project |
|---|---|---|
| Textual 8.2 | MIT, Copyright (c) 2021 Will McGugan | https://github.com/Textualize/textual |
| Rich 15 | MIT, Copyright (c) 2020 Will McGugan | https://github.com/Textualize/rich |
| markdown-it-py, mdit-py-plugins, mdurl (through Textual) | MIT | https://github.com/executablebooks |
| linkify-it-py (through Textual) | MIT | https://github.com/tsutsu3/linkify-it-py |
| platformdirs (through Textual) | MIT | https://github.com/tox-dev/platformdirs |
| Pygments (through Textual and Rich) | BSD-2-Clause | https://pygments.org |
| typing-extensions (through Textual) | PSF-2.0 | https://github.com/python/typing_extensions |

The exact versions are those of `uv.lock`; `uv tree` lists them, and each package's licence ships in its
`*.dist-info/licenses` folder of `.venv`.

## Tools for the tests (not shipped with the app)

| Component | Licence | Project |
|---|---|---|
| pytest, pluggy, iniconfig | MIT | https://pytest.org |
| pytest-asyncio | Apache-2.0 | https://github.com/pytest-dev/pytest-asyncio |
| packaging | Apache-2.0 or BSD-2-Clause | https://github.com/pypa/packaging |
| colorama (Windows only) | BSD-3-Clause | https://github.com/tartley/colorama |

## Textual

```
MIT License

Copyright (c) 2021 Will McGugan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Rich

```
Copyright (c) 2020 Will McGugan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
