# The navigation pane: `layout.json`

Change it with `layout_patch` (a JSON merge patch; a list is replaced whole).

```json
{
  "startPage": "about",
  "groups": [
    { "id": "help", "title": { "en": "Help", "fr": "Aide" }, "pages": ["about"] },
    { "id": "application" }
  ],
  "hidden": ["home"]
}
```

- **Pages** have ids (`ui_describe` lists them with their titles): `home`, `appearance`, `about`
<!-- @bodyshell:if gallery -->
  - the component demos: `components`, `glass`
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
  - the AI agents pages: `chat`, `orchestration`, `compare`, `browser`, `artifacts`, `providers`, `plugins`
<!-- @bodyshell:end -->
- **`groups`** lists the groups at the top of the pane, in order. A built-in group is named by its id (`ui_describe`
  lists them: `application`, and the groups of the pages above) and keeps its own pages unless `pages` lists which. A group of your own has an id of your
  choice (lower case letters, digits, hyphens), a `title` with `en` and `fr`, and its `pages`.
- A page placed nowhere and not hidden stays in its built-in group; a built-in group you leave out comes after yours.
  No page disappears unless it is hidden.
- **`hidden`** lists pages taken out of the pane. `appearance` stays at the foot of the pane and cannot be hidden or
  moved: it is where the person undoes changes. `about` may move into a group or be hidden.
- **`startPage`** is the page shown at start-up; it cannot be a hidden one.

A layout with an error is refused whole (and, if the file is edited by hand, not used: the built-in pane stays).

Examples:

- Put About in the pane's top group: `{ "groups": [{ "id": "application", "pages": ["home", "about"] }] }`
<!-- @bodyshell:if agents -->
- Start on the conversation: `{ "startPage": "chat" }`
- Put the agents first: `{ "groups": [{ "id": "agents" }, { "id": "application" }] }`
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- Hide the component demos: `{ "hidden": ["components", "glass"] }`
<!-- @bodyshell:end -->
- Back to the built-in pane: `{ "startPage": null, "groups": null, "hidden": null }`
