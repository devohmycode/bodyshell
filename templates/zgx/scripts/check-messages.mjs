// Checks the interface's words: ui/locales/en.json and fr.json hold the same messages with the same {values},
// and every message a Luau script reads with ui.t("…") exists (a key followed by `..` is a prefix, completed at
// run time). `npx create-bodyshell verify` runs it.
// Usage: node scripts/check-messages.mjs [project folder]

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? '.')

function flatten(object, prefix = '', out = new Map()) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') out.set(path, value)
    else flatten(value, path, out)
  }
  return out
}

const read = (language) => flatten(JSON.parse(readFileSync(join(root, 'ui', 'locales', `${language}.json`), 'utf8')))

// The names of a message's values, ICU style: {n}, {n, number}, {state, select, open {…} other {…}}; the
// branches of a select or a plural are words, not values, but they may hold values of their own.
function values(text) {
  const names = new Set()
  let i = 0
  const message = (inBranch) => {
    while (i < text.length) {
      if (text[i] === '{') { i++; argument() }
      else if (text[i] === '}' && inBranch) return
      else i++
    }
  }
  const argument = () => {
    const name = /^\s*([^\s,{}]+)\s*/.exec(text.slice(i))
    if (!name) return
    names.add(name[1])
    i += name[0].length
    if (text[i] !== ',') { i++; return }
    i++
    const type = /^\s*(\w+)\s*,?\s*/.exec(text.slice(i))
    i += type ? type[0].length : 0
    if (['select', 'plural', 'selectordinal'].includes(type?.[1])) {
      // Branches: a key, then its words between braces.
      while (i < text.length && text[i] !== '}') {
        const key = /^\s*(?:offset:\s*\d+\s*)?[^\s{}]+\s*/.exec(text.slice(i))
        if (!key) break
        i += key[0].length
        if (text[i] !== '{') break
        i++
        message(true)
        i++
        while (/\s/.test(text[i] ?? '')) i++
      }
      i++
    } else {
      for (let depth = 1; i < text.length && depth; i++) depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0
    }
  }
  message(false)
  return [...names].sort().join()
}

const en = read('en')
const fr = read('fr')
let errors = 0
for (const [key, text] of en) {
  if (!fr.has(key)) { console.log(`fr.json: missing "${key}"`); errors++ }
  else if (values(text) !== values(fr.get(key))) { console.log(`fr.json: "${key}" does not use the same values as en.json`); errors++ }
}
for (const key of fr.keys()) if (!en.has(key)) { console.log(`fr.json: "${key}" is not in en.json`); errors++ }

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else if (entry.name.endsWith('.luau')) out.push(path)
  }
  return out
}

for (const file of walk(join(root, 'ui'))) {
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/\bui\.t\(\s*"([\w.-]+)"\s*(\.\.)?/g)) {
    const [, key, joined] = m
    const known = joined || key.endsWith('.') ? [...en.keys()].some((k) => k.startsWith(key)) : en.has(key)
    if (!known) { console.log(`${relative(root, file)}: unknown message "${key}"`); errors++ }
  }
}
console.log(`${en.size} messages, ${errors} errors`)
process.exit(errors ? 1 : 0)
