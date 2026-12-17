# Interaction references

Compare React and Vue by outcome, then check each host against its own pictures.
The [input fixture](cases.json) sets the keyboard input, material, expected outcomes and
window sizes. Nothing is fetched from a model or a service while the examples run.

## Keyboard and appearance checks

Build a generated Solid, Angular or Svelte project with its own verification commands.
Use a full Solid or Angular project with Playwright and its Chromium headless shell installed
as the second argument. The first directory contains the production build to exercise.

```sh
node scripts/visual-reference/check-interactions.mjs out/my-project out/solid
```

Run it for both minimal and full builds. It checks focus restoration, filtering, keyboard
selection, persistence, system overrides and an interrupted preview in the browser.

## Reproduce

Use the repository's built CLI, Node.js 22.18 or later and Git Bash on Windows with
the Electron and Tauri prerequisites installed. The two full projects must use the
same Playwright version. Keep the desktop at 100% scaling with room for both windows.
Use separate capture directories. A complete run also writes a local `index.html`
for viewing the images side by side without a server.

```bash
set -e
ROOT=out/examples
for stack in react vue; do
  node packages/create-bodyshell/dist/cli.js "$ROOT/$stack" --stack "$stack" --profile full --source . --no-git --yes
  (cd "$ROOT/$stack" && npm ci)
done
(cd "$ROOT/react" && npx playwright install --only-shell chromium && npm run electron:build)
(cd "$ROOT/vue" && npm run tauri:build -- --debug --no-bundle)
node scripts/visual-reference/capture.mjs "$ROOT" out/reference
node scripts/visual-reference/capture.mjs "$ROOT" out/candidate
node scripts/visual-reference/compare.mjs out/reference out/candidate
```

For browser-only checks, build each with `npm run build` and append
`react vue standalone-react standalone-vue` to the capture command. To try the
standalone page interactively, run `node scripts/visual-reference/standalone/index.mjs out/examples/vue vue`
or use `react` in both places. Open either URL printed and stop the server with Ctrl+C.
The standalone example imports the project's real controls and renderer in a separate
production entry, without its router or shell. Its temporary build is removed on exit.

## Scene and expected result

| Step | Input and state | Standalone crop | Generated project crop |
| --- | --- | --- | --- |
| Control | Space activates Toggle preview, pressed becomes true | Document and background | Gallery section with all three motion tracks visible |
| Surface | Glass requested with 24 px blur, 72% opacity and 2% grain | Document card | Material preview in Appearance |
| Command | Open with Enter and type `rename`. Escape returns focus to the opener. | Filtered dialog | Filtered dialog |
| Result | Open again, type the query, press Enter. Focus returns to the opener. | Card renamed Coastal survey | Local confirmation text |

The standalone card changes material with the preview. The generated examples use
a saved glass preference from the start. In the galleries Rename is a simulated action.
React confirms it with “Renamed” and Vue names the selected action with “Action chosen: Rename”.
Both leave real files alone. The examples use English and reduced motion. The renderer can
increase opacity to preserve text contrast. The observed value is in each `state.json`.

## Host differences

- Chromium runs at 1280 × 800. The React Electron window has a 1280 × 820 viewport
  and the Vue Windows Tauri window uses 1280 × 720. Keep the native window controls
  and content insets. The desktop launchers use fresh, isolated profiles and the built frontend.
- Electron bundles its Chromium version. Tauri uses the installed WebView2 runtime.
  Playwright uses the headless Chromium shipped for its version. Font rasterization,
  focus rings and backdrop compositing can differ across these engines.
- The capture script writes explicit theme and language settings in disposable
  projects. Vue's separate decorative overlay has its random noise and image opacity
  set to zero. Both stacks keep the surface material's own fixed grain.
- The comparator checks all 12 state files, both themes and every PNG byte for byte.
  It rejects environment changes. Keep the first directory fixed while diagnosing a
  change. Inspect differences before accepting a new runtime or design as a reference.
  Never compare pixels across different hosts or use one host's image for another.
