<script setup lang="ts">
// The page of command-parity.spec.ts: the thousand commands of dataset.ts in one catalogue, shown by the real
// context menu, dropdown menu and command palette, and run by the real shortcut router. Nine panels of rows
// give each panel's commands a selection; the workspace's commands act on every selected row.
import { computed, onBeforeUnmount, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CommandPalette from '@/components/ui/CommandPalette.vue'
import ContextMenu from '@/components/ui/ContextMenu.vue'
import DropdownMenu, { type MenuItem } from '@/components/ui/DropdownMenu.vue'
import {
  type CommandDefinition,
  type CommandSurface,
  createCommandCatalog,
  createShortcutRouter,
  type ShortcutArea,
  type ShortcutLayer,
  sameShortcut,
  shortcutOf,
  shortcutText,
} from '@/components/ui/shared/commands'
import {
  allows,
  type CommandRun,
  type CommandSpec,
  commandSpecs,
  PANELS,
  type ParityRecords,
  ROWS,
  rowId,
  scopes,
  scopeTitle,
} from './dataset'

// The commands of the modules the project kept: the generator removes the block of a module left out.
const modules = new Set<CommandSpec['module']>(['core'])
// @bodyshell:if agents
modules.add('agents')
// @bodyshell:end
const kept = commandSpecs().filter((spec) => modules.has(spec.module))

const records: ParityRecords = { runs: [], keys: [] }
Object.assign(window, { parity: records })

const panels = Array.from({ length: PANELS }, (_, panel) => panel)
const rowNumbers = Array.from({ length: ROWS }, (_, row) => row)
const scopeOf = (panel: number) => scopes[panel] ?? 'workspace'
const selection = ref<number[][]>(panels.map(() => [0]))
const paletteOpen = ref(false)
const panelElements: (HTMLElement | null)[] = []
let via: CommandRun['surface'] = 'palette'

function rows(scope: string) {
  const panel = scopes.indexOf(scope)
  const of = (index: number) => (selection.value[index] ?? []).map((row) => rowId(index, row))
  return panel < PANELS ? of(panel) : panels.flatMap(of)
}

// Built once: availability reads the selection when asked, so the surfaces follow it. No command has an icon.
const catalog = createCommandCatalog(
  kept.map((spec): CommandDefinition<never> => ({
    id: spec.id,
    scope: spec.scope,
    group: spec.group,
    label: spec.label,
    keywords: spec.keywords,
    surfaces: spec.scope === 'workspace' ? ['palette', 'dropdown'] : ['palette', 'context'],
    ...(spec.shortcut && { shortcut: spec.shortcut }),
    available: () => allows(spec.rule, rows(spec.scope).length),
    run: () => records.runs.push({ id: spec.id, surface: via, rows: rows(spec.scope) }),
  })),
)

// A menu joins the keys with +: it gets the shortcut as the platform writes it, in one piece.
const menuItems = (scope: string, surface: CommandSurface): MenuItem[] =>
  catalog.items(scope, surface).map((item) => ({
    id: item.id,
    label: item.label,
    disabled: item.disabled,
    ...(item.shortcut && { shortcut: [shortcutText(item.shortcut)] }),
  }))
const contextItems = computed(() => panels.map((panel) => menuItems(scopeOf(panel), 'context')))
const dropdownItems = computed(() => menuItems('workspace', 'dropdown'))
const groups = computed(() => scopes.flatMap((scope) => catalog.groups(scope)))

function runFrom(surface: 'context' | 'dropdown', scope: string, id: string) {
  via = surface
  catalog.run(scope, surface, id)
}

function runFromPalette(id: string) {
  via = 'palette'
  scopes.some((scope) => catalog.run(scope, 'palette', id))
}

const selected = (panel: number, row: number) => selection.value[panel]?.includes(row) === true
const select = (panel: number, chosen: number[]) => {
  selection.value = selection.value.map((old, index) => (index === panel ? chosen : old))
}

function toggle(panel: number, row: number) {
  const chosen = selection.value[panel] ?? []
  if (!chosen.includes(row)) select(panel, [...chosen, row])
  else if (chosen.length > 1)
    select(
      panel,
      chosen.filter((other) => other !== row),
    )
}

// As in a file list: opening the menu on a row outside the selection selects that row alone.
function target(panel: number, row: number) {
  if (!selected(panel, row)) select(panel, [row])
}

const router = createShortcutRouter()
const isPalette = (keys: readonly string[]) => sameShortcut(keys, ['Mod', 'K'], router.platform)
function scoped(layer: ShortcutLayer, scope: string, element?: () => ShortcutArea | null) {
  const binding = catalog.binding(layer, scope, element === undefined ? {} : { element })
  return router.add({
    ...binding,
    run: (keys) => {
      via = 'shortcut'
      return binding.run(keys)
    },
  })
}
// Listening after the router: whether a binding took the key.
function record(event: KeyboardEvent) {
  const keys = shortcutOf(event)
  if (keys !== undefined) records.keys.push({ keys: keys.join('+'), taken: event.defaultPrevented })
}
const stops = [
  router.add({
    layer: 'dialog',
    active: () => paletteOpen.value,
    claims: isPalette,
    run: () => {
      paletteOpen.value = false
      return true
    },
  }),
  scoped('app', 'workspace'),
  router.add({
    layer: 'page',
    claims: isPalette,
    run: () => {
      paletteOpen.value = true
      return true
    },
  }),
  ...panels.map((panel) => scoped('component', scopeOf(panel), () => panelElements[panel] ?? null)),
  router.listen(),
]
window.addEventListener('keydown', record)
onBeforeUnmount(() => {
  stops.forEach((stop) => stop())
  window.removeEventListener('keydown', record)
})
</script>

<template>
  <main class="parity">
    <div class="parity__bar">
      <AppButton @click="paletteOpen = true">Open the palette</AppButton>
      <DropdownMenu :items="dropdownItems" align="start" @select="(id) => runFrom('dropdown', 'workspace', id)">
        <AppButton>Workspace actions</AppButton>
      </DropdownMenu>
    </div>
    <div class="parity__panels">
      <div
        v-for="panel in panels"
        :key="panel"
        :ref="(element) => (panelElements[panel] = element as HTMLElement | null)"
        role="group"
        :aria-label="scopeTitle(scopeOf(panel))"
        class="parity__panel"
      >
        <ContextMenu
          v-for="row in rowNumbers"
          :key="row"
          :items="contextItems[panel] ?? []"
          :label="scopeTitle(scopeOf(panel))"
          @open="target(panel, row)"
          @select="(id) => runFrom('context', scopeOf(panel), id)"
        >
          <AppButton
            :variant="selected(panel, row) ? 'primary' : 'ghost'"
            :aria-pressed="selected(panel, row)"
            aria-haspopup="menu"
            @click="toggle(panel, row)"
          >
            {{ rowId(panel, row) }}
          </AppButton>
        </ContextMenu>
      </div>
    </div>
    <CommandPalette v-model:open="paletteOpen" :groups="groups" title="Command palette" @select="runFromPalette" />
  </main>
</template>

<style scoped>
.parity {
  display: grid;
  gap: 1rem;
  padding: 1rem;
}

.parity__bar {
  display: flex;
  gap: 0.5rem;
}

.parity__panels {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.parity__panel {
  display: grid;
  gap: 0.25rem;
  padding: 0.5rem;
  border: 1px solid hsl(var(--line));
  border-radius: 0.5rem;
}
</style>
