# Contributing to Bodyshell

Thank you for helping. This repository holds `create-bodyshell`, the command line tool, and the UI templates it
copies into new projects. A change is welcome when it keeps every template working, in English and French, and
passes the checks below.

Coding agents: [AGENTS.md](AGENTS.md) gives the same rules in a shorter form.

## Before you start

- For a bug, open an issue with the template, the profile, the command you ran and what happened. `create-bodyshell
  --json` output helps.
- For a new template, a new module or a change to the shared rules, open an issue first, so that the shape is agreed
  before the work.
- Small fixes to a template or to the docs can go straight to a pull request.

## Setting up

You need Node.js 22 or newer. Each template also needs its own toolchain (its README says which): for example .NET 10
for `avalonia`, Rust for `slint`, Go for `bubbletea`, Flutter for `flutter`, uv for `textual`.

```bash
cd packages/create-bodyshell
npm install
npm test                                               # builds the tool and runs its tests
node dist/cli.js check --source ../..                  # every template, every profile generated
```

To try a template as a user would:

```bash
node dist/cli.js ../../out/demo --stack vue --profile full --source ../.. --no-git --yes
cd ../../out/demo && npm install && node ../../packages/create-bodyshell/dist/cli.js verify
```

`out/` is ignored by git.

## Making a change

### To a template

- **Keep the template a working app.** Run it from its own folder, every module included.
- **Mark module code.** Code that belongs to a module goes between `@bodyshell:if <module>` and `@bodyshell:end`.
  Its files are listed in the module's entry of `bodyshell.template.json`.
- **No literal texts.** Every interface text is a key in English and French. The template's own translation check
  (run by `verify`) catches a missing one.
- **Colours from the theme.** Take every colour from the theme. After changing one, run
  `node dist/cli.js tokens --stack <name> --source ../..` to rewrite `tokens.json`, and keep text contrasts at
  4.5:1 or more.
- **Windowed templates keep the 24 base components** of [docs/gui-components.md](docs/gui-components.md):
  - each is declared, by its own name or as an alias;
  - each is shown in the gallery between `@bodyshell-example <name>` and `@bodyshell-example-end`.
- **Terminal templates follow** [docs/tui-shell.md](docs/tui-shell.md).
- **[docs/template-checklist.md](docs/template-checklist.md) lists everything a template must have.** `check` names
  each item it finds missing by its code.

### To the tool

- **Tests.** Add or update tests in `packages/create-bodyshell/test`.
- **Docs.** Keep the tool's README in step with its commands and options.
- **JSON.** Its answers are a contract for agents: change `schema/` with them.

### Generated files

Never edit these by hand: run the command again.

| Files | Command |
| --- | --- |
| `registry/` | `registry` |
| the table of stacks in the root README, and `skills/bodyshell/references/` | `docs` |
| a template's `tokens.json` and `docs/tokens.md` | `tokens --stack <name>` |

### Adding a template

1. **Write it.** Build `templates/<stack>` with its manifest, `README.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`,
   `AGENTS.project.md` and `CLAUDE.project.md`.
2. **Add its rows.** Add a row to the Templates table of the root README and to the Stacks table of
   `packages/create-bodyshell/README.md`.
3. **Add a CI job.** Add a job for it to `.github/workflows/templates.yml`. Copy an existing one: it needs `cli` and
   `changes`, runs only `if` its stack is in `changes`'s list, and goes into the `needs` of the last job,
   `templates passed`.
4. **Regenerate the docs.** Run `node dist/cli.js docs --source ../..`.
5. **Mark it experimental.** Set `facets.maturity` to `experimental` until the workflow has passed.

## Before you open a pull request

From `packages/create-bodyshell`:

```bash
npm test
node dist/cli.js check --source ../..
node dist/cli.js tokens --check --source ../..
node dist/cli.js registry --check --source ../..
node dist/cli.js docs --check --source ../..
```

Then generate every profile of each template you touched, install it and run `verify`.
- The build must give no warning.
- Say in the pull request what you could not check, for example Linux, macOS or a screen reader.

## Style

- **Language.** Code, comments, documentation and commit messages are in English. Templates ship English and
  French, English by default.
- **Pull requests.** Keep each one to one subject.
- **Dependencies.** Pin today's stable versions, and say in the pull request why a new library dependency is needed.
- **Changelog.** Record notable changes in [CHANGELOG.md](CHANGELOG.md), under `Unreleased`.

## Licence

By contributing, you agree that your contribution is licensed under the MIT licence of this repository
([LICENSE](LICENSE)). A template may hold third-party code under its own licence, listed in its
`THIRD_PARTY_NOTICES.md`.
