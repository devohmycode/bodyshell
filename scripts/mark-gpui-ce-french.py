"""Wraps the entries of the gpui-ce template's locales/fr.toml in @bodyshell markers after the modules that use them.

    python3 scripts/mark-gpui-ce-french.py templates/gpui-ce

Run it again after changing a marker or a module's files in the Rust code: the template's i18n tests require the
catalogue to hold exactly the texts of the code, in every profile.

Mirrors i18n.rs's texts_of_the_code: a `tr(`, `tr_with(` or `tr_key(` call followed by a string literal. Each use
gets the condition under which it survives generation (the module owning its file, and the markers around it);
an entry is kept unconditionally if any use is, else under the OR of its uses' conditions.
"""
import fnmatch, json, os, re, sys

root = sys.argv[1] if len(sys.argv) > 1 else 'templates/gpui-ce'
# The files each module owns, from the template's manifest (string rules only; `**` reads as `*` for fnmatch).
with open(os.path.join(root, 'bodyshell.template.json'), encoding='utf8') as f:
    manifest = json.load(f)
OWNERS = {
    name: [rule.replace('**', '*') for rule in mod.get('files', []) if isinstance(rule, str)]
    for name, mod in manifest['modules'].items()
}
IF = re.compile(r'@bodyshell:if\s+(.+?)\s*$')

def owner(rel):
    for mod, globs in OWNERS.items():
        if any(fnmatch.fnmatch(rel, g) for g in globs):
            return mod
    return None

def unescape(lit):
    out, i = [], 0
    while i < len(lit):
        c = lit[i]
        if c == '"':
            break
        if c == '\\':
            i += 1
            n = lit[i] if i < len(lit) else ''
            if n == 'n': out.append('\n')
            elif n == 't': out.append('\t')
            elif n == 'u':
                j = lit.index('}', i)
                out.append(chr(int(lit[i + 2:j], 16)))
                i = j
            else: out.append(n)
        else:
            out.append(c)
        i += 1
    return ''.join(out)

uses = {}  # text -> set of frozenset(conjuncts)
for dirpath, _, files in os.walk(os.path.join(root, 'src')):
    for f in files:
        if not f.endswith('.rs') or f == 'i18n.rs':
            continue
        path = os.path.join(dirpath, f)
        rel = os.path.relpath(path, root).replace(os.sep, '/')
        text = open(path, encoding='utf8').read()
        # condition per character offset: walk lines
        base = owner(rel)
        offsets, stack, pos = [], [], 0
        for line in text.split('\n'):
            m = IF.search(line)
            if m and '@bodyshell:if' in line:
                stack.append(m.group(1))
            elif '@bodyshell:end' in line:
                stack.pop()
            offsets.append((pos, tuple(stack)))
            pos += len(line) + 1
        def cond_at(i):
            lo, hi = 0, len(offsets) - 1
            while lo < hi:
                mid = (lo + hi + 1) // 2
                if offsets[mid][0] <= i: lo = mid
                else: hi = mid - 1
            return offsets[lo][1]
        for m in re.finditer(r'\(', text):
            i = m.start()
            before = text[:i]
            call = False
            for name in ('tr', 'tr_with', 'tr_key'):
                if before.endswith(name):
                    prev = before[:len(before) - len(name)]
                    if not (prev and (prev[-1].isalnum() or prev[-1] == '_')):
                        call = True
            if not call:
                continue
            rest = text[i + 1:].lstrip()
            if rest.startswith('"'):
                conj = set(cond_at(i))
                if base: conj.add(base)
                uses.setdefault(unescape(rest[1:]), set()).add(frozenset(conj))

def condition(conds):
    if any(not c for c in conds):
        return None
    # drop a conjunction implied by a weaker one (a && b when a alone is there)
    conds = [c for c in conds if not any(o < c for o in conds)]
    parts = sorted(' && '.join(sorted(c)) for c in conds)
    if len(parts) > 1 and any('&&' in p for p in parts):
        parts = [f'({p})' if '&&' in p else p for p in parts]
    return ' || '.join(parts)

fr_path = os.path.join(root, 'locales/fr.toml')
lines = open(fr_path, encoding='utf8').read().split('\n')
# remove existing markers so the script can run again
lines = [l for l in lines if '@bodyshell:' not in l]
entry = re.compile(r'^"((?:[^"\\]|\\.)*)"\s*=')
out, current, missing = [], None, []
for l in lines:
    m = entry.match(l)
    if m:
        key = unescape(m.group(1) + '"')
        if key not in uses:
            missing.append(key)
        c = condition(uses.get(key, {frozenset()}))
    else:
        c = current if l.strip() == '' else None  # blank lines stay in a block; comments close it
    if c != current:
        if current is not None:
            # put the end before trailing blank lines
            trail = []
            while out and out[-1] == '':
                trail.append(out.pop())
            out.append('# @bodyshell:end')
            out.extend(trail)
        if c is not None:
            out.append(f'# @bodyshell:if {c}')
        current = c
    out.append(l)
if current is not None:
    trail = []
    while out and out[-1] == '':
        trail.append(out.pop())
    out.append('# @bodyshell:end')
    out.extend(trail)
open(fr_path, 'w', encoding='utf8').write('\n'.join(out))
from collections import Counter
print('blocks:', Counter(l[len('# @bodyshell:if '):] for l in out if l.startswith('# @bodyshell:if ')))
print('entries not in code:', missing[:5], len(missing))
