# Extending

## A page or a component (React, Vue)

```bash
npx create-bodyshell new page reports --title Reports --title-fr Rapports --icon ChartBar --json
npx create-bodyshell new component status-note --title "Status note" --title-fr "Note d'état" \
  --description "A short note on the state of a task" --json
```

A page gets its file, its route, its link in the navigation (a Lucide icon), its name and opening text in English
and French, and in Vue its id for the appearance settings. A component gets its file in `src/components/ui`, its
texts in both languages and a section in the gallery when the project has one. The answer lists the `files`
written and `notes` on what is left to do (a French text to translate, a description to write). Then fill the page
or the component, keep its texts in both languages, and run `verify`.

`new` writes above lines that the templates mark ("New pages above (create-bodyshell new page)." and the like): keep
them. It refuses a name already used (`E_EXISTS`), and writes nothing when a marked line is missing
(`E_MISSING_ANCHOR`).

## In the other templates

`new` answers `E_UNSUPPORTED`: follow the "Recipes" of the project's `AGENTS.md`, which point to its README
("Adding a page", "Components"), then run `verify`.

## A module the project left out

`add <module>`, its work committed first: see [Creating a project](create.md).

## A new template (in the Bodyshell repository)

Follow `docs/template-checklist.md`. `node dist/cli.js check --source ../..` (in `packages/create-bodyshell`) names
each item it finds missing by its number (`✗ E2 …`, `! J1 …`); the items without **[check]** are checked by hand.
Then write the generated parts with the commands, never by hand: `docs` (the README's table of stacks, this skill's
tables), `tokens` (the colours' contract), `registry` (the React and Vue registries).
