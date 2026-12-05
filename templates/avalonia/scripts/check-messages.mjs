// Checks the app's texts: every message file has the same keys in English and French, every message named in
// XAML or C# exists, and every message is used somewhere (keys read through an interpolated string count by
// their prefix, plurals by their ".one"/".other" pair; the shared "common.*" words may stay unused).
// `npx create-bodyshell verify` runs it.
// Usage: node scripts/check-messages.mjs [project folder]

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? '.')

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) { if (!['bin', 'obj', 'node_modules', '.git'].includes(entry.name)) walk(path, out) }
    else out.push(path)
  }
  return out
}

const files = walk(root)
const i18nDir = files.map((f) => f.match(/^(.*[\\/]Assets[\\/]i18n)[\\/]en\.json$/)).find(Boolean)?.[1]
if (!i18nDir || !existsSync(i18nDir)) { console.log('no Assets/i18n/en.json found'); process.exit(1) }

let errors = 0
const keys = new Set()
const modules = readdirSync(i18nDir).filter((f) => /(^|\.)en\.json$/.test(f)).map((f) => f.slice(0, -'en.json'.length))
for (const module of modules) {
  const en = JSON.parse(readFileSync(join(i18nDir, `${module}en.json`), 'utf8'))
  const frPath = join(i18nDir, `${module}fr.json`)
  if (!existsSync(frPath)) { console.log(`${module}fr.json is missing`); errors++; continue }
  const fr = JSON.parse(readFileSync(frPath, 'utf8'))
  for (const k of Object.keys(en)) {
    if (keys.has(k)) { console.log(`${module}en.json: "${k}" is also in another file`); errors++ }
    keys.add(k)
    if (!(k in fr)) { console.log(`${module}fr.json: missing "${k}"`); errors++ }
    else if ((en[k].match(/\{\d+[^}]*\}/g) ?? []).sort().join() !== (fr[k].match(/\{\d+[^}]*\}/g) ?? []).sort().join()) {
      console.log(`${module}fr.json: "${k}" does not use the same placeholders`); errors++
    }
  }
  for (const k of Object.keys(fr)) if (!(k in en)) { console.log(`${module}fr.json: "${k}" is not in ${module}en.json`); errors++ }
}

const sections = new Set([...keys].map((k) => k.split('.')[0]))
const exists = (k) => keys.has(k) || (keys.has(`${k}.one`) && keys.has(`${k}.other`))
const used = new Set()
const prefixes = new Set()
for (const file of files.filter((f) => /\.(axaml|cs)$/.test(f))) {
  const text = readFileSync(file, 'utf8')
  const rel = file.slice(root.length + 1)
  const named = file.endsWith('.axaml')
    ? [...text.matchAll(/DynamicResource\s+([\w.]+)/g)].map((m) => m[1])
    : [...text.matchAll(/(?<!\$)"([a-z]+(?:\.[a-z0-9_]+)+)"/g)].map((m) => m[1])
  for (const k of named) {
    if (!k.includes('.') || !sections.has(k.split('.')[0]) || /\.(json|toml|axaml|png|svg|ico|txt|md)$/.test(k)) continue
    if (exists(k)) { used.add(k); used.add(`${k}.one`); used.add(`${k}.other`) }
    else { console.log(`${rel}: unknown message "${k}"`); errors++ }
  }
  for (const m of text.matchAll(/\$"([a-z]+(?:\.[a-z0-9_]+)*)\.\{/g)) {
    if (!sections.has(m[1].split('.')[0])) continue
    prefixes.add(`${m[1]}.`)
    if (![...keys].some((k) => k.startsWith(`${m[1]}.`))) { console.log(`${rel}: no messages under "${m[1]}"`); errors++ }
  }
}
const unused = [...keys].filter((k) => !k.startsWith('common.') && !used.has(k) && ![...prefixes].some((p) => k.startsWith(p)))
for (const k of unused) console.log(`unused message "${k}"`)
console.log(`${keys.size} messages in ${modules.length} files, ${errors} errors, ${unused.length} unused`)
process.exit(errors || unused.length ? 1 : 0)
