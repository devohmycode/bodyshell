// Checks that the web templates share one list of checks for their base components: the files of
// tests/components that the four copies keep the same (checks.ts, base-components.spec.ts and
// warm-up.setup.ts) do not differ from react's, the reference. Each template's own gallery.ts, which
// finds the samples on its Components page, is not compared.
// Usage: node scripts/check-component-tests.mjs

import { readFileSync } from 'node:fs'

const TEMPLATES = ['react', 'vue', 'solid', 'angular']
const SHARED = ['checks.ts', 'base-components.spec.ts', 'warm-up.setup.ts']
const root = new URL('../templates/', import.meta.url)

const read = (stack, file) =>
  readFileSync(new URL(`${stack}/tests/components/${file}`, root), 'utf8').replace(/\r\n/g, '\n')

let failed = false
for (const file of SHARED) {
  const reference = read(TEMPLATES[0], file)
  for (const stack of TEMPLATES.slice(1)) {
    if (read(stack, file) === reference) continue
    console.error(`✗ templates/${stack}/tests/components/${file} differs from templates/${TEMPLATES[0]}'s`)
    failed = true
  }
}
if (failed) {
  console.error('Change the reference in templates/react, then copy it to the other web templates.')
  process.exit(1)
}
console.log(`✓ ${SHARED.join(', ')}: the same in ${TEMPLATES.join(', ')}`)
