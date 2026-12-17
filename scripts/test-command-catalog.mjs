// Run with Node 22.18 or later, which strips the types from the command catalogues.
import assert from 'node:assert/strict'
import { test } from 'node:test'

const catalogues = {
  react: 'components/ui/lib/commands.ts',
  vue: 'components/ui/shared/commands.ts',
}

// A command in the scope `files` that records its ID in `log` when it runs. `fields` override the defaults.
const command = (log, id, fields = {}) => ({
  id, scope: 'files', surfaces: ['palette'], group: 'Files', label: id, run: () => log.push(id), ...fields,
})

for (const [stack, file] of Object.entries(catalogues)) {
  const load = () => import(`../templates/${stack}/src/${file}`)

  test(stack + ': a thousand commands agree across surfaces, selection changes and module removal', async () => {
    const { createCommandCatalog, createShortcutRouter, searchCommands } = await load()
    const log = []
    let selected = 1
    // Each focused collection has ten local bindings. The last collection is optional.
    const definitions = Array.from({ length: 1000 }, (_, i) => command(log, 'item-' + i, {
      scope: 'collection-' + Math.floor(i / 10),
      label: 'Action ' + i,
      surfaces: ['context', 'dropdown', 'palette'],
      shortcut: ['Alt', String(i % 10)],
      available: () => selected >= 1 + i % 3,
    }))
    const catalog = createCommandCatalog(definitions)
    const router = createShortcutRouter({ modal: () => false })
    for (let group = 0; group < 100; group++) {
      const scope = 'collection-' + group
      const unbind = router.add(catalog.binding('page', scope))
      for (selected = 1; selected <= 3; selected++) {
        const menu = catalog.items(scope, 'context')
        assert.equal(menu.length, 10)
        assert.deepEqual(catalog.items(scope, 'dropdown'), menu)
        assert.deepEqual(catalog.groups(scope).flatMap(g => g.items), menu)
        for (const [index, item] of menu.entries()) {
          const enabled = selected > (10 * group + index) % 3
          assert.equal(item.disabled, !enabled)
          log.length = 0
          for (const surface of ['palette', 'context', 'dropdown'])
            assert.equal(catalog.run(scope, surface, item.id), enabled)
          const result = router.handle({ key: String(index), altKey: true, preventDefault() {} })
          assert.equal(result?.ran, enabled)
          assert.deepEqual(log, enabled ? Array(4).fill(item.id) : [])
        }
      }
      unbind()
      assert.equal(router.handle({ key: '0', altKey: true, preventDefault() {} }), undefined)
    }
    const reduced = createCommandCatalog(definitions.slice(0, -10))
    assert.equal(searchCommands(definitions, 'Action 999')[0].id, 'item-999')
    assert.deepEqual(reduced.groups('collection-99'), [])
    assert.equal(reduced.runShortcut('collection-99', ['Alt', '9']), false)
    assert.equal(reduced.run('collection-99', 'context', 'item-999'), false)
  })

  test(stack + ': every command needs an ID and a scope, and IDs are unique across scopes', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const twice = [command(log, 'open'), command(log, 'open', { scope: 'editor' })]
    assert.throws(() => createCommandCatalog(twice), /Duplicate command ID: open/)
    assert.throws(() => createCommandCatalog([command(log, 'open'), command(log, 'open')]), /Duplicate command ID/)
    for (const fields of [{ id: '' }, { id: '  ' }, { scope: '' }, { scope: ' ' }]) {
      assert.throws(() => createCommandCatalog([command(log, 'open', fields)]), /need an ID and a scope/)
    }
    assert.doesNotThrow(() => createCommandCatalog([command(log, 'open'), command(log, 'close')]))
  })

  test(stack + ': shortcuts are normalized, then must be unique within their scope only', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const same = [
      [['Ctrl', 'Shift', 'P'], ['shift', 'control', 'p']],
      [['Cmd', 'K'], ['Meta', 'k']],
      [['⌘', 'K'], ['command', 'K']],
      [['Option', 'X'], ['alt', 'x']],
      [['Esc'], ['Escape']],
      [['Del'], ['delete']],
      [[' Ctrl ', ' N'], ['ctrl', 'n']],
    ]
    for (const [a, b] of same) {
      const pair = [command(log, 'a', { shortcut: a }), command(log, 'b', { shortcut: b })]
      assert.throws(() => createCommandCatalog(pair), /Shortcut conflict in files: a and b/, a.join('+'))
      const apart = createCommandCatalog([pair[0], { ...pair[1], scope: 'editor' }])
      assert.equal(apart.runShortcut('files', b), true)
      assert.equal(apart.runShortcut('editor', a), true)
    }
    assert.deepEqual(log, same.flatMap(() => ['a', 'b']))
    assert.doesNotThrow(() => createCommandCatalog([
      command(log, 'new', { shortcut: ['Ctrl', 'N'] }),
      command(log, 'new-window', { shortcut: ['Ctrl', 'Shift', 'N'] }),
      command(log, 'new-tab', { shortcut: ['Meta', 'N'] }),
      command(log, 'next', { shortcut: ['N'] }),
    ]))
    const invalid = [[], [''], [' '], ['Ctrl'], ['Ctrl', 'Shift'], ['Ctrl', 'A', 'B'], ['A', 'a'],
      ['Ctrl', 'Control', 'A'], ['Cmd', 'Meta', 'A']]
    for (const shortcut of invalid) {
      assert.equal(createCommandCatalog([command(log, 'open', { shortcut: ['F2'] })])
        .runShortcut('files', shortcut), false)
      assert.throws(() => createCommandCatalog([command(log, 'bad', { shortcut })]), /Invalid shortcut/,
        JSON.stringify(shortcut))
    }
  })

  test(stack + ': each surface lists only the commands that declare it, in the order given', async () => {
    const { createCommandCatalog, commandText } = await load()
    const log = []
    const icon = { name: 'copy' }
    const catalog = createCommandCatalog([
      command(log, 'new', { shortcut: ['Ctrl', 'N'] }),
      command(log, 'copy', { surfaces: ['context', 'dropdown'], group: 'Edit', icon, keywords: 'clipboard' }),
      command(log, 'rename', { surfaces: ['dropdown', 'palette'], group: 'Edit' }),
      command(log, 'close', { group: 'Files' }),
      command(log, 'delete', { surfaces: ['context'], danger: true, separated: true }),
      command(log, 'wrap', { surfaces: ['dropdown'], checked: () => true }),
      command(log, 'hidden', { surfaces: [] }),
      command(log, 'find', { scope: 'editor' }),
    ])
    const ids = (scope, surface) => catalog.items(scope, surface).map(item => item.id)
    assert.deepEqual(ids('files', 'palette'), ['new', 'rename', 'close'])
    assert.deepEqual(ids('files', 'context'), ['copy', 'delete'])
    assert.deepEqual(ids('files', 'dropdown'), ['copy', 'rename', 'wrap'])
    assert.deepEqual(ids('editor', 'palette'), ['find'])
    assert.deepEqual(ids('editor', 'context'), [])
    assert.deepEqual(ids('missing', 'palette'), [])

    // Optional fields appear only when the definition sets them.
    assert.deepEqual(catalog.items('files', 'context'), [
      { id: 'copy', label: 'copy', disabled: false, icon, keywords: 'clipboard' },
      { id: 'delete', label: 'delete', disabled: false, danger: true, separated: true },
    ])
    assert.equal(catalog.items('files', 'context')[0].icon, icon)
    assert.deepEqual(catalog.items('files', 'dropdown')[2], { id: 'wrap', label: 'wrap', disabled: false, checked: true })

    // A projection hands out a copy of the shortcut, never the definition's own array.
    const [first] = catalog.items('files', 'palette')
    assert.deepEqual(first, { id: 'new', label: 'new', disabled: false, shortcut: ['Ctrl', 'N'] })
    first.shortcut.push('X')
    assert.deepEqual(catalog.items('files', 'palette')[0].shortcut, ['Ctrl', 'N'])
    assert.equal(catalog.runShortcut('files', ['Ctrl', 'N']), true)

    // The palette groups its own commands by first appearance and keeps their order.
    const groups = catalog.groups('files').map(group => [group.label, group.items.map(item => item.id)])
    assert.deepEqual(groups, [['Files', ['new', 'close']], ['Edit', ['rename']]])
    assert.deepEqual(catalog.groups('missing'), [])

    assert.equal(commandText({ label: 'Copy path', keywords: 'clipboard' }), 'Copy path clipboard')
    assert.equal(commandText({ label: 'Open' }).trim(), 'Open')
    assert.deepEqual(log, ['new'])
  })

  test(stack + ': editing the source definitions cannot bypass registration', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const open = command(log, 'open', { shortcut: ['F2'] })
    const definitions = [open]
    const catalog = createCommandCatalog(definitions)
    definitions.push(command(log, 'extra'))
    open.id = 'changed'
    open.surfaces.push('dropdown')
    open.shortcut[0] = 'F3'
    assert.deepEqual(catalog.groups('files')[0].items.map(item => item.id), ['open'])
    assert.deepEqual(catalog.items('files', 'palette')[0].shortcut, ['F2'])
    assert.deepEqual(catalog.items('files', 'dropdown'), [])
    assert.equal(catalog.run('files', 'dropdown', 'open'), false)
    assert.equal(catalog.runShortcut('files', ['F2']), true)
    assert.deepEqual(log, ['open'])
  })

  test(stack + ': availability and checked state are read again at every call', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const state = { available: true, checked: false }
    const catalog = createCommandCatalog([command(log, 'save', {
      surfaces: ['palette', 'dropdown'], shortcut: ['Ctrl', 'S'],
      available: () => state.available, checked: () => state.checked,
    })])
    const shown = () => catalog.items('files', 'dropdown')[0]
    assert.deepEqual([shown().disabled, shown().checked], [false, false])
    Object.assign(state, { available: false, checked: true })
    assert.deepEqual([shown().disabled, shown().checked], [true, true])
    assert.equal(catalog.groups('files')[0].items[0].disabled, true)
    assert.equal(catalog.run('files', 'dropdown', 'save'), false)
    assert.equal(catalog.runShortcut('files', ['Ctrl', 'S']), false)
    Object.assign(state, { available: true, checked: false })
    assert.deepEqual([shown().disabled, shown().checked], [false, false])
    assert.equal(catalog.run('files', 'dropdown', 'save'), true)
    assert.equal(catalog.runShortcut('files', ['ctrl', 's']), true)
    assert.deepEqual(log, ['save', 'save'])
  })

  test(stack + ': a translated catalogue changes the texts, never the action an ID runs', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const define = ({ group, open, rename, keywords }) => createCommandCatalog([
      command(log, 'open', { group, label: open, keywords, shortcut: ['Ctrl', 'O'] }),
      // Two commands may share a label: only the ID decides what runs.
      command(log, 'rename', { group, label: rename }),
      command(log, 'rename-file', { group, label: rename, surfaces: ['palette', 'context'] }),
    ])
    const english = define({ group: 'Files', open: 'Open', rename: 'Rename', keywords: 'load' })
    const french = define({ group: 'Fichiers', open: 'Ouvrir', rename: 'Renommer', keywords: 'charger' })
    const view = catalog => catalog.groups('files').map(group => [group.label, group.items.map(i => [i.id, i.label])])
    assert.deepEqual(view(english), [['Files', [['open', 'Open'], ['rename', 'Rename'], ['rename-file', 'Rename']]]])
    assert.deepEqual(view(french),
      [['Fichiers', [['open', 'Ouvrir'], ['rename', 'Renommer'], ['rename-file', 'Renommer']]]])
    assert.equal(french.items('files', 'palette')[0].keywords, 'charger')
    for (const catalog of [english, french]) {
      for (const id of ['open', 'rename', 'rename-file']) assert.equal(catalog.run('files', 'palette', id), true)
      assert.equal(catalog.run('files', 'context', 'rename-file'), true)
      assert.equal(catalog.runShortcut('files', ['Ctrl', 'O']), true)
      for (const label of ['Open', 'Ouvrir', 'Rename', 'Renommer']) {
        assert.equal(catalog.run('files', 'palette', label), false)
      }
    }
    const once = ['open', 'rename', 'rename-file', 'rename-file', 'open']
    assert.deepEqual(log, [...once, ...once])
  })

  test(stack + ': every surface and the shortcut dispatch the same action', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const everywhere = ['palette', 'context', 'dropdown']
    const catalog = createCommandCatalog([
      command(log, 'copy', { surfaces: everywhere, shortcut: ['Ctrl', 'C'] }),
      command(log, 'cut', { surfaces: everywhere, shortcut: ['Ctrl', 'X'] }),
    ])
    for (const surface of everywhere) assert.equal(catalog.run('files', surface, 'copy'), true)
    assert.equal(catalog.runShortcut('files', ['C', 'Control']), true)
    assert.deepEqual(log, ['copy', 'copy', 'copy', 'copy'])
  })

  test(stack + ': execution refuses what the surface would not offer at that moment', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    let available = true
    const catalog = createCommandCatalog([
      command(log, 'save', { shortcut: ['Ctrl', 'S'], available: () => available }),
      command(log, 'pin', { surfaces: ['context'], available: () => false }),
      command(log, 'find', { scope: 'editor', shortcut: ['Ctrl', 'F'] }),
    ])
    // A menu still shows the item it listed before the command became unavailable.
    const [listed] = catalog.items('files', 'palette')
    assert.equal(listed.disabled, false)
    available = false
    assert.equal(catalog.run('files', 'palette', listed.id), false)
    assert.equal(catalog.runShortcut('files', ['Ctrl', 'S']), false)
    assert.equal(catalog.run('files', 'context', 'pin'), false)
    available = true
    for (const [scope, surface, id] of [
      ['files', 'context', 'save'],
      ['files', 'dropdown', 'save'],
      ['editor', 'palette', 'save'],
      ['files', 'palette', 'find'],
      ['files', 'palette', 'missing'],
      ['missing', 'palette', 'save'],
    ]) {
      assert.equal(catalog.run(scope, surface, id), false, [scope, surface, id].join(' '))
    }
    assert.equal(catalog.runShortcut('files', ['Ctrl', 'F']), false)
    assert.equal(catalog.runShortcut('files', ['Ctrl', 'Q']), false)
    assert.equal(catalog.runShortcut('missing', ['Ctrl', 'S']), false)
    assert.deepEqual(log, [])
    assert.equal(catalog.run('files', 'palette', 'save'), true)
    assert.equal(catalog.runShortcut('editor', ['Ctrl', 'F']), true)
    assert.deepEqual(log, ['save', 'find'])
  })

  // The palette's commands in each language, in the order the app declares them.
  const palettes = {
    en: [
      { id: 'new-file', label: 'New file' },
      { id: 'copy-path', label: 'Copy the path', keywords: 'clipboard' },
      { id: 'rename-file', label: 'Rename' },
      { id: 'settings', label: 'Settings', keywords: 'preferences appearance' },
      { id: 'rename', label: 'Rename the workspace' },
      { id: 'theme-dark', label: 'Dark theme', keywords: 'night' },
    ],
    fr: [
      { id: 'new-file', label: 'Nouveau fichier' },
      { id: 'copy-path', label: 'Copier le chemin', keywords: 'presse-papiers' },
      { id: 'rename-file', label: 'Renommer' },
      { id: 'settings', label: 'Paramètres', keywords: 'préférences apparence' },
      { id: 'rename', label: 'Renommer l’espace de travail' },
      { id: 'theme-dark', label: 'Thème sombre', keywords: 'nuit' },
    ],
  }
  const ids = (found) => found.map((item) => item.id)

  test(stack + ': an exact match comes before a partial one, and a partial one before a typing mistake', async () => {
    const { searchCommands } = await load()
    const cases = {
      en: [
        ['rename', ['rename-file', 'rename']],
        ['Rename the workspace', ['rename']],
        ['ren work', ['rename']],
        ['the', ['copy-path', 'rename', 'theme-dark']],
        ['clipboard', ['copy-path']],
        ['renmae', ['rename-file', 'rename']],
        ['setings', ['settings']],
        ['nigth', ['theme-dark']],
        ['zzz', []],
        ['pn', []],
      ],
      fr: [
        ['renommer', ['rename-file', 'rename']],
        ['parametres', ['settings']],
        ['PARAMÈTRES', ['settings']],
        ['preferences', ['settings']],
        ['presse papiers', ['copy-path']],
        ['l\'espace', ['rename']],
        ['renomer', ['rename-file', 'rename']],
        ['theme sombre', ['theme-dark']],
        ['parametrs', ['settings']],
        ['aucune', []],
      ],
    }
    for (const [language, list] of Object.entries(cases)) {
      for (const [query, expected] of list) {
        assert.deepEqual(ids(searchCommands(palettes[language], query)), expected, `${language} ${query}`)
      }
    }
  })

  test(stack + ': equal matches keep their order, and an empty search keeps every command', async () => {
    const { commandRank, foldText, searchCommands } = await load()
    for (const items of Object.values(palettes)) {
      assert.deepEqual(searchCommands(items, ''), items)
      assert.deepEqual(searchCommands(items, '   '), items)
    }
    const twins = [{ id: 'b', label: 'Export' }, { id: 'a', label: 'Export' }, { id: 'c', label: 'Export all' }]
    assert.deepEqual(ids(searchCommands(twins, 'export')), ['b', 'a', 'c'])
    assert.deepEqual(ids(searchCommands([...twins].reverse(), 'export')), ['a', 'b', 'c'])
    assert.equal(foldText('  Œuvre  Éclair ’n Straße '), 'oeuvre eclair \'n strasse')
    const rank = (label, query, keywords) => commandRank({ label, keywords }, query)
    const order = [rank('Rename', 'rename'), rank('Rename the workspace', 'rename'), rank('Rename the workspace', 'work'),
      rank('Copy the path', 'he pa'), rank('Copy', 'clip', 'clipboard'), rank('Rename', 'renmae'),
      rank('Preferences window', 'preferenses windw')]
    assert.deepEqual(order, [...order].sort((a, b) => a - b))
    assert.equal(new Set(order).size, order.length)
    assert.equal(rank('Pin', 'pn'), undefined)
    // Punctuation alone is matched as written, never as an empty search.
    const marks = [{ id: 'a', label: 'Settings' }, { id: 'b', label: 'New file…' }, { id: 'c', label: 'Go', keywords: 'C++' }]
    assert.deepEqual(ids(searchCommands(marks, '???')), [])
    assert.deepEqual(ids(searchCommands(marks, '…')), ['b'])
    assert.deepEqual(ids(searchCommands(marks, '++')), ['c'])
    assert.equal(rank('Rename', 'xyzzy'), undefined)
  })

  test(stack + ': favourites and history keep only the allowed IDs', async () => {
    const { createCommandMemory } = await load()
    const store = new Map()
    const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
    const allowed = ['new-file', 'copy-path', 'rename-file', 'settings', 'rename']
    const saved = () => JSON.parse(store.get('app.commands'))

    const memory = createCommandMemory(storage, 'app.commands', 3)
    assert.deepEqual(memory.read(allowed), { favourites: [], recent: [] })
    for (const id of ['new-file', 'settings', 'new-file', 'unknown', 'rename', 'copy-path']) memory.record(id, allowed)
    assert.deepEqual(memory.read(allowed).recent, ['copy-path', 'rename', 'new-file'])
    memory.toggleFavourite('settings', allowed)
    memory.toggleFavourite('Settings', allowed)
    memory.toggleFavourite('new-file', allowed)
    assert.deepEqual(memory.read(allowed).favourites, ['settings', 'new-file'])
    assert.deepEqual(memory.toggleFavourite('new-file', allowed).favourites, ['settings'])
    assert.deepEqual(saved(), { favourites: ['settings'], recent: ['copy-path', 'rename', 'new-file'] })

    // A new page reads them back; the history empties without losing the favourites.
    const again = createCommandMemory(storage, 'app.commands', 3)
    assert.deepEqual(again.read(allowed), saved())
    assert.deepEqual(again.clearHistory(allowed), { favourites: ['settings'], recent: [] })
    assert.deepEqual(saved().recent, [])

    // A removed module takes its commands out of both lists, on screen at once and in storage at the next change.
    again.record('rename', allowed)
    const remaining = allowed.filter((id) => id !== 'settings' && id !== 'rename')
    assert.deepEqual(again.read(remaining), { favourites: [], recent: [] })
    assert.deepEqual(saved().favourites, ['settings'])
    again.record('copy-path', remaining)
    assert.deepEqual(saved(), { favourites: [], recent: ['copy-path'] })
    assert.ok(!store.get('app.commands').includes('Settings'))
  })

  test(stack + ': an unreadable or missing storage gives an empty memory that still works', async () => {
    const { createCommandMemory } = await load()
    const allowed = ['a', 'b']
    for (const value of ['not json', '[1, 2]', 'null', '{"favourites": "a", "recent": [1, "b", "b"]}',
      '{"__proto__": {"recent": ["a"]}}']) {
      const memory = createCommandMemory({ getItem: () => value, setItem() {} }, 'key')
      const read = memory.read(allowed)
      assert.deepEqual(read.favourites, [], value)
      assert.ok(read.recent.every((id) => id === 'b') && read.recent.length <= 1, value)
    }
    const full = createCommandMemory({ getItem: () => null, setItem() { throw new Error('full') } }, 'key')
    assert.deepEqual(full.record('a', allowed).recent, ['a'])
    assert.deepEqual(full.read(allowed).recent, ['a'])
    const none = createCommandMemory(undefined, 'key')
    assert.deepEqual(none.read(allowed), { favourites: [], recent: [] })
    assert.deepEqual(none.toggleFavourite('b', allowed).favourites, ['b'])
  })

  test(stack + ': Mod is ⌘ on Apple systems and Ctrl elsewhere, for dispatch and conflicts', async () => {
    const { createCommandCatalog, shortcutPlatform } = await load()
    assert.equal(shortcutPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)'), 'apple')
    assert.equal(shortcutPlatform('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), 'apple')
    assert.equal(shortcutPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'other')
    assert.equal(shortcutPlatform('Mozilla/5.0 (X11; Linux x86_64)'), 'other')
    const log = []
    const apple = createCommandCatalog([command(log, 'palette', { shortcut: ['Mod', 'K'] })], { platform: 'apple' })
    const other = createCommandCatalog([command(log, 'palette', { shortcut: ['mod', 'k'] })], { platform: 'other' })
    assert.equal(apple.runShortcut('files', ['Ctrl', 'K']), false)
    assert.equal(apple.runShortcut('files', ['Meta', 'K']), true)
    assert.equal(other.runShortcut('files', ['Meta', 'K']), false)
    assert.equal(other.runShortcut('files', ['Ctrl', 'K']), true)
    assert.equal(apple.binds('files', ['Cmd', 'K']), true)
    assert.equal(apple.binds('files', ['K']), false)
    assert.deepEqual(log, ['palette', 'palette'])
    const { sameShortcut } = await load()
    assert.equal(sameShortcut(['Meta', 'K'], ['Mod', 'k'], 'apple'), true)
    assert.equal(sameShortcut(['Ctrl', 'K'], ['Mod', 'K'], 'apple'), false)
    assert.equal(sameShortcut(['Ctrl', 'K'], ['Mod', 'K'], 'other'), true)
    assert.equal(sameShortcut(['Ctrl'], ['Ctrl'], 'other'), false)
    const pair = [command(log, 'a', { shortcut: ['Mod', 'S'] }), command(log, 'b', { shortcut: ['Ctrl', 'S'] })]
    assert.throws(() => createCommandCatalog(pair, { platform: 'other' }), /Shortcut conflict in files: a and b/)
    assert.doesNotThrow(() => createCommandCatalog(pair, { platform: 'apple' }))
  })

  test(stack + ': shortcuts are shown as the platform shows them, in the language given', async () => {
    const { formatShortcut, shortcutText } = await load()
    const french = { shift: 'Maj', delete: 'Suppr', escape: 'Échap', enter: 'Entrée', space: 'Espace' }
    assert.deepEqual(formatShortcut(['Shift', 'Mod', 'p'], { platform: 'apple' }), ['⇧', '⌘', 'P'])
    assert.deepEqual(formatShortcut(['Shift', 'Mod', 'p'], { platform: 'other' }), ['Ctrl', 'Shift', 'P'])
    assert.deepEqual(formatShortcut(['Shift', 'Mod', 'p'], { platform: 'other', names: french }), ['Ctrl', 'Maj', 'P'])
    assert.deepEqual(formatShortcut(['Meta', 'Alt', 'Ctrl', 'Shift', 'X'], { platform: 'apple' }), ['⌃', '⌥', '⇧', '⌘', 'X'])
    assert.deepEqual(formatShortcut(['Del'], { platform: 'other', names: french }), ['Suppr'])
    assert.deepEqual(formatShortcut(['Del'], { platform: 'other' }), ['Del'])
    assert.deepEqual(formatShortcut(['Del'], { platform: 'apple', names: french }), ['⌦'])
    assert.deepEqual(formatShortcut(['F2'], { platform: 'apple' }), ['F2'])
    assert.deepEqual(formatShortcut(['Ctrl', ','], { platform: 'other' }), ['Ctrl', ','])
    assert.equal(shortcutText(['Mod', 'K'], { platform: 'apple' }), '⌘K')
    assert.equal(shortcutText(['Mod', 'K'], { platform: 'other' }), 'Ctrl+K')
    assert.equal(shortcutText(['Mod', 'Shift', 'Space'], { platform: 'other', names: french }), 'Ctrl+Maj+Espace')
  })

  test(stack + ': a key press makes a chord, and composing text makes none', async () => {
    const { isComposing, shortcutOf } = await load()
    const press = (key, fields = {}) =>
      ({ key, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, preventDefault() {}, ...fields })
    assert.deepEqual(shortcutOf(press('k', { ctrlKey: true })), ['Ctrl', 'K'])
    assert.deepEqual(shortcutOf(press('P', { metaKey: true, shiftKey: true })), ['Shift', 'Meta', 'P'])
    assert.deepEqual(shortcutOf(press(' ')), ['Space'])
    assert.deepEqual(shortcutOf(press('F2')), ['F2'])
    // Option+N on a Mac is a dead key, Option+K a sign: the key's place still names it.
    assert.deepEqual(shortcutOf(press('Dead', { altKey: true, code: 'KeyN' })), ['Alt', 'N'])
    assert.deepEqual(shortcutOf(press('˚', { altKey: true, metaKey: true, code: 'KeyK' })), ['Alt', 'Meta', 'K'])
    for (const key of ['Control', 'Shift', 'Meta', 'Alt', 'Dead', 'Process', 'Unidentified', '']) {
      assert.equal(shortcutOf(press(key)), undefined, key)
    }
    assert.equal(isComposing(press('Enter', { isComposing: true })), true)
    assert.equal(isComposing(press('Enter', { keyCode: 229 })), true)
    assert.equal(isComposing(press('Process')), true)
    assert.equal(isComposing(press('Enter', { keyCode: 13 })), false)
  })

  test(stack + ': fields keep the keys that edit text, and the host keeps its own', async () => {
    const { editsText, reservedShortcut } = await load()
    for (const [keys, platform] of [
      [['A'], 'other'], [['Shift', 'A'], 'other'], [['Space'], 'other'], [['Enter'], 'apple'], [['Shift', 'Enter'], 'other'],
      [['Del'], 'other'], [['Backspace'], 'apple'], [['Ctrl', 'Backspace'], 'other'], [['Shift', 'Home'], 'other'],
      [['Alt', 'ArrowLeft'], 'apple'], [['Mod', 'A'], 'apple'], [['Ctrl', 'C'], 'other'], [['Meta', 'V'], 'apple'],
      [['Ctrl', 'Z'], 'other'], [['Ctrl', 'Shift', 'Z'], 'other'], [['Ctrl', 'Y'], 'other'], [['Alt', 'E'], 'apple'],
      // AltGr is Ctrl+Alt on Windows; Control+K deletes to the end of the line in a Mac field.
      [['Ctrl', 'Alt', 'E'], 'other'], [['Ctrl', 'K'], 'apple'], [['Tab'], 'other'],
    ]) {
      assert.equal(editsText(keys, platform), true, keys.join('+') + ' on ' + platform)
    }
    for (const [keys, platform] of [
      [['F2'], 'other'], [['Escape'], 'other'], [['Ctrl', 'K'], 'other'], [['Meta', 'K'], 'apple'],
      [['Ctrl', 'Enter'], 'other'], [['Meta', 'Enter'], 'apple'], [['Ctrl', ','], 'other'], [['Ctrl', 'D'], 'other'],
      [['Meta', 'C'], 'other'], [['Ctrl', 'C'], 'apple'],
    ]) {
      assert.equal(editsText(keys, platform), false, keys.join('+') + ' on ' + platform)
    }
    for (const [keys, platform] of [
      [['Tab'], 'other'], [['Shift', 'Tab'], 'apple'], [['Ctrl', 'Tab'], 'other'], [['Mod', 'W'], 'apple'],
      [['Ctrl', 'W'], 'other'], [['Ctrl', 'Shift', 'T'], 'other'], [['Meta', 'Q'], 'apple'], [['Alt', 'F4'], 'other'],
      [['F5'], 'other'], [['Ctrl', 'R'], 'other'], [['Ctrl', 'L'], 'other'], [['F12'], 'apple'], [['Meta', 'E'], 'other'],
    ]) {
      assert.equal(reservedShortcut(keys, platform), true, keys.join('+') + ' on ' + platform)
    }
    for (const [keys, platform] of [
      [['Ctrl', 'K'], 'other'], [['Meta', 'K'], 'apple'], [['Ctrl', 'W'], 'apple'], [['F2'], 'other'],
      [['Ctrl', 'Alt', 'N'], 'other'], [['Ctrl', ','], 'other'], [['Del'], 'other'],
    ]) {
      assert.equal(reservedShortcut(keys, platform), false, keys.join('+') + ' on ' + platform)
    }
  })

  // A stand-in for DOM elements: each knows its parent, and a field takes text.
  const node = (parent, fields = {}) => ({
    parent, ...fields, contains(other) {
      for (let item = other; item; item = item.parent) if (item === this) return true
      return false
    },
  })
  const keyboard = async (platform = 'other') => {
    const { createShortcutRouter } = await load()
    let blocking = false
    const router = createShortcutRouter({
      platform, editable: (target) => target?.field === true, modal: () => blocking,
    })
    const press = (target, key, fields = {}) => {
      const event = {
        key, target, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true }, ...fields,
      }
      return { result: router.handle(event), consumed: event.defaultPrevented }
    }
    return { router, press, block: (value) => { blocking = value } }
  }

  test(stack + ': a dialog, then the focused component, then the page, then the app take a key', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    const catalog = createCommandCatalog([
      command(log, 'app:rename', { scope: 'app', shortcut: ['F2'] }),
      command(log, 'app:settings', { scope: 'app', shortcut: ['Ctrl', ','] }),
      command(log, 'page:rename', { scope: 'page', shortcut: ['F2'] }),
      command(log, 'files:rename', { scope: 'files', shortcut: ['F2'] }),
      command(log, 'row:rename', { scope: 'row', shortcut: ['F2'] }),
      command(log, 'dialog:rename', { scope: 'dialog', shortcut: ['F2'] }),
    ], { platform: 'other' })
    const { router, press, block } = await keyboard()
    const body = node(undefined)
    const list = node(body)
    const row = node(list)
    const button = node(row)
    const dialog = node(body)
    const field = node(dialog, { field: true })
    let open = false
    router.add(catalog.binding('app', 'app'))
    router.add(catalog.binding('page', 'page'))
    router.add(catalog.binding('component', 'files', { element: () => list }))
    // Added after its container, but innermost: it answers first.
    router.add(catalog.binding('component', 'row', { element: () => row }))
    const removeDialog = router.add(catalog.binding('dialog', 'dialog', { element: () => dialog, active: () => open }))

    assert.deepEqual(press(button, 'F2').result, { layer: 'component', ran: true })
    assert.deepEqual(press(list, 'F2').result, { layer: 'component', ran: true })
    assert.deepEqual(press(body, 'F2').result, { layer: 'page', ran: true })
    assert.deepEqual(press(body, ',', { ctrlKey: true }).result, { layer: 'app', ran: true })
    assert.deepEqual(log, ['row:rename', 'files:rename', 'page:rename', 'app:settings'])

    // An open dialog takes its keys and blocks those it does not claim, even with the focus behind it.
    open = true
    log.length = 0
    assert.deepEqual(press(button, 'F2').result, { layer: 'dialog', ran: true })
    const settings = press(body, ',', { ctrlKey: true })
    assert.deepEqual(settings, { result: undefined, consumed: false })
    // Text keys stay in the dialog's field.
    assert.deepEqual(press(field, 'a'), { result: undefined, consumed: false })
    assert.deepEqual(press(field, 'F2').result, { layer: 'dialog', ran: true })
    assert.deepEqual(log, ['dialog:rename', 'dialog:rename'])
    open = false
    removeDialog()

    // A surface the router does not know, such as a menu, leaves only the components with the focus.
    block(true)
    log.length = 0
    assert.equal(press(body, 'F2').result, undefined)
    assert.deepEqual(press(list, 'F2').result, { layer: 'component', ran: true })
    block(false)
    assert.deepEqual(log, ['files:rename'])
  })

  test(stack + ': a key runs one action at most, and never while it is typed or composed', async () => {
    const { createCommandCatalog } = await load()
    const log = []
    let available = true
    const catalog = createCommandCatalog([
      command(log, 'delete', { shortcut: ['Del'], available: () => available }),
      command(log, 'app:delete', { scope: 'app', shortcut: ['Del'] }),
      command(log, 'palette', { scope: 'app', shortcut: ['Mod', 'K'] }),
      command(log, 'close', { scope: 'app', shortcut: ['Mod', 'W'] }),
      command(log, 'next', { scope: 'app', shortcut: ['J'] }),
    ], { platform: 'apple' })
    const { router, press } = await keyboard('apple')
    const body = node(undefined)
    const list = node(body)
    const field = node(body, { field: true })
    router.add(catalog.binding('app', 'app'))
    const remove = router.add(catalog.binding('component', 'files', { element: () => list }))

    // An action that can no longer run is refused, and the key does not fall to the app.
    available = false
    assert.deepEqual(press(list, 'Delete'), { result: { layer: 'component', ran: false }, consumed: true })
    available = true
    assert.deepEqual(press(list, 'Delete').result, { layer: 'component', ran: true })
    // Held down, a toggle or a submission does not repeat.
    assert.deepEqual(press(list, 'Delete', { repeat: true }), { result: { layer: 'component', ran: false }, consumed: true })
    // A key already handled by the element with the focus is left alone.
    assert.deepEqual(press(list, 'Delete', { defaultPrevented: true }).result, undefined)
    // In a field, Delete deletes text and J is a letter; ⌘K is no text key, so the app still has it.
    assert.deepEqual(press(field, 'Delete'), { result: undefined, consumed: false })
    assert.deepEqual(press(field, 'j'), { result: undefined, consumed: false })
    assert.deepEqual(press(field, 'k', { metaKey: true }).result, { layer: 'app', ran: true })
    // While an input method composes, even Enter, Escape and ⌘K are its own.
    for (const fields of [{ isComposing: true }, { keyCode: 229 }]) {
      assert.deepEqual(press(field, 'k', { metaKey: true, ...fields }), { result: undefined, consumed: false })
      assert.deepEqual(press(body, 'j', fields), { result: undefined, consumed: false })
    }
    // Ctrl+K is not ⌘K on a Mac, and ⌘W closes the window.
    assert.equal(press(body, 'k', { ctrlKey: true }).result, undefined)
    assert.deepEqual(press(body, 'w', { metaKey: true }), { result: undefined, consumed: false })
    remove()
    assert.deepEqual(press(list, 'Delete').result, { layer: 'app', ran: true })
    assert.deepEqual(log, ['delete', 'palette', 'app:delete'])
  })
}
