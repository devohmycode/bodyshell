# When something fails

With `--json`, a command that fails exits with code 1 and prints:

```json
{ "ok": false, "error": { "code": "E_UNKNOWN_MODULE", "message": "…", "hint": "…", "details": { "modules": ["…"] } } }
```

Act on the `code`, follow the `hint`, and use the `details` when there are some (the names that exist next to an
unknown one, the files concerned, the released versions). A failed `verify` also gives its `steps`: read the
`output` of the failed ones, fix the project, and run `verify` again.

<!-- create-bodyshell docs: errors -->
| Code | When | What to do |
| --- | --- | --- |
| `E_USAGE` | an argument or option is missing, unknown or malformed | Run "npx create-bodyshell --help" for the commands and their options. |
| `E_NOT_EMPTY` | the folder to create exists and is not empty | Choose a new folder, or empty this one. |
| `E_UNKNOWN_STACK` | no template of that stack | "npx create-bodyshell list" lists the templates. |
| `E_UNKNOWN_PROFILE` | the template has no such profile | "npx create-bodyshell list --stack <stack>" lists the profiles of a template. |
| `E_UNKNOWN_MODULE` | the template has no such module (for `add`: no such module or component) | "npx create-bodyshell list --stack <stack>" lists the modules of a template. |
| `E_UNKNOWN_COMPONENT` | the template has no such component | "npx create-bodyshell list --stack <stack> --components" lists the components of a template. |
| `E_UNKNOWN_NEED` | `recommend`: a need it does not understand | "npx create-bodyshell recommend" alone describes the needs it understands. |
| `E_INVALID_SELECTION` | `--without` leaves out a required module, or one that a kept module needs | Keep the modules that the others need, and every required one. |
| `E_UNKNOWN_VERSION` | no such release of the template | Choose a released version, or give a branch, tag or commit with --ref. |
| `E_NOT_A_PROJECT` | no readable `bodyshell.json` in the current folder | Run the command at the root of a project made by create-bodyshell, where bodyshell.json is. |
| `E_DIRTY_TREE` | `add`: tracked files have changes not yet committed | Commit or stash the changes first: "add" merges the template's code into the project. |
| `E_CONFLICT` | `add`: the template's change meets the project's on the same lines; the patch is saved in the project | Resolve the conflicts in the files git lists, then delete the saved patch. |
| `E_UNSUPPORTED` | `new`: not a React or Vue project | Follow the recipes of the project's AGENTS.md instead. |
| `E_EXISTS` | `new`: the name is taken (a file, a route, a section of texts); `add`: a file of a native item is in the project with other content | Choose another name. |
| `E_MISSING_ANCHOR` | `new`: a file, or a marked line, that it writes to is missing | Follow the recipe of the project's AGENTS.md instead. |
| `E_UNKNOWN_ITEM` | `add`: no native registry item at that name, file or address | Check the name against the registry's registry.json, or the file or address. |
| `E_INVALID_ITEM` | `add`: the file is not a native registry item, or writes outside the project | Take the item from a registry that create-bodyshell wrote (registry/<stack>/). |
| `E_TOOLKIT_MISSING` | `add`: the project does not name the toolkit a native item is written for (in its Cargo.lock, uv.lock, .csproj, pubspec.yaml, go.mod or package.json), or has no such file | Run "add" at the root of the project, and give it the toolkit as its ecosystem does (a Rust crate: build once, so that Cargo.lock names it). |
| `E_TOOLKIT_VERSION` | `add`: the project locks or asks for a version of the toolkit that the native item does not accept | Move the project to the version the item is written for, or take the items of a release written for its version. |
| `E_CHECK_FAILED` | `verify`: a check failed (the answer also has the steps) | Read the output of the failed checks (steps[].output with --json), fix the project and run verify again. |
| `E_AUTH` | GitHub refused: a private repository needs a token | A private repository needs GITHUB_TOKEN (or GH_TOKEN) in the environment, or "gh auth login". |
| `E_RATE_LIMIT` | GitHub's rate limit is reached | Wait for the limit to reset, or set GITHUB_TOKEN, which raises it. |
| `E_NOT_FOUND` | GitHub has no such branch, tag, commit or path | Check --repo, --ref and --version. |
| `E_NETWORK` | GitHub could not be reached, or failed on its side | Check the connection and try again, or use a local checkout of the repository with --source <path>. |
| `E_TEMPLATE` | the template itself is wrong (manifest, components, markers) | The template itself is wrong: report it to its authors, with the message. |
| `E_INTERNAL` | a bug of create-bodyshell | This is a bug of create-bodyshell: report it, with the command that led to it. |
<!-- /create-bodyshell docs: errors -->
