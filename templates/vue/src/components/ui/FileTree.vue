<script setup lang="ts">
// The files a run touched, as a folder tree: folders open and shut, each file shows the lines it
// gained and lost, and a folder sums up its files. Picking a file selects it; the arrow keys walk
// the tree as in a file explorer. Added files are tinted and deleted ones struck through.
// After the File tree of assistant-ui (MIT) and of AI Elements and AI Elements Vue (Apache 2.0).
import { ChevronRight, File, Folder, FolderOpen } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export type FileChange = 'added' | 'modified' | 'deleted'

export interface FileTreeNode {
  name: string
  /** A folder's content; a node without children is a file. */
  children?: FileTreeNode[]
  added?: number
  removed?: number
  change?: FileChange
}

interface Row {
  node: FileTreeNode
  path: string
  parent: string | undefined
  level: number
  position: number
  size: number
  folder: boolean
  open: boolean
  added: number
  removed: number
}

const props = withDefaults(
  defineProps<{
    nodes: FileTreeNode[]
    /** The folders open at first, by path ("src/components"); by default, all of them. */
    defaultExpanded?: string[]
    /** Names the tree for a screen reader. */
    label?: string
  }>(),
  {},
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('agents.fileTree.label'))

/** The path of the file in view. */
const selected = defineModel<string>('selected')

// A folder's lines are those of everything under it.
function churn(node: FileTreeNode): { added: number; removed: number } {
  if (node.children === undefined) return { added: node.added ?? 0, removed: node.removed ?? 0 }
  let added = 0
  let removed = 0
  for (const child of node.children) {
    const sum = churn(child)
    added += sum.added
    removed += sum.removed
  }
  return { added, removed }
}

function folderPaths(nodes: FileTreeNode[], parent = ''): string[] {
  return nodes.flatMap((node) => {
    if (node.children === undefined) return []
    const path = `${parent}${node.name}`
    return [path, ...folderPaths(node.children, `${path}/`)]
  })
}

// The rows in view, from top to bottom: a shut folder hides what is under it.
function visibleRows(nodes: FileTreeNode[], opened: Set<string>, parent?: string, level = 1): Row[] {
  return nodes.flatMap((node, index) => {
    const path = parent === undefined ? node.name : `${parent}/${node.name}`
    const folder = node.children !== undefined
    const open = folder && opened.has(path)
    const row: Row = {
      node,
      path,
      parent,
      level,
      position: index + 1,
      size: nodes.length,
      folder,
      open,
      ...churn(node),
    }
    return open ? [row, ...visibleRows(node.children ?? [], opened, path, level + 1)] : [row]
  })
}

const opened = ref(new Set(props.defaultExpanded ?? folderPaths(props.nodes)))
const rows = computed(() => visibleRows(props.nodes, opened.value))
// The row the Tab key lands on; the arrows move it.
const active = ref<string>()
const current = computed(() =>
  rows.value.some((row) => row.path === active.value) ? active.value : (selected.value ?? rows.value[0]?.path),
)
const root = ref<HTMLElement>()

function toggle(path: string, open: boolean) {
  const next = new Set(opened.value)
  if (open) next.add(path)
  else next.delete(path)
  opened.value = next
}

function focus(path: string | undefined) {
  if (path === undefined) return
  active.value = path
  root.value?.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)?.focus()
}

function activate(row: Row) {
  active.value = row.path
  if (row.folder) toggle(row.path, !row.open)
  else selected.value = row.path
}

function onKeydown(event: KeyboardEvent, row: Row, index: number) {
  let handled = true
  if (event.key === 'ArrowDown') focus(rows.value[index + 1]?.path)
  else if (event.key === 'ArrowUp') focus(rows.value[index - 1]?.path)
  else if (event.key === 'Home') focus(rows.value[0]?.path)
  else if (event.key === 'End') focus(rows.value.at(-1)?.path)
  else if (event.key === 'ArrowRight') {
    if (row.folder && !row.open) toggle(row.path, true)
    else if (row.folder) focus(rows.value[index + 1]?.path)
  } else if (event.key === 'ArrowLeft') {
    if (row.folder && row.open) toggle(row.path, false)
    else focus(row.parent)
  } else if (event.key === 'Enter' || event.key === ' ') activate(row)
  else handled = false
  if (handled) event.preventDefault()
}
</script>

<template>
  <ul ref="root" class="tree" role="tree" :aria-label="labelText">
    <li
      v-for="(row, index) in rows"
      :key="row.path"
      class="tree__row"
      role="treeitem"
      :data-path="row.path"
      :data-change="row.node.change"
      :aria-level="row.level"
      :aria-posinset="row.position"
      :aria-setsize="row.size"
      :aria-expanded="row.folder ? row.open : undefined"
      :aria-selected="row.folder ? undefined : row.path === selected"
      :tabindex="row.path === current ? 0 : -1"
      :style="{ paddingLeft: `${(row.level - 1) * 14 + 6}px` }"
      @click="activate(row)"
      @keydown="onKeydown($event, row, index)"
    >
      <ChevronRight
        class="tree__chevron"
        :class="{ 'tree__chevron--open': row.open, 'tree__chevron--none': !row.folder }"
        :size="14"
        aria-hidden="true"
      />
      <component
        :is="row.folder ? (row.open ? FolderOpen : Folder) : File"
        class="tree__icon"
        :size="14"
        aria-hidden="true"
      />
      <span class="tree__name">
        {{ row.node.name }}
        <span v-if="row.node.change" class="visually-hidden"
          >({{ t(`agents.fileTree.changes.${row.node.change}`) }})</span
        >
      </span>
      <span v-if="row.added > 0 || row.removed > 0" class="tree__churn" :class="{ 'tree__churn--folder': row.folder }">
        <span v-if="row.added > 0" class="tone-success">
          <span aria-hidden="true">+{{ row.added }}</span>
          <span class="visually-hidden">{{ t('agents.lines.added', row.added) }}</span>
        </span>
        <span v-if="row.removed > 0" class="tone-danger">
          <span aria-hidden="true">−{{ row.removed }}</span>
          <span class="visually-hidden">{{ t('agents.lines.removed', row.removed) }}</span>
        </span>
      </span>
    </li>
  </ul>
</template>

<style scoped>
.tree {
  display: grid;
  padding: 4px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  margin: 0;
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
}

.tree__row {
  display: flex;
  height: 28px;
  align-items: center;
  padding-right: 8px;
  border-radius: var(--radius-sm);
  cursor: default;
  gap: 6px;
  user-select: none;
}

.tree__row:hover {
  background: hsl(var(--fg) / 6%);
}

.tree__row:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: -2px;
}

.tree__row[aria-selected='true'] {
  background: hsl(var(--accent) / 18%);
}

.tree__chevron,
.tree__icon {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.tree__chevron {
  transition: transform 0.15s ease-out;
}

.tree__chevron--open {
  transform: rotate(90deg);
}

.tree__chevron--none {
  visibility: hidden;
}

.tree__name {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree__row[data-change='added'] .tree__name {
  color: color-mix(in srgb, hsl(var(--success)) 65%, hsl(var(--fg)));
}

.tree__row[data-change='deleted'] .tree__name {
  color: hsl(var(--muted));
  text-decoration: line-through;
}

.tree__churn {
  display: flex;
  flex: 0 0 auto;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
  gap: 6px;
}

.tree__churn--folder {
  opacity: 0.7;
}

@media (prefers-reduced-motion: reduce) {
  .tree__chevron {
    transition: none;
  }
}
</style>
