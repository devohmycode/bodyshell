// Checks the app's texts: every literal key passed to t() exists in src/i18n/en.ts, and every key of en.ts is
// used somewhere (keys read through a template string count by their prefix). French has the same keys as
// English because the compiler checks fr.ts against en.ts. `npm run check:messages` and
// `npx create-bodyshell verify` run it.
// Usage: node scripts/check-messages.mjs [project folder]   (needs the project's node_modules)

import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? '.')
const require = createRequire(join(root, 'package.json'))
const ts = require('typescript')

function load(file) {
  const source = readFileSync(join(root, file), 'utf8')
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
  const module = { exports: {} }
  new Function('module', 'exports', 'require', js)(module, module.exports, () => ({}))
  return module.exports.default
}

function flatten(object, prefix = '', out = new Set()) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') out.add(path)
    else flatten(value, path, out)
  }
  return out
}

function walk(dir, out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) walk(path, out)
    else if (/\.(vue|ts)$/.test(entry.name) && !path.startsWith('src/i18n/')) out.push(path)
  }
  return out
}

const keys = flatten(load('src/i18n/en.ts'))
const used = new Set()
const prefixes = new Set()
let errors = 0
for (const file of walk('src')) {
  const text = readFileSync(join(root, file), 'utf8')
  for (const m of text.matchAll(/\bt\(\s*'([\w.-]+)'/g)) {
    used.add(m[1])
    if (!keys.has(m[1])) {
      console.log(`${file}: unknown message "${m[1]}"`)
      errors++
    }
  }
  for (const m of text.matchAll(/\bt\(\s*`([\w.-]+)\.\$\{/g)) {
    prefixes.add(`${m[1]}.`)
    if (![...keys].some((k) => k.startsWith(`${m[1]}.`))) {
      console.log(`${file}: no messages under "${m[1]}"`)
      errors++
    }
  }
  // Keys kept in the store or in data and translated later: 'section.key' strings.
  for (const m of text.matchAll(/'([a-z]+(?:\.[\w-]+)+)'/g)) if (keys.has(m[1])) used.add(m[1])
  for (const m of text.matchAll(/keypath="([\w.-]+)"/g)) {
    used.add(m[1])
    if (!keys.has(m[1])) {
      console.log(`${file}: unknown message "${m[1]}"`)
      errors++
    }
  }
}
const unused = [...keys].filter((k) => !used.has(k) && ![...prefixes].some((p) => k.startsWith(p)))
for (const k of unused) console.log(`unused message "${k}"`)
console.log(`${keys.size} messages, ${errors} unknown, ${unused.length} unused`)
process.exit(errors || unused.length ? 1 : 0)
