# Bodyshell

Notes for coding agents working on this app. It was started from the `textual` template of create-bodyshell: a
terminal app in Python on Textual. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
uv sync                        # once: creates .venv with Python 3.12+ and the dependencies of uv.lock
uv run bodyshell               # runs the app in this terminal
uv run pytest                  # the tests: shell, settings, themes, translations, components
npx create-bodyshell verify    # after every change: the tests, then the colour contrast of tokens.json
```

`textual run --dev` is not needed: stop the app (q) and run it again after a change.

`verify` runs the checks that `bodyshell.json` lists (`uv run pytest`) then checks that every text stays readable on
what it stands on. A change is done when it passes; `--json` gives its result to a program.

## Where things are

- The app's name, mark, settings folder and environment variables: `src/bodyshell/__init__.py`.
- The shell (header, pane, content area, status bar, keys, resizing): `src/bodyshell/app.py`, its parts in
  `src/bodyshell/shell.py`, its look in `src/bodyshell/app.tcss`.
- Pages: `src/bodyshell/pages/`, listed in order in `pages/__init__.py` (`PAGES`).
- Colours: `src/bodyshell/palette/light.json` and `dark.json` (truecolor, xterm number, 16-colour name of each of the
  nine colours); `src/bodyshell/theme.py` turns them into Textual themes. `docs/tokens.md` and `tokens.json` list
  them with the pairs that must stay readable.
- Components: `src/bodyshell/components/`, one module each, styled by `components/components.tcss`.
- Every text, in English and French: `src/bodyshell/locales/en.toml` and `fr.toml`, read with `t("key")`
  (`src/bodyshell/i18n.py`).
- Settings and `settings.toml`: `src/bodyshell/settings.py`; what the terminal says (colours, `NO_COLOR`, ASCII,
  language): `src/bodyshell/terminal.py`; Unicode and ASCII characters: `src/bodyshell/symbols.py`.
<!-- @bodyshell:if agents -->
- The Agent page: `src/bodyshell/pages/agent.py`. Its eleven components (one file each), the events and `apply`
  (`events.py`), the session that joins an agent to them (`session.py`), the demo agent (`demo.py`) and its clock
  (`clock.py`): `src/bodyshell/agents/`, styled by `agents/agents.tcss`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows every base component: `src/bodyshell/pages/components.py`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of both `locales/en.toml` and `locales/fr.toml`, read with `t("key")`;
   never a text written in the code. `uv run pytest` fails when a key is missing, unknown or unused.
2. Colours are TCSS variables of the theme (`$background`, `$surface`, `$text`, `$text-muted`, `$accent`,
   `$success`, `$warning`, `$danger`, `$border-blurred`), never a written colour. A new text on a background must
   stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. Characters that are not ASCII come from `symbols_of(widget)` (`symbols.py`), and boxes from TCSS borders with an
   `App.-ascii` rule beside them, so that the ASCII setting keeps working.
4. Text from the catalogues goes into widgets as `Content(...)`, never as markup: `[x]` must stay as it is.
5. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
6. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
7. On the Agent page, components draw the state they are given and never call a model; every change of the
   conversation goes through an event and `apply` (pure: no clock, no terminal), with its test in
   `tests/test_agent_events.py`. A real agent replaces the demo through `AgentSource` (`AgentPage.SOURCE`), and the
   tests drive time with `ManualClock` (`AgentPage.CLOCK`): wait for a condition, never for a fixed time.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A component: [Components](README.md#components).
<!-- @bodyshell:if agents -->
- The Agent page, its events, its keys, a real agent in place of the demo: [Agent page](README.md#agent-page).
<!-- @bodyshell:end -->
- The app's name: [Renaming the app](README.md#renaming-the-app).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
- One component alone, the agent components too (`conversation`, `composer`…), comes in the same way with
  `npx create-bodyshell add <component>`: [Components one by one](README.md#components-one-by-one).
