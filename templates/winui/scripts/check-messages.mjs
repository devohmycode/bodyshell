// Checks the app's texts: Strings/en-US/Resources.resw and Strings/fr-FR/Resources.resw have the same keys, no
// key is also the group of other keys (the resource compiler refuses it), every key named in XAML or C# exists,
// and every key is used somewhere (keys read through an interpolated string count by their prefix, e.g.
// Loc[$"nav.{tag}"] counts every "nav." key). `npx create-bodyshell verify` runs it.
// Usage: node scripts/check-messages.mjs [project folder]

import { readdirSync, readFileSync } from 'node:fs'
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

function keysOf(file) {
  const text = readFileSync(file, 'utf8')
  return new Set([...text.matchAll(/<data name="([^"]+)"/g)].map(m => m[1]))
}

const files = walk(root)
const resw = (lang) => files.find(f => f.replaceAll('\\', '/').endsWith(`/Strings/${lang}/Resources.resw`))
const enFile = resw('en-US')
const frFile = resw('fr-FR')
if (!enFile || !frFile) { console.log('no Strings/en-US and Strings/fr-FR Resources.resw found'); process.exit(1) }

let errors = 0
const fail = (message) => { console.log(message); errors++ }
const en = keysOf(enFile)
const fr = keysOf(frFile)
for (const key of en) if (!fr.has(key)) fail(`fr-FR: missing "${key}"`)
for (const key of fr) if (!en.has(key)) fail(`fr-FR: "${key}" is not in en-US`)
for (const key of en) {
  for (const other of en) if (other.startsWith(`${key}.`)) { fail(`"${key}" is a text and the group of "${other}"`); break }
}

const used = new Set()
const prefixes = new Set()
for (const file of files.filter(f => /\.(xaml|cs)$/.test(f))) {
  const text = readFileSync(file, 'utf8')
  const name = file.slice(root.length + 1)
  for (const m of text.matchAll(/Loc\.Get\('([\w.]+)'\)|Loc\[\s*"([\w.]+)"\s*\]|Loc\.(?:Get|Format)\(\s*"([\w.]+)"/g)) {
    const key = m[1] ?? m[2] ?? m[3]
    used.add(key)
    if (!en.has(key)) fail(`${name}: unknown text "${key}"`)
  }
  for (const m of text.matchAll(/Loc\[\s*\$"([\w.]+)\.\{|Loc\.(?:Get|Format)\(\s*\$"([\w.]+)\.\{/g)) {
    const prefix = `${m[1] ?? m[2]}.`
    prefixes.add(prefix)
    if (![...en].some(k => k.startsWith(prefix))) fail(`${name}: no texts under "${prefix}"`)
  }
}
const unused = [...en].filter(k => !used.has(k) && ![...prefixes].some(p => k.startsWith(p)))
for (const key of unused) console.log(`unused text "${key}"`)
console.log(`${en.size} texts, ${errors} errors, ${unused.length} unused`)
process.exit(errors || unused.length ? 1 : 0)
