# Bodyshell registries

The components of the React, Vue and Svelte templates, one by one, for projects that were not made by
`create-bodyshell`:

| Folder | Components | Installed with | Into |
| --- | --- | --- | --- |
| [`react/`](react/registry.json) | 89 | `npx shadcn@latest add` | a React project set up with shadcn (Tailwind CSS 4) |
| [`vue/`](vue/registry.json) | 89 | `npx shadcn-vue@latest add` | a Vue project set up with shadcn-vue |
| [`svelte/`](svelte/registry.json) | 43 | `npx shadcn-svelte@latest add` | a Svelte or SvelteKit project set up with shadcn-svelte |

In a project made by `create-bodyshell`, use `npx create-bodyshell add <component>` instead: it works for every
stack and puts the texts in the project's own translation files.

These files are generated from the templates by `create-bodyshell registry`; do not edit them by hand (see
[Updating](#updating)).

## Installing

Each item is a JSON file named after the component (`code-block.json`, `prompt-input.json`…); `registry.json`
lists them all, and `npx create-bodyshell list --stack react --components` shows them with a line each. `docs/`
holds a page per component (`docs/code-block.md`): what it is, how to get it, an example, its props, events, slots and
texts;
`npx create-bodyshell show code-block --stack react` prints it.

### From a clone of the repository

```bash
npx shadcn@latest add ../bodyshell/registry/react/code-block.json
npx shadcn-vue@latest add ../bodyshell/registry/vue/code-block.json
```

shadcn-svelte takes an item only by its URL, not by a file path: serve the folder (`npx serve ../bodyshell/registry/svelte`
or any static server), then `npx shadcn-svelte@latest add http://localhost:3000/button.json`.

### From GitHub, while the repository is private

Name the registry once in the project's `components.json`, with a GitHub token that can read the repository
(a fine-grained token with "Contents: read" on `devohmycode/bodyshell` is enough):

```json
{
  "registries": {
    "@bodyshell": {
      "url": "https://api.github.com/repos/devohmycode/bodyshell/contents/registry/react/{name}.json",
      "headers": {
        "Authorization": "Bearer ${GITHUB_TOKEN}",
        "Accept": "application/vnd.github.raw+json"
      }
    }
  }
}
```

For Vue, the same with `registry/vue/`. shadcn-svelte has no named registries and sends no headers: a Svelte
project installs from a clone (above) until the repository is public. Then, with `GITHUB_TOKEN` set in the
environment:

```bash
npx shadcn@latest add @bodyshell/code-block @bodyshell/prompt-input
npx shadcn-vue@latest add @bodyshell/code-block
```

### From GitHub, once the repository is public

```bash
npx shadcn@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/react/code-block.json
npx shadcn-vue@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/vue/code-block.json
npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/button.json
```

The `@bodyshell` namespace then works without the headers (shadcn and shadcn-vue).

### For a coding agent: the shadcn MCP server

With `@bodyshell` named in the project's `components.json` (above), the MCP server of shadcn lets an agent find, show
and install the components, with no tool of ours:

```bash
npx shadcn@latest mcp init --client claude      # or cursor, vscode, codex, opencode
```

In a Vue project, the server is `npx shadcn-vue@latest mcp`, with the same tools. shadcn-svelte has no MCP server: an
agent runs `npx shadcn-svelte@latest add <url>` itself.

The agent then asks in plain words ("add a code block from @bodyshell"): the server searches the `@bodyshell`
registry (`search_items_in_registries`), shows an item (`view_items_in_registries`), and gives the command that installs
it (`get_add_command_for_items`): `npx shadcn@latest add @bodyshell/code-block`, which the agent runs.

Tried on 2026-12-04 with shadcn 4.24.0 in a new Vite project, against a stand-in for the registry that answers only
when the request carries an `Authorization` header: the search for "code block" gave `code-block` first, the item
showed with its files and dependencies, and its command installed it with the components and files it needs. The same
held with shadcn-vue 2.9.0 in a new Vue project (`CodeBlock.vue` and its shared files), except that its server gives
the command as `npm shadcn-vue add @bodyshell/code-block`, which npm does not run: run
`npx shadcn-vue@latest add @bodyshell/code-block`. **Both servers send the registry's `headers` on every request**,
with `${GITHUB_TOKEN}` taken from their environment: while the repository is private, they work as long as the
variable is set where the client starts the server.

Once the repository is public, `@bodyshell` can be put forward for shadcn's index of registries, so that projects find
it without naming it in `components.json`.

## What an item brings

- **Every file it needs.** An item holds the component, the other components it uses (a code block brings its
  button and its loader) and their shared files, so it installs alone, from a file, a URL or a namespace.
  Adding a second item rewrites the shared files with the same content.
- **Its own folder.** Files land in `components/ui/bodyshell/` (`$lib/components/ui/bodyshell/` in a Svelte
  project) and import each other with relative paths, so they never replace the project's own `button` or `dialog`:
  `import { CodeBlock } from "@/components/ui/bodyshell/code-block"`.
- **Its npm packages**, as ranges that never downgrade a newer copy the project has.
- **Its API.** `meta.api` holds, for each component the file exports, its props (type, default, whether it is
  required, the comment that documents it), the types it exports and the texts it shows, for Vue its events,
  slots and v-models, and for Svelte the props it binds (`bind:value`). `docs` sums it up in a few lines that shadcn prints once the item is installed, with a link to
  its page.
- **An example.** `meta.examples` holds the component at work, as the template's gallery shows it, with the file and
  the line it comes from; the page shows it first. The gallery is built in CI, so the example compiles; the names it
  uses without defining them come from that gallery page.

### React

The components use the project's own shadcn theme (`background`, `primary`, `muted`, `border`…), so they take
its colours and radius. An item adds what the shadcn theme lacks to the project's stylesheet: `warning`,
`success`, `chart-6` and `chart-7` colours, a `text-2xs` size, and the `shimmer`, `rise`, `typing` and
`indeterminate` animations. Classes are merged with the project's `cn` (`@/lib/utils`); `animate-in` and its
friends come from `tw-animate-css`, which `shadcn init` sets up.

A component that shows text takes it in its `labels` property, and items bring English and French sets:

```tsx
import { CodeBlock } from "@/components/ui/bodyshell/code-block";
import { en } from "@/components/ui/bodyshell/lib/labels-en";
import { fr } from "@/components/ui/bodyshell/lib/labels-fr";

<CodeBlock code={source} language="ts" labels={language === "fr" ? fr.code : en.code} />
```

### Vue

The components bring their own tokens in `components/ui/bodyshell/shared/bodyshell.css`, which each component
imports: colours as HSL triplets, light by default and dark under `.dark` on `<html>` (as shadcn-vue does). They
are named `--bodyshell-*`, so they never clash with the shadcn-vue theme; override them in your stylesheet to
restyle the components.

The texts go through vue-i18n, in English and French, under the `bodyshell` key
(`components/ui/bodyshell/shared/messages.ts`):

```ts
// An app without vue-i18n
import { createBodyshellI18n } from '@/components/ui/bodyshell/shared/messages'
app.use(createBodyshellI18n('en'))

// An app with its own vue-i18n instance (Composition API mode, `legacy: false`)
import { bodyshellPluralRules, installBodyshellMessages } from '@/components/ui/bodyshell/shared/messages'
const i18n = createI18n({ legacy: false, locale: 'en', pluralRules: bodyshellPluralRules, messages: {} })
installBodyshellMessages(i18n)
```

### Svelte

The components bring their own tokens, as in Vue: `$lib/components/ui/bodyshell/shared/bodyshell.css`, imported by
each component, with `--bodyshell-*` colours, light by default and dark under `.dark` on `<html>`. The accent is
`--bodyshell-accent-h` (hue) and `--bodyshell-accent-s` (saturation); its lightness comes from the theme.

Their texts, in English and French, are in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`, which needs no i18n
library. The components speak French when the page is (`<html lang="fr">`), else English:

```ts
import { setBodyshellLanguage } from '$lib/components/ui/bodyshell/shared/i18n.svelte'
setBodyshellLanguage('fr') // the components on screen follow
```

The toast host comes with `notify()` in `shared/toasts.svelte.ts`; mount `<ToastHost />` once, near the root.

## Updating

The registries follow the templates. After changing a component, its imports, the translations or the theme of
the React, Vue or Svelte template:

```bash
cd packages/create-bodyshell
npm install                                  # once: reading the API needs @babel/parser
npm run build
node dist/cli.js registry --source ../..     # rewrites registry/react, registry/vue and registry/svelte, items and docs/ pages
```

and commit the result with the change. CI fails when the registries no longer match the templates
(`registry --check`), and installs every item into new shadcn, shadcn-vue and shadcn-svelte projects, which must
type-check and build (`scripts/test-registry.sh react|vue|svelte`). For Svelte, the script serves the folder over
HTTP while shadcn-svelte installs the items, since it takes them only by URL.

## Licence

Each component keeps the licence of the template it comes from; a component written after another library says
so in its first comment (for example "After the Code Block of affectUI and of beUI (MIT)"). See each template's
`LICENSE` and third-party notices.
